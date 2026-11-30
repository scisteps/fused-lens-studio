// server/lib/assistant/retrieve.js
// Tokenise, synonym expansion, weighted keyword scoring, relevance gate.

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'this', 'to', 'was',
  'were', 'will', 'with', 'you', 'your', 'i', 'me', 'my', 'we', 'us', 'our',
  'can', 'could', 'should', 'would', 'do', 'does', 'did', 'have', 'had', 'has',
  'what', 'who', 'where', 'when', 'why', 'how', 'please', 'just', 'like', 'them',
  'they', 'their', 'there', 'here', 'then', 'than', 'too', 'very', 'so', 'but',
  'not', 'no', 'yes', 'ok', 'okay', 'hi', 'hello', 'hey', 'thanks', 'thank',
])

export const SYN = {
  join: ['membership', 'register', 'signup', 'sign up', 'become', 'apply', 'application'],
  cost: ['fee', 'fees', 'price', 'free', 'dues', 'payment', 'pay', 'charge', 'subscription'],
  leader: ['executive', 'committee', 'president', 'chair', 'secretary', 'treasurer', 'board', 'leadership', 'exco', 'officer'],
  perks: ['benefits', 'advantages', 'what do i get', 'why join', 'value', 'perks'],
  contact: ['email', 'phone', 'address', 'get in touch', 'reach', 'contact us', 'kampala'],
  news: ['headlines', 'latest', 'updates', 'what is happening', 'announcements', 'events'],
  signup: ['register', 'join', 'sign up', 'application', 'create account', 'account'],
  guild: ['animation', 'uganda', 'community', 'organisation', 'organization', 'association', 'about', 'mission', 'who we are'],
  animation: ['animator', 'animators', 'guild', 'cartoon', 'motion', 'vfx'],
  uganda: ['kampala', 'east africa', 'africa', 'ugandan'],
  event: ['events', 'workshop', 'workshops', 'meetup', 'meetups', 'screening', 'training', 'festival', 'festivals'],
  member: ['membership', 'members', 'join', 'register'],
  founder: ['founders', 'started', 'established', 'history', 'origin'],
  about: ['guild', 'mission', 'who we are', 'what is'],
  benefit: ['benefits', 'perks', 'why join', 'what do i get'],
  category: ['categories', 'professional', 'student', 'studio', 'international', 'honorary'],
}

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t))
}

function expand(tokens, synMap) {
  const expanded = new Set(tokens)
  for (const token of tokens) {
    const syns = synMap[token]
    if (syns) {
      for (const s of syns) {
        expanded.add(s)
        s.split(/\s+/).forEach((w) => {
          if (w && !STOP_WORDS.has(w)) expanded.add(w)
        })
      }
    }
  }
  return expanded
}

function overlap(queryTokens, targetTokensOrString) {
  const target = Array.isArray(targetTokensOrString)
    ? targetTokensOrString
    : tokenize(targetTokensOrString)
  let count = 0
  for (const t of queryTokens) {
    if (target.includes(t)) count += 1
  }
  return count
}

// Returns up to k chunks scoring at least min, sorted by score descending.
// If nothing reaches min, falls back to the single best positive-scoring chunk
// so a short one-word query still produces grounded output.
export function retrieve(message, chunks, { k = 4, min = 2 } = {}) {
  const q = expand(tokenize(message), SYN)

  const scored = chunks.map((c) => {
    const keywordScore = overlap(q, c.keywords || [])
    const titleScore = overlap(q, c.title || '')
    const textScore = overlap(q, c.text || '')
    const s = 3 * keywordScore + 2 * titleScore + 1 * textScore
    return { c, s }
  })

  const passing = scored
    .filter((x) => x.s >= min)
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map((x) => x.c)

  if (passing.length > 0) return passing

  const best = scored
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)[0]
  return best ? [best.c] : []
}

export function isLeadershipQuestion(message) {
  const m = String(message || '').toLowerCase()
  const leaderWords = [
    'exec', 'committee', 'president', 'chair', 'secretary', 'treasurer',
    'leader', 'board', 'who runs', 'who leads', 'leadership', 'exco',
    'executive committee', 'officer',
  ]
  return leaderWords.some((w) => m.includes(w))
}