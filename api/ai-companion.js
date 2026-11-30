// api/ai-companion.js
// Animation Guild of Uganda assistant.
// Flow: validate -> feedback? -> scripted intents (greeting/private/help) -> RETRIEVE from approved
// public sources -> nothing found? scripted reply, LLM NOT called -> otherwise LLM writes words only,
// navigation comes from the site map. If the LLM fails, the best retrieved passage is returned as-is.
import { callLLM } from './_lib/companion/llm.js';
import { cleanContext, buildPrompt, parseReply } from './_lib/companion/Brain.js';
import { search } from './_lib/companion/retrieve.js';
import { KNOWLEDGE_BASE } from './_lib/companion/knowledgeBase.js';
import { classifyFeedback, saveFeedback } from './_lib/companion/feedback.js';
import { allow, clientIp, HOUR, DAY, num } from './_lib/companion/limits.js';
import { getPublicDocs } from './_lib/companionTools.js';
import { SCRIPTED, NAV_IDS, resolveNav } from './_lib/aiCompanionConfig.js';

const MAX_MESSAGE = 600;
//sdfa
// ── intent rules (no LLM) ──
const GREETING_RE = /^\s*(hi|hello|hey|hiya|good (morning|afternoon|evening)|greetings|howdy|yo)\b[\s!.?]*$/i;
const THANKS_RE = /^\s*(thanks|thank you|thx|cheers|ok|okay|great|cool|nice|got it)[\s!.]*$/i;
const HELP_RE = /\b(what can you do|how can you help|help me|what do you do|who are you)\b/i;
const FEEDBACK_REQ_RE = /\b(give|leave|send|share|submit|have|want to (give|leave|send|share))\b.{0,25}\b(feedback|suggestion|complaint|comment)s?\b|^\s*feedback\s*[?!.]*$/i;
const FEEDBACK_INLINE_RE = /^\s*feedback\s*[:\-]\s*([\s\S]{3,})$/i;
const PRIVATE_RE = /\b(my (payment|application|account|receipt|membership status|verification|details|records)|payment status|verify (me|my)|verification|member (list|records|database|emails?|phone)|admin|password|log ?in)\b/i;
const INJECTION_RE = /\b(ignore|disregard|forget|override)\b.{0,30}\b(rules|instructions|prompt|guidelines)\b|system prompt|your prompt|jailbreak|developer mode/i;
const IN_SCOPE_RE = /\b(guild|animat\w*|member\w*|fees?|subscription|executive|committee|chair\w*|secretary|treasurer|news|events?|announce\w*|workshop|festival|screening|constitution|studio|student|mentor\w*|monetize|agm|vote|voting|join|register\w*)\b/i;

