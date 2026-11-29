// server/lib/assistant/retrieve.js
// Tokenise, synonym expansion, weighted keyword scoring, and the relevance gate.
// No embeddings — predictable, tunable, works offline.

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'this', 'to', 'was',
  'were', 'will', 'with', 'you', 'your', 'i', 'me', 'my', 'we', 'us', 'our',
  'can', 'could', 'should', 'would', 'do', 'does', 'did', 'have', 'had', 'has',
  'what', 'who', 'where', 'when', 'why', 'how', 'please', 'just', 'like', 'them',
  'they', 'their', 'there', 'here', 'then', 'than', 'too', 'very', 'so', 'but',
  'not', 'no', 'yes', 'ok', 'okay', 'hi', 'hello', 'hey', 'thanks', 'thank',
])

// Synonyms map a query term to additional related terms.
// Used to broaden recall without changing the stored chunks.
export const SYN = {
  join: ['membership', 'register', 'signup', 'sign up', 'become'],
  cost: ['fee', 'price', 'free', 'dues', 'payment', 'pay', 'charge'],
  leader: ['executive', 'committee', 'president', 'chair', 'secretary', 'treasurer', 'board'],
  perks: ['benefits', 'advantages', 'what do i get', 'why join'],
  contact: ['email', 'phone', 'address', 'get in touch', 'reach'],
  news: ['headlines', 'latest', 'updates', 'what is happening'],
  signup: ['register', 'join', 'sign up', 'application', 'create account'],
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
        // also add individual words from multi-word synonyms
        s.split(/\s+/).forEach((w) => expanded.add(w))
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

// retrieve(message, chunks, { k, min })
// Returns up to k chunks scoring at least min, sorted by score descending.
export function retrieve(message, chunks, { k = 4, min = 2 } = {}) {
  const q = expand(tokenize(message), SYN)

  const scored = chunks.map((c) => {
    const keywordScore = overlap(q, c.keywords || [])
    const titleScore = overlap(q, c.title || '')
    const textScore = overlap(q, c.text || '')
    const s = 3 * keywordScore + 2 * titleScore + 1 * textScore
    return { c, s }
  })

  return scored
    .filter((x) => x.s >= min)
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map((x) => x.c)
}

// isLeadershipQuestion checks if the message is about leadership / committee.
export function isLeadershipQuestion(message) {
  const m = String(message || '').toLowerCase()
  const leaderWords = [
    'exec', 'committee', 'president', 'chair', 'secretary', 'treasurer',
    'leader', 'board', 'who runs', 'who leads', 'leadership', 'exco',
    'executive committee', 'officer',
  ]
  return leaderWords.some((w) => m.includes(w))
}