// api/_lib/companionTools.js
// Read-only access to the PUBLIC data the website itself shows: News, Events, Executive Committee.
// Each source below is an explicit allow-list: collection name, a "published" filter applied in the
// QUERY (so unpublished documents are never read), and the exact fields copied out.
// Nothing else in Firestore (members, payments, verification, admin) is ever touched.
//
// >>> CHECK every collection name, filter and field name against your real Firestore data. <<<
// Fields tried in order are separated by commas in first(...).

import { adminDb } from './firebaseAdmin.js';

const SOURCES = {
  news: {
    collection: 'news',
    filter: ['status', '==', 'published'], // CHECK: or ['published','==',true]
    page: 'news',
    limit: 20,
  },
  events: {
    collection: 'events',
    filter: ['status', '==', 'published'], // CHECK
    page: 'events',
    limit: 20,
  },
  executive: {
    collection: 'executiveCommittee',
    filter: null, // CHECK: if members have a visible/published flag, set it here, e.g. ['visible','==',true]
    page: 'executive',
    limit: 20,
  },
};

const TTL_MS = 5 * 60 * 1000;
let cache = { at: 0, docs: [] };

const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const first = (d, ...keys) => {
  for (const k of keys) if (d[k]) return d[k];
  return '';
};
const toMs = (t) => (t?.toMillis ? t.toMillis() : t?.seconds ? t.seconds * 1000 : t ? new Date(t).getTime() || 0 : 0);
const fmtDate = (ms) => (ms ? new Date(ms).toISOString().slice(0, 10) : '');

async function readSource(key) {
  const s = SOURCES[key];
  let q = adminDb.collection(s.collection);
  if (s.filter) q = q.where(...s.filter);
  const snap = await q.limit(s.limit).get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

function newsDocs(rows) {
  return rows
    .map((d) => ({ d, ms: toMs(first(d, 'date', 'publishedAt', 'createdAt')) }))
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 10)
    .map(({ d, ms }) => {
      const title = clip(first(d, 'title', 'headline'), 120);
      const body = clip(first(d, 'summary', 'excerpt', 'description', 'content'), 350);
      return {
        id: `news:${d.id}`,
        kind: 'news',
        page: 'news',
        title: `News: ${title}`,
        keywords: ['news', 'announcement', 'latest', 'update', title],
        text: `${title}.${ms ? ` Published ${fmtDate(ms)}.` : ''} ${body}`.trim(),
        followups: [],
      };
    })
    .filter((x) => x.title.length > 6);
}

function eventDocs(rows) {
  return rows
    .map((d) => ({ d, ms: toMs(first(d, 'date', 'startDate', 'startsAt')) }))
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 10)
    .map(({ d, ms }) => {
      const title = clip(first(d, 'title', 'name'), 120);
      const body = clip(first(d, 'summary', 'description', 'details'), 300);
      const where = clip(first(d, 'location', 'venue'), 100);
      return {
        id: `event:${d.id}`,
        kind: 'event',
        page: 'events',
        title: `Event: ${title}`,
        keywords: ['event', 'events', 'upcoming', 'workshop', title],
        text: `${title}.${ms ? ` Date: ${fmtDate(ms)}.` : ''}${where ? ` Location: ${where}.` : ''} ${body}`.trim(),
        followups: [],
      };
    })
    .filter((x) => x.title.length > 7);
}

// Name and role only. No emails, phone numbers or other contact details leave the server.
function executiveDocs(rows) {
  const people = rows
    .map((d) => ({
      name: clip(first(d, 'name', 'fullName'), 80),
      role: clip(first(d, 'role', 'position', 'title'), 80),
      order: Number(d.order ?? d.rank ?? 99),
    }))
    .filter((p) => p.name)
    .sort((a, b) => a.order - b.order);
  if (!people.length) return [];

  const list = people.map((p) => (p.role ? `${p.name} (${p.role})` : p.name)).join('; ');
  const docs = [{
    id: 'exec:list',
    kind: 'executive',
    page: 'executive',
    title: 'Current Executive Committee members',
    keywords: ['executive', 'committee', 'members', 'leaders', 'who', 'chairperson', 'secretary', 'treasurer'],
    text: `The Executive Committee listed on the website: ${list}.`,
    followups: [],
  }];
  for (const p of people) {
    if (!p.role) continue;
    docs.push({
      id: `exec:${p.name}`,
      kind: 'executive',
      page: 'executive',
      title: `${p.role}: ${p.name}`,
      keywords: [p.role, p.name, 'who is'],
      text: `${p.name} is listed as the ${p.role} of the Executive Committee.`,
      followups: [],
    });
  }
  return docs;
}

// Never throws. If Firestore is unavailable the assistant still works from the static knowledge base.
export async function getPublicDocs() {
  if (Date.now() - cache.at < TTL_MS) return cache.docs;
  try {
    const [news, events, exec] = await Promise.all([
      readSource('news').catch((e) => { console.error('[companionTools] news:', e.message); return []; }),
      readSource('events').catch((e) => { console.error('[companionTools] events:', e.message); return []; }),
      readSource('executive').catch((e) => { console.error('[companionTools] executive:', e.message); return []; }),
    ]);
    cache = { at: Date.now(), docs: [...newsDocs(news), ...eventDocs(events), ...executiveDocs(exec)] };
  } catch (e) {
    console.error('[companionTools] getPublicDocs failed:', e.message);
    cache = { at: Date.now() - TTL_MS + 30 * 1000, docs: cache.docs }; // retry in 30s, keep old docs
  }
  return cache.docs;
}
