// api/_lib/companion/retrieve.js
// Tiny keyword retrieval (BM25-style) over the knowledge base + public Firestore items.
// No embeddings, no external calls. If nothing scores above the threshold, search()
// returns [] and the handler does NOT call the LLM.

const STOP = new Set(
  ('a an the is are was were be been am do does did can could should would will shall may might i me my we our you your ' +
    'it its of to in on at for from with about and or but if then so as by this that these those what whats which who whom ' +
    'how when where why tell please want like know need get any some there here have has had not no yes also just more much ' +
    'many very hi hello hey ok okay').split(' ')
);

// Query word -> extra words that mean the same thing in the Guild's vocabulary.
const SYN = {
  join: ['member', 'apply', 'application'], register: ['member', 'apply', 'application'],
  registration: ['member', 'apply', 'application'], signup: ['member', 'apply'], enrol: ['member', 'apply'],
  enroll: ['member', 'apply'], become: ['member'],
  cost: ['fee'], price: ['fee'], pay: ['fee'], payment: ['fee'], subscription: ['fee'], charge: ['fee'], afford: ['fee'],
  leader: ['executive', 'committee'], leaders: ['executive', 'committee'], leadership: ['executive', 'committee'],
  board: ['executive', 'committee'], team: ['executive', 'committee'], officer: ['executive'], officers: ['executive'],
  president: ['chairperson'], head: ['chairperson'], boss: ['chairperson'], chair: ['chairperson'],
  announcement: ['news'], announcements: ['news'], update: ['news'], updates: ['news'], latest: ['news'],
  upcoming: ['event'], happening: ['event'], workshop: ['event'], festival: ['event'], screening: ['event'],
  location: ['office'], address: ['office'], based: ['office'], find: ['office'], reach: ['contact'],
  leave: ['resign'], quit: ['resign'], cancel: ['resign'], kicked: ['expel'], expelled: ['expel'],
  election: ['elect'], elections: ['elect'], funding: ['fund'], money: ['fund', 'fee'],
  company: ['corporate', 'studio'], foreign: ['international'], abroad: ['international'], outside: ['international'],
  goals: ['objective'], mission: ['objective'], purpose: ['objective'], aim: ['objective'], aims: ['objective'],
  requirements: ['eligible', 'eligibility'], registered: ['legal', 'incorporated'], legally: ['legal'],
  meeting: ['general'], agm: ['annual'], qualify: ['eligible', 'eligibility'],
};

// Words that appear on almost every page or are just place names: they never count as a real match alone.
const WEAK = new Set(['guild', 'animation', 'animator', 'kampala', 'uganda', 'ugandan', 'website', 'site']);

const stem = (w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w);
const words = (s) =>
  String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
export const tokenize = (s) => words(s).map(stem);

const K1 = 1.2;
const B = 0.75;

/**
 * @param {string} query
 * @param {Array<{id,title,text,keywords?,page?}>} docs
 * @returns docs (with .score) sorted best-first, only if relevant enough
 */
export function search(query, docs, { limit = 4, minScore = 2.0 } = {}) {
  const raw = words(query);
  const primary = [...new Set(raw.map(stem))];
  if (!primary.length || !docs.length) return [];

  const strongTerms = primary.filter((t) => !WEAK.has(t));
  // If the question is only about "the Guild" in general, treat those words as real matches.
  const strong = new Set(strongTerms.length ? strongTerms : primary);
  const weights = new Map(primary.map((t) => [t, strong.has(t) ? 1 : 0.4]));
  for (const w of raw) for (const s of SYN[w] || []) {
    const st = stem(s);
    if (!weights.has(st)) weights.set(st, 0.6);
  }

  const idx = docs.map((d) => {
    const kw = (d.keywords || []).join(' ');
    const toks = [...tokenize(d.title), ...tokenize(d.title), ...tokenize(kw), ...tokenize(kw), ...tokenize(d.text)];
    const tf = new Map();
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    return { d, tf, len: toks.length || 1 };
  });

  const N = idx.length;
  const avgdl = idx.reduce((s, x) => s + x.len, 0) / N;
  const df = new Map();
  for (const t of weights.keys()) df.set(t, idx.filter((x) => x.tf.has(t)).length);

  const scored = [];
  for (const x of idx) {
    let score = 0;
    let primaryHits = 0;
    for (const [t, w] of weights) {
      const f = x.tf.get(t);
      if (!f) continue;
      if (strong.has(t)) primaryHits += 1;
      const n = df.get(t);
      const idf = Math.max(0.6, Math.log(1 + (N - n + 0.5) / (n + 0.5)));
      score += w * idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * x.len) / avgdl)));
    }
    // A hit must match at least one word the user actually typed (not only a synonym).
    if (primaryHits >= 1 && score >= (strongTerms.length ? minScore : 0.5)) scored.push({ ...x.d, score });
  }

  scored.sort((a, b) => b.score - a.score);
  if (!scored.length) return [];
  const top = scored[0].score;
  return scored.filter((h) => h.score >= top * 0.6).slice(0, limit);
}
