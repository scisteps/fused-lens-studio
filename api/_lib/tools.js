// api/_lib/tools.js
// Read-only Firestore lookups for the Guild Assistant (executive committee + headlines).
// Uses the Firestore REST API with the public web API key, so it needs NO Admin SDK and NO
// FIREBASE_PRIVATE_KEY. The collections must allow public reads in firestore.rules.

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'animationguilduganda-ef533'
const API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyDRYEynIyqJo_5hDvz8DKxH0DAAuhqeCD8'
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`

function decodeValue(v) {
  if (!v || typeof v !== 'object') return null
  if ('stringValue' in v) return v.stringValue
  if ('integerValue' in v) return Number(v.integerValue)
  if ('doubleValue' in v) return v.doubleValue
  if ('booleanValue' in v) return v.booleanValue
  if ('timestampValue' in v) return v.timestampValue
  if ('nullValue' in v) return null
  if ('referenceValue' in v) return v.referenceValue
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decodeValue)
  if ('mapValue' in v) {
    const out = {}
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) out[k] = decodeValue(val)
    return out
  }
  return null
}

async function fetchCollection(collectionPath, { pageSize = 50 } = {}) {
  const url = `${FIRESTORE_BASE}/${collectionPath}?key=${API_KEY}&pageSize=${pageSize}`
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
  if (!res.ok) {
    throw new Error(`Firestore read of "${collectionPath}" failed: HTTP ${res.status}`)
  }
  const data = await res.json()
  return (data.documents || []).map((doc) => {
    const out = { id: doc.name.split('/').pop() }
    for (const [key, val] of Object.entries(doc.fields || {})) out[key] = decodeValue(val)
    return out
  })
}

// Cache raw collections per warm instance. Failures are remembered for 60s so a blocked
// collection does not add 4s of latency to every chat message.
const cache = new Map()
async function cachedCollection(name, ttlMs) {
  const hit = cache.get(name)
  const now = Date.now()
  if (hit?.rows && now - hit.at < ttlMs) return hit.rows
  if (hit?.error && now - hit.at < 60 * 1000) throw hit.error
  try {
    const rows = await fetchCollection(name)
    cache.set(name, { at: now, rows })
    return rows
  } catch (error) {
    cache.set(name, { at: now, error })
    console.warn('[assistant] firestore:', error.message)
    throw error
  }
}

function strip(str, maxLen) {
  if (!str) return ''
  return String(str).slice(0, maxLen)
}

export async function getExecutiveCommittee() {
  const members = await cachedCollection('members', 10 * 60 * 1000)
  return [...members]
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((m) => ({
      name: strip(m.name, 80),
      role: strip(m.role, 80),
      extra: strip(m.extraInfo, 240),
    }))
    .filter((m) => m.name)
}

// Newest first. `exclude` (ids already shown) lets "more news" move on to older items.
export async function resolveHeadlines({ exclude = [], category, n = 3 } = {}) {
  const items = await cachedCollection('newsEvents', 5 * 60 * 1000)
  let rows = items
  if (category && category !== 'all') rows = rows.filter((i) => i.category === category)
  return [...rows]
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    .filter((i) => !exclude.includes(i.id))
    .slice(0, n)
    .map((i) => ({
      id: i.id,
      title: strip(i.title || '', 200),
      date: typeof i.date === 'string' ? i.date : '',
      category: i.category || 'news',
    }))
}

// For the diagnostics endpoint: bypasses the cache and reports each collection.
export async function firestoreHealth() {
  const out = {}
  for (const name of ['members', 'newsEvents']) {
    try {
      const rows = await fetchCollection(name, { pageSize: 1 })
      out[name] = { ok: true, sampleCount: rows.length }
    } catch (e) {
      out[name] = { ok: false, error: e.message }
    }
  }
  return out
}
