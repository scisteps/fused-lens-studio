// api/_lib/assistantCore.js
// Framework-free core of the Guild Assistant. Used by BOTH:
//   - api/guild-assistant.js           (Vercel serverless function, production)
//   - server/routes/guild-assistant.js (Express, local `npm run dev:all`)
// so the two can never drift apart again.

import { timingSafeEqual } from 'crypto'
import { PAGES } from './assistantSiteMap.js'
import { allow, VISITOR_LIMIT_PER_10MIN, GLOBAL_DAILY_CAP } from './limits.js'
import { route } from './router.js'
import { retrieve, isLeadershipQuestion } from './retrieve.js'
import { callLLM, providerStatus } from './llm.js'
import { buildSystemPrompt } from './prompt.js'
import { parseReply, isUngrounded } from './brain.js'
import { getExecutiveCommittee, resolveHeadlines, firestoreHealth } from './tools.js'
import { allSiteChunks } from './knowledge/guild.js'
import { allConstitutionChunks } from './knowledge/constitution.js'

const ALL_CHUNKS = [...allSiteChunks(), ...allConstitutionChunks()]
const MAX_MESSAGE = 300
const debugOn = () => ['1', 'true'].includes(String(process.env.AI_DEBUG || ''))

function browseButtons(signedIn) {
  return PAGES.filter((p) => !(p.guestOnly && signedIn)).map((p) => ({ label: p.label, pageId: p.id }))
}

function refusalReply(signedIn) {
  return {
    mode: 'refused',
    text: "I only have public information about the Animation Guild Uganda. I don't have that detail, but I can help you explore the site.",
    source: null,
    actions: [],
    buttons: browseButtons(signedIn),
    headlines: [],
    suggestions: ['What is the Guild?', 'How do I sign up?', 'Latest news', 'Meet the committee'],
  }
}

function fallbackReply(signedIn, extra = {}) {
  return {
    mode: 'fallback',
    text: "I'm having trouble right now. Please try again in a moment, or use the buttons below to browse the site.",
    source: null,
    actions: [],
    buttons: browseButtons(signedIn),
    headlines: [],
    suggestions: [],
    ...extra,
  }
}

function cleanHistory(history) {
  if (!Array.isArray(history)) return []
  return history
    .filter((h) => h && ['user', 'assistant'].includes(h.role) && typeof h.content === 'string' && h.content.trim())
    .slice(-6)
    .map((h) => ({ role: h.role, content: h.content.slice(0, 400) }))
}

