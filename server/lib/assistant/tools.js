// server/lib/assistant/tools.js
// Read-only tools: resolveHeadlines and getExecutiveCommittee.
// Uses the Firebase REST API (not Admin SDK) to read public collections.
// Field whitelists protect against over-fetching.

const PROJECT_ID = 'animationguilduganda-ef533'
const API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyDRYEynIyqJo_5hDvz8DKxH0DAAuhqeCD8'

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`

async function fetchCollection(collectionPath, { pageSize = 20 } = {}) {
  const url = `${FIRESTORE_BASE}/${collectionPath}?key=${API_KEY}&pageSize=${pageSize}`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Firestore read failed: ${res.status}`)
  }
  const data = await res.json()
  return (data.documents || []).map((doc) => {
    const fields = doc.fields || {}
    const out = { id: doc.name.split('/').pop() }
    for (const [key, val] of Object.entries(fields)) {
      if (val.stringValue !== undefined) out[key] = val.stringValue
      else if (val.integerValue !== undefined) out[key] = val.integerValue
      else if (val.doubleValue !== undefined) out[key] = val.doubleValue
      else if (val.booleanValue !== undefined) out[key] = val.booleanValue
      else if (val.timestampValue !== undefined) out[key] = val.timestampValue
      else if (val.arrayValue !== undefined) out[key] = val.arrayValue.values.map((v) => v.stringValue || v)
      else if (val.mapValue !== undefined) out[key] = val.mapValue.fields
    }
    return out
  })
}

function strip(str, maxLen) {
  if (!str) return ''
  return String(str).slice(0, maxLen)
}

// Cache for executive committee (10 minutes)
let committeeCache = { at: 0, rows: [] }

export async function getExecutiveCommittee() {
  if (Date.now() - committeeCache.at < 10 * 60 * 1000) {
    return committeeCache.rows
  }
  const members = await fetchCollection('members')
  // Mirror useCollection ordering: ordered by 'order' asc
  members.sort((a, b) => (a.order || 0) - (b.order || 0))
  const rows = members
    .map((m) => ({
      name: strip(m.name, 80),
      role: strip(m.role, 80),
      extra: strip(m.extraInfo, 240),
    }))
    .filter((m) => m.name)
  committeeCache = { at: Date.now(), rows }
  return rows
}

// Resolve headlines from newsEvents collection
let headlinesCache = { at: 0, rows: [] }

export async function resolveHeadlines({ exclude = [], category, n = 3 } = {}) {
  if (Date.now() - headlinesCache.at < 5 * 60 * 1000) {
    return headlinesCache.rows
  }
  const newsItems = await fetchCollection('newsEvents')
  let filtered = newsItems
  if (category && category !== 'all') {
    filtered = filtered.filter((item) => item.category === category)
  }
  // Shuffle (Fisher-Yates)
  const shuffled = [...filtered]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const result = shuffled
    .filter((item) => !exclude.includes(item.id))
    .slice(0, n)
    .map((item) => ({
      id: item.id,
      title: strip(item.title || '', 200),
      date: item.date || '',
      category: item.category || 'news',
    }))
  headlinesCache = { at: Date.now(), rows: result }
  return result
}