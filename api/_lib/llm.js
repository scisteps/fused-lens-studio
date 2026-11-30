// api/_lib/llm.js
// LLM provider chain for the Guild Assistant (safe for Vercel serverless).
//
// Providers, tried in LLM_PROVIDER_ORDER (default "cloudflare,openrouter,custom"):
//   cloudflare : CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN  (+ optional CLOUDFLARE_MODEL)
//   openrouter : OPENROUTER_API_KEY                            (+ optional OPENROUTER_MODEL)
//   custom     : LLM_API_KEY + LLM_BASE_URL + LLM_MODEL        (any OpenAI-compatible API:
//                Groq, Together, OpenAI, Mistral, ...)
//
// A provider that is not configured is skipped. A provider that answers 401/403/404/410 is
// parked for 10 minutes (429 for 1 minute) on that warm instance. A total time budget keeps
// the whole chain inside Vercel's default function limit.

const env = (k) => String(process.env[k] || '').trim()
const int = (v, d) => {
  const n = parseInt(v, 10)
  return Number.isFinite(n) && n > 0 ? n : d
}

const AUTH_COOLDOWN_MS = 10 * 60 * 1000
const RATE_COOLDOWN_MS = 60 * 1000
const cooldownUntil = {}

class ProviderError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function readBody(res) {
  const t = await res.text().catch(() => '')
  return t.replace(/\s+/g, ' ').slice(0, 200)
}

function checkStatus(label, res, bodyText) {
  if (res.ok) return
  throw new ProviderError(`${label} ${res.status}${bodyText ? `: ${bodyText}` : ''}`, res.status)
}

// Shared OpenAI-style /chat/completions call (OpenRouter + custom).
async function chatCompletions({ label, url, key, model, messages, timeoutMs, extraHeaders = {} }) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
    body: JSON.stringify({ model, messages, temperature: 0.35, max_tokens: 300 }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) checkStatus(label, res, await readBody(res))
  const data = await res.json()
  const text = data?.choices?.[0]?.message?.content
  return typeof text === 'string' ? text : ''
}

const PROVIDERS = {
  cloudflare: {
    needs: 'CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN',
    configured: () => !!(env('CLOUDFLARE_ACCOUNT_ID') && env('CLOUDFLARE_API_TOKEN')),
    model: () => env('CLOUDFLARE_MODEL') || '@cf/meta/llama-3.1-8b-instruct',
    async call(messages, timeoutMs) {
      const url = `https://api.cloudflare.com/client/v4/accounts/${env('CLOUDFLARE_ACCOUNT_ID')}/ai/run/${this.model()}`
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env('CLOUDFLARE_API_TOKEN')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages, temperature: 0.35, max_tokens: 300 }),
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!res.ok) checkStatus('Cloudflare', res, await readBody(res))
      const data = await res.json()
      if (data?.success === false) {
        throw new ProviderError(`Cloudflare error: ${JSON.stringify(data.errors || []).slice(0, 200)}`)
      }
      const r = data?.result || {}
      const out = r.response ?? r.choices?.[0]?.message?.content ?? data?.response ?? ''
      return typeof out === 'string' ? out : ''
    },
  },

  openrouter: {
    needs: 'OPENROUTER_API_KEY',
    configured: () => !!env('OPENROUTER_API_KEY'),
    model: () => env('OPENROUTER_MODEL') || 'meta-llama/llama-3.1-8b-instruct:free',
    call(messages, timeoutMs) {
      return chatCompletions({
        label: 'OpenRouter',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        key: env('OPENROUTER_API_KEY'),
        model: this.model(),
        messages,
        timeoutMs,
        extraHeaders: {
          'HTTP-Referer': env('SITE_URL') || 'https://animationguilduganda.com',
          'X-Title': 'Guild Assistant',
        },
      })
    },
  },

  custom: {
    needs: 'LLM_API_KEY + LLM_BASE_URL + LLM_MODEL',
    configured: () => !!(env('LLM_API_KEY') && env('LLM_BASE_URL') && env('LLM_MODEL')),
    model: () => env('LLM_MODEL'),
    call(messages, timeoutMs) {
      return chatCompletions({
        label: 'Custom LLM',
        url: `${env('LLM_BASE_URL').replace(/\/+$/, '')}/chat/completions`,
        key: env('LLM_API_KEY'),
        model: this.model(),
        messages,
        timeoutMs,
      })
    },
  },
}

function providerOrder() {
  const raw = env('LLM_PROVIDER_ORDER') || 'cloudflare,openrouter,custom'
  return raw.split(',').map((s) => s.trim().toLowerCase()).filter((s) => PROVIDERS[s])
}

// Safe summary for the diagnostics endpoint: booleans and model names only, never secrets.
export function providerStatus() {
  const out = {}
  for (const name of Object.keys(PROVIDERS)) {
    out[name] = {
      configured: PROVIDERS[name].configured(),
      model: PROVIDERS[name].configured() ? PROVIDERS[name].model() : null,
      needs: PROVIDERS[name].needs,
      cooldown: Date.now() < (cooldownUntil[name] || 0),
    }
  }
  return { order: providerOrder(), providers: out }
}

// callLLM(systemPrompt, userMessage, { history }) -> { text, provider, ms }
// Throws an Error whose message lists every provider failure (visible in Vercel logs).
export async function callLLM(systemPrompt, userMessage, { history = [], ignoreCooldown = false } = {}) {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: userMessage },
  ]

  const started = Date.now()
  const budget = int(env('AI_TOTAL_BUDGET_MS'), 9000)
  const perCall = int(env('AI_TIMEOUT_MS'), 7000)
  const deadline = started + budget
  const errors = []
  let tried = 0

  for (const name of providerOrder()) {
    const p = PROVIDERS[name]
    if (!p.configured()) {
      errors.push(`${name}: not configured (needs ${p.needs})`)
      continue
    }
    if (!ignoreCooldown && Date.now() < (cooldownUntil[name] || 0)) {
      errors.push(`${name}: paused after an earlier auth/rate error`)
      continue
    }
    const remaining = deadline - Date.now()
    if (remaining < 1500) {
      errors.push(`${name}: skipped, time budget used up`)
      continue
    }

    tried += 1
    try {
      const text = await p.call(messages, Math.min(perCall, remaining))
      if (text && text.trim()) {
        cooldownUntil[name] = 0
        return { text, provider: name, ms: Date.now() - started }
      }
      errors.push(`${name}: empty response`)
    } catch (err) {
      const status = err?.status
      if ([401, 403, 404, 410].includes(status)) cooldownUntil[name] = Date.now() + AUTH_COOLDOWN_MS
      else if (status === 429) cooldownUntil[name] = Date.now() + RATE_COOLDOWN_MS
      const why = err?.name === 'TimeoutError' ? 'timed out' : err?.message || String(err)
      errors.push(`${name}: ${why}`)
    }
  }

  const e = new Error(`All LLM providers failed (${tried} tried): ${errors.join(' | ')}`)
  e.details = errors
  throw e
}