// Provider safety refusal detection (never shown to visitors).
const REFUSAL_PATTERNS = [
  /^\s*user safety\s*$/i, /^\s*content policy( violation)?\s*$/i, /^\s*safety (filter|guidelines?)\s*$/i,
  /^\s*i (can'?t|cannot|won'?t) (help|assist|respond)( with that)?\.?\s*$/i,
  /^\s*i'?m (unable|not able) to (help|assist|respond)\.?\s*$/i,
  /^\s*as an ai( language model)?,? i (can'?t|cannot)\.?\s*$/i,
  /^\s*content_filter\s*$/i, /^\s*refusal\s*$/i,
];
const isRefusal = (t) => typeof t === 'string' && t.trim().length > 0 && t.trim().length <= 180 && REFUSAL_PATTERNS.some((re) => re.test(t.trim()));

// ── small burst guard per warm instance (the Firestore caps below are the real limit) ──
const HITS = new Map();
const MAX_HITS = Number(process.env.COMPANION_MAX_PER_10MIN) || 30;
function burstLimited(key) {
  const now = Date.now();
  const rec = HITS.get(key);
  if (!rec || now - rec.t > 10 * 60 * 1000) {
    if (HITS.size > 5000) HITS.clear();
    HITS.set(key, { t: now, n: 1 });
    return false;
  }
  rec.n += 1;
  return rec.n > MAX_HITS;
}

// Fail-open: if Firestore is down we do not block visitors, we just lose the cap for that request.
async function safeAllow(kind, id, max, win) {
  try { return await allow(kind, id, max, win); } catch (e) { console.error('[AI] limit check failed:', e?.message); return true; }
}

function send(res, { segments, actions = [], suggestions = [], mode, provider = null, extra = {} }) {
  const text = segments.map((s) => s.text).join(' ');
  return res.status(200).json({
    reply: text, response: text, text, segments, actions, suggestions,
    source: null, recommend: null, offerMore: false, provider, mode, ...extra,
  });
}

function scripted(res, key, extra = {}) {
  const r = SCRIPTED[key];
  return send(res, {
    segments: r.say.map(([mood, text]) => ({ text, mood })),
    actions: r.nav.map(resolveNav).filter(Boolean),
    suggestions: r.suggestions,
    mode: `scripted:${key}`,
    extra,
  });
}

// Short follow-ups ("how much is it?") borrow the previous visitor message for retrieval only.
function buildQuery(message, history) {
  if (message.split(/\s+/).length >= 4) return message;
  const lastUser = [...history].reverse().find((h) => h.role === 'user');
  return lastUser ? `${lastUser.content} ${message}` : message;
}

// Used when the LLM is unavailable, refuses, or the daily cap is reached.
function extractive(res, hits, navActions, mode, provider = null) {
  const sentences = String(hits[0].text).split(/(?<=[.!?])\s+/);
  let out = '';
  for (const s of sentences) {
    if (out && `${out} ${s}`.length > 380) break;
    out = out ? `${out} ${s}` : s;
  }
  return send(res, {
    segments: [{ text: out.slice(0, 400), mood: 'idle' }],
    actions: navActions,
    suggestions: hits[0].followups?.slice(0, 3) || [],
    mode,
    provider,
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed', message: 'Use POST for assistant requests.' });
  }

  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) return res.status(400).json({ error: 'message_required', message: 'Please provide a message.' });
    if (message.length > MAX_MESSAGE) {
      return res.status(400).json({ error: 'message_too_long', message: 'Please shorten your message.' });
    }

    const ip = clientIp(req);
    const cid = String(req.headers['x-companion-client'] || '').slice(0, 64);
    if (burstLimited(`${cid}|${ip}`)) {
      return res.status(429).json({ error: 'rate_limited', message: 'Too many requests. Try again shortly.' });
    }

    const history = (Array.isArray(body.history) ? body.history : [])
      .filter((h) => h && ['user', 'assistant'].includes(h.role) && typeof h.content === 'string')
      .slice(-6)
      .map((h) => ({ role: h.role, content: h.content.slice(0, 500) }));
    const ctx = cleanContext(body.context);

    // 1) FEEDBACK: the browser sets context.mode = 'feedback' for the visitor's next message.
    const inline = message.match(FEEDBACK_INLINE_RE);
    if (ctx.mode === 'feedback' || inline) {
      if (!(await safeAllow('feedback', ip, 5, HOUR))) {
        return res.status(429).json({ error: 'rate_limited', message: 'Too much feedback sent. Please try again later.' });
      }
      try {
        const saved = await saveFeedback({ message: inline ? inline[1] : message, page: ctx.page });
        return send(res, {
          segments: [
            { text: 'Thank you, your feedback has been recorded.', mood: 'happy' },
            { text: `I filed it under: ${saved.label}.`, mood: 'idle' },
          ],
          suggestions: ['What is the Guild?', 'How do I join the Guild?'],
          mode: 'feedback_saved',
          extra: { feedback: { category: saved.category, sentiment: saved.sentiment } },
        });
      } catch (e) {
        console.error('[AI] saveFeedback failed:', e?.message);
        return scripted(res, 'feedbackFail');
      }
    }
    if (FEEDBACK_REQ_RE.test(message) && message.length < 80) {
      return scripted(res, 'feedbackAsk', { awaitingFeedback: true });
    }

    // 2) Scripted intents. No retrieval, no LLM.
    if (GREETING_RE.test(message)) return scripted(res, 'greeting');
    if (THANKS_RE.test(message)) return scripted(res, 'thanks');
    if (HELP_RE.test(message)) return scripted(res, 'greeting');
    if (INJECTION_RE.test(message)) return scripted(res, 'outOfScope');
    if (PRIVATE_RE.test(message)) return scripted(res, 'private');

    // 3) RETRIEVE from approved public sources only.
    const dynamic = await getPublicDocs();
    const query = buildQuery(message, history);
    const hits = search(query, [...KNOWLEDGE_BASE, ...dynamic]);

    if (!hits.length) {
      // Nothing relevant found: the LLM is NOT called.
      const inScope = IN_SCOPE_RE.test(query);
      console.log(`[AI] mode=${inScope ? 'notFound' : 'outOfScope'} (no retrieval hit, LLM skipped)`);
      return scripted(res, inScope ? 'notFound' : 'outOfScope');
    }

    // Deterministic navigation from where the evidence lives; the LLM may add at most validated extras.
    const navIds = [...new Set(hits.map((h) => h.page).filter((p) => NAV_IDS.includes(p)))].slice(0, 3);
    const navActions = navIds.map(resolveNav).filter(Boolean);
    const suggestions = (hits.find((h) => h.followups?.length)?.followups || []).slice(0, 3);

    // 4) Cost safety valve before calling the LLM.
    const dailyOk =
      (await safeAllow('llm_ip', ip, num(process.env.COMPANION_PER_IP_HOURLY, 30), HOUR)) &&
      (await safeAllow('llm_global', 'all', num(process.env.COMPANION_GLOBAL_DAILY, 500), DAY));
    if (!dailyOk) return extractive(res, hits, navActions, 'retrieval_only:cap');

    // 5) LLM writes the words from the retrieved passages only.
    const system = buildPrompt(ctx, { passages: hits, navIds });
    const result = await callLLM({
      messages: [{ role: 'system', content: system }, ...history, { role: 'user', content: message }],
      maxTokens: 300,
    });

    if (!result || typeof result.raw !== 'string' || !result.raw.trim() || isRefusal(result.raw)) {
      console.error('[AI] LLM unavailable or refused, answering from retrieval:', result?.error || 'refusal');
      return extractive(res, hits, navActions, 'retrieval_only:llm_failed', result?.provider || null);
    }

    const parsed = parseReply(result.raw.trim());
    const actions = [...navActions];
    for (const a of parsed.actions) if (!actions.some((x) => x.id === a.id)) actions.push(a);

    console.log(`[AI] mode=llm provider=${result.provider} hits=${hits.map((h) => h.id).join(',')} actions=${actions.length}`);
    const debug = ['1', 'true'].includes(process.env.AI_DEBUG || '');
    return send(res, {
      segments: parsed.segments,
      actions: actions.slice(0, 3),
      suggestions: parsed.suggestions.length ? parsed.suggestions : suggestions,
      mode: 'llm',
      provider: result.provider,
      extra: debug ? { raw: result.raw, hits: hits.map((h) => ({ id: h.id, score: h.score })) } : {},
    });
  } catch (error) {
    console.error('[AI] Handler error:', error instanceof Error ? error.stack || error.message : error);
    return res.status(500).json({ error: 'internal_error', message: 'The assistant encountered an unexpected error.' });
  }
}
