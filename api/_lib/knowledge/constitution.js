// server/lib/assistant/knowledge/constitution.js
// Constitution chunks — split by Article and Section, about 150-250 words each.
// Use ids like const-art-4-2 and labels like "Constitution, Article 4.2".

export const CONSTITUTION_CHUNKS = [
  {
    id: 'const-art-4-1',
    kind: 'constitution',
    title: 'Article 4 — Membership',
    keywords: ['membership', 'article 4', 'member', 'eligibility', 'dues'],
    text: 'Article 4.1: Membership is open to individuals and organisations connected with animation and related digital creative arts in East Africa. Categories include Professional, Student, Studio/Corporate, International/Associate, and Honorary/Patron. Membership fees are determined by the Executive Committee and reviewed annually.',
    label: 'Constitution, Article 4.1',
    show: null,
  },
  {
    id: 'const-art-4-2',
    kind: 'constitution',
    title: 'Article 4.2 — Member Rights',
    keywords: ['rights', 'vote', 'stand for office', 'member privileges'],
    text: 'Article 4.2: Members in good standing have the right to vote at general meetings, stand for eligible Guild positions, receive information about Guild activities and finances, and participate in Guild programmes and events.',
    label: 'Constitution, Article 4.2',
    show: null,
  },
  {
    id: 'const-art-5-1',
    kind: 'constitution',
    title: 'Article 5 — Executive Committee',
    keywords: ['executive committee', 'article 5', 'officers', 'president', 'treasurer'],
    text: 'Article 5.1: The Executive Committee manages the affairs of the Guild between general meetings. Officers include the President, Vice President, Secretary, Treasurer, and such other officers as may be elected. The Committee is elected by the membership at the Annual General Meeting.',
    label: 'Constitution, Article 5.1',
    show: null,
  },
  {
    id: 'const-art-5-2',
    kind: 'constitution',
    title: 'Article 5.2 — Treasurer Duties',
    keywords: ['treasurer', 'finance', 'dues', 'budget', 'funds'],
    text: 'Article 5.2: The Treasurer is responsible for the Guild\'s funds, collecting dues, maintaining financial records, preparing budgets, and presenting financial reports to the Executive Committee and at general meetings.',
    label: 'Constitution, Article 5.2',
    show: null,
  },
  {
    id: 'const-art-6-1',
    kind: 'constitution',
    title: 'Article 6 — Meetings',
    keywords: ['meetings', 'annual general meeting', 'quorum', 'agm'],
    text: 'Article 6.1: The Guild holds an Annual General Meeting each year. Quorum for general meetings is one-third of the voting membership. Special meetings may be called by the Executive Committee or by petition of one-tenth of the members.',
    label: 'Constitution, Article 6.1',
    show: null,
  },
  {
    id: 'const-art-7-1',
    kind: 'constitution',
    title: 'Article 7 — Amendments',
    keywords: ['amendment', 'amend', 'constitution change', 'article 7'],
    text: 'Article 7.1: This Constitution may be amended by a two-thirds majority vote at a general meeting. Proposed amendments must be circulated to members at least 21 days before the meeting.',
    label: 'Constitution, Article 7.1',
    show: null,
  },
]

export function findConstitutionChunk(id) {
  return CONSTITUTION_CHUNKS.find((c) => c.id === id) || null
}
export function allConstitutionChunks() {
  return CONSTITUTION_CHUNKS
}