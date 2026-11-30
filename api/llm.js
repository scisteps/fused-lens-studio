// Models come from env so a retired model never needs a code change.
const CLOUDFLARE_MODEL = process.env.CLOUDFLARE_MODEL || "@cf/meta/llama-3.1-8b-instruct-fast";
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "openrouter/free";

function getEnv(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.trim()) return value.trim();
  }
  return "";
}

export function classifyTask(message = "") {
  const text = String(message).toLowerCase();

  if (/\b(hint|clue|help me solve)\b/.test(text)) return "hint";
  if (/\b(explain|why|how does|teach me)\b/.test(text)) return "explanation";
  if (/\b(quiz|question|test me)\b/.test(text)) return "quiz";

  return "chat";
}

async function fetchWithTimeout(url, options, timeoutMs = Number(process.env.AI_TIMEOUT_MS) || 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("Provider timed out.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// Content can be a string or an array of parts; reasoning models may add <think> blocks.
function extractContent(data) {
  const raw =
    data?.choices?.[0]?.message?.content ??
    data?.result?.response ??
    data?.response ??
    "";

  const text = Array.isArray(raw)
    ? raw.map((p) => (typeof p === "string" ? p : p?.text || "")).join("")
    : raw;

  return typeof text === "string" ? text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim() : "";
}

async function readResponse(response) {
  const body = await response.text();

  if (!response.ok) {
    throw new Error(`Provider HTTP ${response.status}: ${body.slice(0, 300)}`);
  }

  let data;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error("Provider returned invalid JSON.");
  }

  const content = extractContent(data);
  if (!content) {
    const finish = data?.choices?.[0]?.finish_reason || "unknown";
    throw new Error(`Provider returned no text (finish_reason: ${finish}).`);
  }

  return content;
}

async function callCloudflare(messages, maxTokens) {
  const accountId = getEnv("CLOUDFLARE_ACCOUNT_ID", "CloudFlare_Account_ID");
  const apiToken = getEnv("CLOUDFLARE_API_TOKEN", "CloudFlare_API_Token");

  if (!accountId || !apiToken) {
    throw new Error("Cloudflare credentials are not configured.");
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`;

  const response = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CLOUDFLARE_MODEL,
      messages,
      max_tokens: maxTokens,
      temperature: 0.6,
    }),
  });

  return readResponse(response);
}

async function callOpenRouter(messages, maxTokens) {
  const apiKey = getEnv("OPENROUTER_API_KEY", "OpenRouter_API_key");

  if (!apiKey) {
    throw new Error("OpenRouter credentials are not configured.");
  }

  const response = await fetchWithTimeout("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-Title": "Animation Guild of Uganda Assistant",
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      messages,
      max_tokens: maxTokens,
      temperature: 0.6,
    }),
  });

  return readResponse(response);
}

// A model that is gone (404/410) or a key that is wrong (401/403) won't fix itself, so skip it
// for 10 minutes instead of paying a failed round trip on every message.
const SKIP_UNTIL = new Map();
function noteFailure(provider, detail) {
  if (/HTTP (401|403|404|410)\b/.test(detail)) SKIP_UNTIL.set(provider, Date.now() + 10 * 60 * 1000);
}

/**
 * Accepts either:
 * callLLM({ task, system, messages, maxTokens })
 * or callLLM(task, messages, maxTokens)
 */
export async function callLLM(input, legacyMessages, legacyMaxTokens) {
  const options =
    typeof input === "object" && input !== null
      ? input
      : { task: input, messages: legacyMessages, maxTokens: legacyMaxTokens };

  const messages = [
    ...(typeof options.system === "string" && options.system.trim()
      ? [{ role: "system", content: options.system }]
      : []),
    ...(Array.isArray(options.messages) ? options.messages : []).filter(
      (m) => m && typeof m.content === "string" && m.content.trim()
    ),
  ];

  // Floor the budget: small caps starve reasoning-style models into returning nothing.
  // The prompt itself keeps replies short.
  const maxTokens = Math.max(Number(options.maxTokens) || 600, 500);

  if (!messages.length) {
    return { raw: null, provider: null, error: "No messages supplied.", attempts: [] };
  }

  const attempts = [];

  for (const [provider, call] of [
    ["cloudflare", callCloudflare],
    ["openrouter", callOpenRouter],
  ]) {
    if ((process.env.AI_FORCE_FAIL || "").split(",").includes(provider)) {
      attempts.push({ provider, failed: "forced failure (test)" });
      continue;
    }
    if ((SKIP_UNTIL.get(provider) || 0) > Date.now()) {
      attempts.push({ provider, skipped: "cooldown" });
      continue;
    }

    try {
      const raw = await call(messages, maxTokens);
      return { raw, provider, error: null, attempts };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.error(`[AI Companion] ${provider} failed:`, detail);
      noteFailure(provider, detail);
      attempts.push({ provider, failed: detail.slice(0, 200) });
    }
  }

  return {
    raw: null,
    provider: null,
    error: attempts.map((a) => `${a.provider}: ${a.failed || a.skipped}`).join(" | "),
    attempts,
  };
}