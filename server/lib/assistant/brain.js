// server/lib/assistant/brain.js
// Parse and validate LLM replies. Keep only SAY, SRC, DO, ASK lines.
// Validate SRC ids against retrieved chunks. Validate DO against PAGES.
// Source labels come from chunk metadata, never from model text.

import { pageById } from './assistantSiteMap.js'

const REFUSAL_PATTERNS = [
  /i don't know/i,
  /i do not know/i,
  /i'm not sure/i,
  /i am not sure/i,
  /i cannot/i,
  /i can't/i,
  /i don't have/i,
  /i do not have/i,
  /not enough information/i,
  /no information/i,
  /as an ai/i,
  /as a language model/i,
  /i don't have access/i,
]

export function isRefusal(text) {
  if (!text) return true
  return REFUSAL_PATTERNS.some((p) => p.test(text))
}

// Parse the LLM reply into structured parts
export function parseReply(reply, retrievedChunks) {
  const chunkById = new Map(retrievedChunks.map((c) => [c.id, c]))
  const lines = String(reply || '').split(/\n/).map((l) => l.trim()).filter(Boolean)

  const sayLines = []
  const srcIds = []
  const doActions = []
  const askLines = []

  for (const line of lines) {
    if (line.startsWith('SAY:')) {
      const text = line.slice(4).trim()
      if (text.length <= 320) sayLines.push(text)
    } else if (line.startsWith('SRC:')) {
      const id = line.slice(4).trim()
      if (chunkById.has(id)) srcIds.push(id)
    } else if (line.startsWith('DO:')) {
      const rest = line.slice(3).trim()
      const m = rest.match(/^go\s+(\S+)/i)
      if (m) doActions.push({ type: 'go', pageId: m[1] })
    } else if (line.startsWith('ASK:')) {
      const text = line.slice(4).trim()
      if (text.length <= 48) askLines.push(text)
    }
    // Unknown lines are silently dropped
  }

  // Build validated output
  const say = sayLines.join(' ')
  const validSrcIds = srcIds.filter((id) => chunkById.has(id))
  const sources = validSrcIds.map((id) => ({
    id,
    label: chunkById.get(id).label,
  }))

  // Validate DO actions against PAGES
  const validActions = []
  const buttons = []
  for (const action of doActions.slice(0, 2)) {
    const page = pageById(action.pageId)
    if (page) {
      validActions.push({ type: 'navigate', pageId: action.pageId })
      buttons.push({ label: page.label, pageId: action.pageId })
    }
  }

  // Auto-scroll from first valid SRC chunk's show
  let autoAction = null
  if (validSrcIds.length > 0) {
    const firstChunk = chunkById.get(validSrcIds[0])
    if (firstChunk.show) {
      autoAction = {
        type: 'scroll',
        pageId: firstChunk.show.pageId,
        sectionId: firstChunk.show.sectionId,
      }
    }
  }

  return {
    say,
    sources,
    actions: validActions,
    buttons,
    ask: askLines.slice(0, 2),
    autoAction,
    hasValidSource: validSrcIds.length > 0,
  }
}

// Determine if the parsed reply is ungrounded (no valid source)
export function isUngrounded(parsed) {
  return !parsed.hasValidSource || !parsed.say
}