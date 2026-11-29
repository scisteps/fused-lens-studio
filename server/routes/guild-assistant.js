// server/routes/guild-assistant.js
// POST /api/guild-assistant — public chat assistant handler.

import express from 'express'
import { PAGES } from '../lib/assistant/assistantSiteMap.js'
import { allow, VISITOR_LIMIT_PER_10MIN, GLOBAL_DAILY_CAP } from '../lib/assistant/limits.js'
import { route } from '../lib/assistant/router.js'
import { retrieve, isLeadershipQuestion } from '../lib/assistant/retrieve.js'
import { callLLM } from '../lib/assistant/llm.js'
import { buildSystemPrompt } from '../lib/assistant/prompt.js'
import { parseReply, isRefusal, isUngrounded } from '../lib/assistant/brain.js'
import { getExecutiveCommittee, resolveHeadlines } from '../lib/assistant/tools.js'
import { allSiteChunks } from '../lib/assistant/knowledge/guild.js'
import { allConstitutionChunks } from '../lib/assistant/knowledge/constitution.js'

const router = express.Router()
const ALL_CHUNKS = [...allSiteChunks(), ...allConstitutionChunks()]

function refusalReply(signedIn) {
  return {
    mode: 'refused',
    text: "I only have public information about the Animation Guild Uganda. I don't have that detail, but I can help you explore the site.",
    source: null,
    actions: [],
    buttons: PAGES.filter((p) => !(p.guestOnly && !signedIn)).map((p) => ({ label: p.label, pageId: p.id })),
    headlines: [],
    suggestions: ['What is the Guild?', 'How do I sign up?', 'Latest news', 'Meet the committee'],
  }
}

function fallbackReply(signedIn) {
  return {
    mode: 'fallback',
    text: "I'm having trouble right now. Please try again in a moment, or use the buttons below to browse the site.",
    source: null,
    actions: [],
    buttons: PAGES.filter((p) => !(p.guestOnly && !signedIn)).map((p) => ({ label: p.label, pageId: p.id })),
    headlines: [],
    suggestions: [],
  }
}
router.post('/', async (req, res) => {
  try {
    const body = req.body || {}
    const message = typeof body.message === 'string' ? body.message.trim() : ''
    const context = body.context || {}

    if (!message) {
      return res.status(400).json({ error: 'Message is required' })
    }

    if (message.length > 300) {
      return res.status(400).json({ error: 'Message too long (max 300 characters)' })
    }

    const clientId = req.headers['x-assistant-client'] || req.ip || 'unknown'
    const signedIn = !!context.signedIn

    const burst = allow(`visitor:${clientId}`, VISITOR_LIMIT_PER_10MIN, 10 * 60 * 1000)
    if (!burst.allowed) {
      return res.status(429).json(fallbackReply(signedIn))
    }

    const globalCap = allow('global:all', GLOBAL_DAILY_CAP)
    if (!globalCap.allowed) {
      return res.status(429).json(fallbackReply(signedIn))
    }

    const routerReply = route(message, {
      pageId: context.pageId,
      signedIn,
      shownHeadlineIds: context.shownHeadlineIds || [],
    })
    if (routerReply) {
      return res.json(routerReply)
    }

    let retrieved = retrieve(message, ALL_CHUNKS, { k: 4, min: 2 })

    let committeeBlock = null
    if (isLeadershipQuestion(message)) {
      try {
        const committee = await getExecutiveCommittee()
        committeeBlock = committee.map((m) => `${m.name} — ${m.role}${m.extra ? ` (${m.extra})` : ''}`).join('\n')
        retrieved = [...retrieved, {
          id: 'live-committee',
          kind: 'site',
          title: 'Executive Committee (live)',
          keywords: ['committee', 'executive', 'leadership', 'president', 'treasurer', 'secretary'],
          text: committeeBlock,
          label: 'Executive Committee page (live data)',
          show: { pageId: 'committee', sectionId: null },
        }]
      } catch {
        // continue without committee
      }
    }

    if (retrieved.length === 0) {
      return res.json(refusalReply(signedIn))
    }

    const knowledgeBlock = retrieved.map((c) => `[${c.id}] ${c.text}`).join('\n\n')

    let headlinesBlock = null
    if (/news|headline|latest|happening/i.test(message)) {
      try {
        const headlines = await resolveHeadlines({ exclude: context.shownHeadlineIds || [], n: 3 })
        headlinesBlock = headlines.map((h) => `${h.title} — ${h.date}`).join('\n')
      } catch {
        // continue without headlines
      }
    }

    const systemPrompt = buildSystemPrompt({
      signedIn,
      pageId: context.pageId || 'home',
      knowledge: knowledgeBlock,
      committeeBlock,
      headlines: headlinesBlock,
    })

    let llmText
    try {
      llmText = await callLLM(systemPrompt, message)
    } catch {
      return res.json(fallbackReply(signedIn))
    }

      console.info('[assistant] raw LLM reply:', JSON.stringify(llmText))

    const parsed = parseReply(llmText, retrieved)
    console.info('[assistant] parsed:', JSON.stringify({
      say: parsed.say,
      sources: parsed.sources,
      hasValidSource: parsed.hasValidSource,
    }))

    if (isUngrounded(parsed)) {
      return res.json(refusalReply(signedIn))
    }
    const actions = []
    if (parsed.autoAction) actions.push(parsed.autoAction)
    actions.push(...parsed.actions)

    const answerButtons = [...parsed.buttons]
    const lowerMsg = message.toLowerCase()
    if (!signedIn && /sign up|join|register|member/i.test(lowerMsg)) {
      answerButtons.push({ label: 'Sign Up', pageId: 'signup' })
    }

    return res.json({
      mode: 'retrieved',
      text: parsed.say,
      source: parsed.sources.length > 0 ? parsed.sources[0] : null,
      actions,
      buttons: answerButtons,
      suggestions: parsed.ask,
    })
  } catch (err) {
    console.error('Guild Assistant error:', err.message)
    return res.status(200).json(fallbackReply(!!req.body?.context?.signedIn))
  }
})

export default router