// api/_lib/companion/Brain.js
// Cleans the context sent by the browser and parses the LLM's SAY/DO/ASK reply into
// { segments, actions, suggestions }. Navigation is validated against SITE_MAP:
// anything the model invents is dropped, never passed to the browser.
import { buildPrompt } from './prompt.js';
import { MOODS, NAV_IDS, resolveNav } from '../aiCompanionConfig.js';

export { buildPrompt };

const SAY_RE = /^SAY\[([^\]]+)\]\s*:\s*(.*)$/i;
const DO_RE = /^DO:\s*(.*)$/i;
const ASK_RE = /^ASK:\s*(.*)$/i;
const URL_RE = /(https?:\/\/|www\.)\S+/gi;
const EMAIL_RE = /\S+@\S+\.\S+/g;

const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>`]/g, ' ').trim().slice(0, n);

// Only a few harmless fields are accepted from the browser. Nothing else can reach the prompt.
export function cleanContext(ctx) {
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  return {
    page: str(c.page, 40) || 'unknown',
    pageName: str(c.pageName || c.page, 60) || 'unknown',
    mode: c.mode === 'feedback' ? 'feedback' : 'chat',
  };
}

const safeText = (t) => t.replace(URL_RE, '').replace(EMAIL_RE, '').replace(/\s+/g, ' ').trim();

export function parseReply(raw) {
  const lines = String(raw ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const segments = [];
  const actions = [];
  const suggestions = [];

  for (const line of lines) {
    const m = line.match(SAY_RE);
    if (m) {
      const mood = MOODS.includes(m[1].toLowerCase()) ? m[1].toLowerCase() : 'idle';
      const text = safeText(m[2]).slice(0, 320);
      if (text) segments.push({ text, mood });
      continue;
    }
    const d = line.match(DO_RE);
    if (d) {
      const go = d[1].trim().match(/^go\s+(\S+)/i);
      if (go) {
        const id = go[1].toLowerCase().replace(/^go_/, '');
        const nav = NAV_IDS.includes(id) ? resolveNav(id) : null;
        if (nav && !actions.some((a) => a.id === nav.id)) actions.push(nav);
      }
      continue; // any other DO line is ignored
    }
    const a = line.match(ASK_RE);
    if (a) {
      const s = safeText(a[1]).slice(0, 48);
      if (s) suggestions.push(s);
    }
  }

  if (!segments.length) {
    const fallback = safeText(lines.filter((l) => !DO_RE.test(l) && !ASK_RE.test(l)).join(' ')).slice(0, 320);
    segments.push({ text: fallback || 'I am here to help with questions about the Guild.', mood: 'idle' });
  }

  return { segments, actions: actions.slice(0, 2), suggestions: suggestions.slice(0, 3) };
}