// handleAssistant({ body, clientId }) -> { status, json }
export async function handleAssistant({ body, clientId }) {
  const b = body && typeof body === 'object' ? body : {}
  const signedIn = !!b.context?.signedIn

  try {
    const message = typeof b.message === 'string' ? b.message.trim() : ''
    const context = b.context && typeof b.context === 'object' ? b.context : {}

    if (!message) return { status: 400, json: { error: 'Message is required' } }
    if (message.length > MAX_MESSAGE) {
      return { status: 400, json: { error: `Message too long (max ${MAX_MESSAGE} characters)` } }
    }

    const id = String(clientId || 'unknown').slice(0, 80)
    if (!allow(`visitor:${id}`, VISITOR_LIMIT_PER_10MIN, 10 * 60 * 1000).allowed) {
      return { status: 429, json: fallbackReply(signedIn) }
    }
    if (!allow('global:all', GLOBAL_DAILY_CAP).allowed) {
      return { status: 429, json: fallbackReply(signedIn) }
    }

    // 1. Deterministic router: greetings, navigation, sign-up, headlines. No LLM, no cost.
    const routed = await route(message, {
      pageId: context.pageId,
      signedIn,
      shownHeadlineIds: context.shownHeadlineIds || [],
    })
    if (routed) return { status: 200, json: routed }

    // 2. Retrieval from the knowledge base (follow-ups reuse the previous question).
    const history = cleanHistory(b.history)
    let retrieved = retrieve(message, ALL_CHUNKS, { k: 4, min: 2 })
    if (retrieved.length === 0) {
      const prev = [...history].reverse().find((h) => h.role === 'user')
      if (prev) retrieved = retrieve(`${prev.content} ${message}`, ALL_CHUNKS, { k: 4, min: 2 })
    }

    let committeeBlock = null
    if (isLeadershipQuestion(message)) {
      try {
        const committee = await getExecutiveCommittee()
        committeeBlock = committee.map((m) => `${m.name} — ${m.role}${m.extra ? ` (${m.extra})` : ''}`).join('\n')
        if (committeeBlock) {
          retrieved = [
            ...retrieved,
            {
              id: 'live-committee',
              kind: 'site',
              title: 'Executive Committee (live)',
              keywords: ['committee', 'executive', 'leadership', 'president', 'treasurer', 'secretary'],
              text: committeeBlock,
              label: 'Executive Committee page (live data)',
              show: { pageId: 'committee', sectionId: null },
            },
          ]
        }
      } catch {
        // continue without live committee data
      }
    }

    if (retrieved.length === 0) return { status: 200, json: refusalReply(signedIn) }

    let headlinesBlock = null
    if (/news|headline|latest|happening/i.test(message)) {
      try {
        const headlines = await resolveHeadlines({ exclude: context.shownHeadlineIds || [], n: 3 })
        headlinesBlock = headlines.map((h) => `${h.title} — ${h.date}`).join('\n') || null
      } catch {
        // continue without headlines
      }
    }

    // 3. LLM
    const systemPrompt = buildSystemPrompt({
      signedIn,
      pageId: context.pageId || 'home',
      knowledge: retrieved.map((c) => `[${c.id}] ${c.text}`).join('\n\n'),
      committeeBlock,
      headlines: headlinesBlock,
    })

    let llm
    try {
      llm = await callLLM(systemPrompt, message, { history })
    } catch (err) {
      // The full reason (missing env var, 401, timeout...) lands in the Vercel function logs.
      console.error('[assistant] LLM failed:', err.message)
      return { status: 200, json: fallbackReply(signedIn, debugOn() ? { debug: err.message } : {}) }
    }

    if (debugOn()) console.info('[assistant] raw reply:', JSON.stringify(llm.text))

    // 4. Parse + validate
    const parsed = parseReply(llm.text, retrieved)
    if (isUngrounded(parsed)) return { status: 200, json: refusalReply(signedIn) }

    const actions = []
    if (parsed.autoAction) actions.push(parsed.autoAction)
    actions.push(...parsed.actions)

    const buttons = [...parsed.buttons]
    if (!signedIn && /sign up|join|register|member/i.test(message) && !buttons.some((x) => x.pageId === 'signup')) {
      buttons.push({ label: 'Sign Up', pageId: 'signup' })
    }

    console.info(`[assistant] ok provider=${llm.provider} ms=${llm.ms} sources=${parsed.sources.length}`)

    return {
      status: 200,
      json: {
        mode: 'retrieved',
        text: parsed.say,
        source: parsed.sources[0] || null,
        actions,
        buttons,
        headlines: [],
        suggestions: parsed.ask,
        provider: llm.provider,
      },
    }
  } catch (err) {
    console.error('[assistant] unexpected error:', err?.stack || err)
    return { status: 200, json: fallbackReply(signedIn) }
  }
}

// ---------------- diagnostics ----------------

// Enabled only when ASSISTANT_DIAG_TOKEN is set; compared in constant time.
export function isDiagAuthorized(suppliedToken) {
  const expected = String(process.env.ASSISTANT_DIAG_TOKEN || '')
  const given = String(suppliedToken || '')
  if (!expected || !given) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(given)
  return a.length === b.length && timingSafeEqual(a, b)
}

// Booleans and error messages only. Never returns a secret value.
export async function diagnose({ ping = false } = {}) {
  const has = (k) => !!String(process.env[k] || '').trim()
  const report = {
    ok: true,
    node: process.version,
    vercelEnv: process.env.VERCEL_ENV || null,
    env: {
      CLOUDFLARE_ACCOUNT_ID: has('CLOUDFLARE_ACCOUNT_ID'),
      CLOUDFLARE_API_TOKEN: has('CLOUDFLARE_API_TOKEN'),
      OPENROUTER_API_KEY: has('OPENROUTER_API_KEY'),
      LLM_API_KEY: has('LLM_API_KEY'),
      LLM_BASE_URL: has('LLM_BASE_URL'),
      LLM_MODEL: has('LLM_MODEL'),
      LIMIT_SALT: has('LIMIT_SALT'),
      AI_DEBUG: has('AI_DEBUG'),
    },
    llm: providerStatus(),
    knowledgeChunks: ALL_CHUNKS.length,
  }
  report.anyProviderConfigured = Object.values(report.llm.providers).some((p) => p.configured)
  report.ok = report.anyProviderConfigured

  if (ping) {
    try {
      const r = await callLLM('Reply with the single word: pong', 'ping', { ignoreCooldown: true })
      report.llmPing = { ok: true, provider: r.provider, ms: r.ms, reply: String(r.text).slice(0, 40) }
    } catch (e) {
      report.llmPing = { ok: false, error: e.message }
      report.ok = false
    }
    report.firestore = await firestoreHealth()
  }
  return report
}
