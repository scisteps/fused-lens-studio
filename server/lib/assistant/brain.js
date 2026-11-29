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

// Strip markdown noise small models add around tags.
// Handles: "**SAY:**", "`SAY:`", "- SAY:", "* SAY :", "SAY :", "### SAY:"
function normalizeLine(raw) {
  let line = String(raw || '').trim()
  line = line.replace(/^[-*•]+\s*/, '')
  line = line.replace(/^#+\s*/, '')
  line = line.replace(/^\*\*(.*?)\*\*/, '$1')
  line = line.replace(/^`(.*?)`/, '$1')
  line = line.replace(/^\*\*(.*)\*\*$/, '$1')
  line = line.replace(/^`(.*)`$/, '$1')
  line = line.replace(/^(SAY|SRC|DO|ASK)\s*:/i, (m, tag) => `${tag.toUpperCase()}:`)
  return line.trim()
}

function extractTag(line) {
  const m = line.match(/^(SAY|SRC|DO|ASK):\s*(.*)$/i)
  if (!m) return null
  return { tag: m[1].toUpperCase(), value: m[2].trim() }
}

// Parse the LLM reply into structured parts
export function parseReply(reply, retrievedChunks) {
  const chunkById = new Map(retrievedChunks.map((c) => [c.id, c]))
  const rawLines = String(reply || '').split(/\r?\n/)

  const sayLines = []
  const srcIds = []
  const doActions = []
  const askLines = []

  for (const raw of rawLines) {
    if (!raw || !raw.trim()) continue
    const line = normalizeLine(raw)
    if (!line) continue
    const parsed = extractTag(line)

    if (!parsed) {
      // Model ignored the format entirely — keep prose as SAY so a correct
      // answer isn't silently dropped.
      if (sayLines.length === 0 && line.length > 3 && /[a-z]/i.test(line)) {
        sayLines.push(line)
      }
      continue
    }

    const { tag, value } = parsed
    if (tag === 'SAY') {
      if (value && value.length <= 320) sayLines.push(value)
    } else if (tag === 'SRC') {
      // Accept "SRC: id", "SRC: id, id2", "SRC: id id2"
      value.split(/[,\s]+/).forEach((id) => {
        if (id && chunkById.has(id)) srcIds.push(id)
      })
    } else if (tag === 'DO') {
      const m = value.match(/^go\s+(\S+)/i)
      if (m) doActions.push({ type: 'go', pageId: m[1] })
    } else if (tag === 'ASK') {
      if (value && value.length <= 48) askLines.push(value)
    }
  }

  const say = sayLines.join(' ').trim()
  const validSrcIds = [...new Set(srcIds.filter((id) => chunkById.has(id)))]
  const sources = validSrcIds.map((id) => ({
    id,
    label: chunkById.get(id).label,
  }))

  const validActions = []
  const buttons = []
  for (const action of doActions.slice(0, 2)) {
    const page = pageById(action.pageId)
    if (page) {
      validActions.push({ type: 'navigate', pageId: action.pageId })
      buttons.push({ label: page.label, pageId: action.pageId })
    }
  }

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

// Ungrounded ONLY when SAY is empty or a pure refusal.
// A missing SRC id is not grounds for dropping a good answer.
export function isUngrounded(parsed) {
  if (!parsed || !parsed.say) return true
  return isRefusal(parsed.say)
}