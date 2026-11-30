// GuildAssistant.jsx: mount ONCE in App.jsx (see README.md).
//
// How a message is handled:
//   offline?                -> instant offline reply
//   "open membership" etc.  -> local navigation, no server call
//   feedback mode           -> sent to /api/ai-companion with context.mode = 'feedback'
//   otherwise               -> /api/ai-companion (retrieval first, LLM only if evidence was found)
//
// The server only sends words, suggestions and navigation ids. Buttons are built from the local
// SITE_MAP, so nothing the server returns can send a visitor somewhere that is not on the map.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import AssistantOrb from './AssistantOrb';
import { SITE_MAP, goToSite } from './siteMap';
import { useActivePage } from './useActivePage';
import {
  greetingBubble, offlineBubble, backOnlineBubble, errorBubble, rateLimitedBubble,
  feedbackAskBubble, feedbackCancelledBubble, localNavReply, nudgeText,
} from './assistantScripts';
import './guildAssistant.css';

const API_URL = '/api/ai-companion';
const MOODS = ['idle', 'happy', 'thinking', 'celebrate', 'encourage'];
const NUDGE_KEY = 'aguNudgeShown';
const NUDGE_DELAY_MS = 20000;

const clientId = () => {
  try {
    let id = localStorage.getItem('aguClientId');
    if (!id) {
      id = (crypto.randomUUID && crypto.randomUUID()) || String(Math.random()).slice(2) + Date.now();
      localStorage.setItem('aguClientId', id);
    }
    return id;
  } catch { return 'none'; }
};

const ss = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
};

// Types the whole reply and reports which segment is being typed (so the mood can change mid-reply).
function useTypewriter(segments, key, speed = 12) {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const full = useMemo(() => (segments || []).map((s) => s.text).join(' '), [segments]);
  const bounds = useMemo(() => {
    let acc = 0;
    return (segments || []).map((s) => (acc += s.text.length + 1));
  }, [segments]);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!full) { setN(0); return undefined; }
    if (reduce) { setN(full.length); return undefined; }
    setN(0);
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= full.length) clearInterval(t);
    }, speed);
    return () => clearInterval(t);
  }, [full, key, reduce, speed]);

  const done = n >= full.length;
  let idx = bounds.findIndex((b) => n < b);
  if (idx < 0) idx = Math.max(0, (segments?.length || 1) - 1);
  return { shown: full.slice(0, n), done, skip: () => setN(full.length), segIdx: idx };
}

// Turns ANY server output into a safe bubble. Never throws.
function normalizeReply(data) {
  const d = data && typeof data === 'object' ? data : {};

  let segments = (Array.isArray(d.segments) ? d.segments : [])
    .map((s) => ({
      text: String(s?.text ?? '').trim().slice(0, 400),
      mood: MOODS.includes(s?.mood) ? s.mood : 'idle',
    }))
    .filter((s) => s.text);

  if (!segments.length) {
    const single = [d.reply, d.text, d.response].find((v) => typeof v === 'string' && v.trim());
    segments = [{ text: single ? single.trim().slice(0, 600) : "Sorry, I didn't catch that. Could you rephrase?", mood: 'idle' }];
  }

  // Buttons: only ids that exist in the LOCAL site map, label and destination taken from the local map.
  const options = [];
  (Array.isArray(d.actions) ? d.actions : []).forEach((a) => {
    if (a?.type === 'navigate' && SITE_MAP[a.id] && !options.some((o) => o.nav === a.id) && options.length < 3) {
      options.push({ label: SITE_MAP[a.id].label, nav: a.id });
    }
  });

  const suggestions = (Array.isArray(d.suggestions) ? d.suggestions : [])
    .map((s) => (typeof s === 'string' ? s.trim().slice(0, 48) : ''))
    .filter(Boolean)
    .slice(0, 3);

  return { segments, options, suggestions, awaitingFeedback: d.awaitingFeedback === true };
}

export default function GuildAssistant() {
  const page = useActivePage();

  const [open, setOpen] = useState(false);
  const [bubble, setBubble] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastUser, setLastUser] = useState('');
  const [nudge, setNudge] = useState(false);
  const [feedbackMode, setFeedbackMode] = useState(false);

  const history = useRef([]);
  const wasOffline = useRef(false);
  const openRef = useRef(false); openRef.current = open;
  const feedbackRef = useRef(false); feedbackRef.current = feedbackMode;
  const pageRef = useRef(page); pageRef.current = page;
  const inputRef = useRef(null);
  const showRef = useRef(null);

  const { shown, done, skip, segIdx } = useTypewriter(busy ? null : bubble?.segments, bubble?.key);

  const show = (b) => setBubble({ ...b, key: Date.now() });
  showRef.current = show;

  // ── open / close ──
  const openAssistant = () => {
    setNudge(false);
    setOpen(true);
    if (!bubble) show(greetingBubble(pageRef.current));
  };
  const close = () => { setOpen(false); setFeedbackMode(false); };

  useEffect(() => { if (open) inputRef.current?.focus(); }, [open, bubble?.key]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // ── one-time nudge while closed ──
  useEffect(() => {
    if (open || ss.get(NUDGE_KEY)) return undefined;
    const t = setTimeout(() => {
      if (document.visibilityState === 'visible' && !openRef.current) { setNudge(true); ss.set(NUDGE_KEY, '1'); }
    }, NUDGE_DELAY_MS);
    return () => clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (!nudge) return undefined;
    const t = setTimeout(() => setNudge(false), 14000);
    return () => clearTimeout(t);
  }, [nudge]);

  // ── offline / back online ──
  useEffect(() => {
    const goOff = () => { wasOffline.current = true; if (openRef.current) showRef.current(offlineBubble()); };
    const goOn = () => {
      if (!wasOffline.current) return;
      wasOffline.current = false;
      if (openRef.current) showRef.current(backOnlineBubble());
    };
    window.addEventListener('offline', goOff);
    window.addEventListener('online', goOn);
    return () => { window.removeEventListener('offline', goOff); window.removeEventListener('online', goOn); };
  }, []);

  // ── navigation ──
  const navigateTo = (id) => {
    if (!SITE_MAP[id]) return;
    goToSite(id);
    if (window.innerWidth < 600) setOpen(false); // small screens: get out of the way so the section is visible
  };

  // ── option / chip taps ──
  const perform = (o) => {
    if (o.nav) { navigateTo(o.nav); return; }
    if (o.cancelFeedback) { setFeedbackMode(false); show(feedbackCancelledBubble()); }
  };

  const startFeedback = () => {
    setFeedbackMode(true);
    show(feedbackAskBubble());
  };

  // ── server ──
  const askServer = async (message, prior, mode) => {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Companion-Client': clientId() },
      body: JSON.stringify({
        message,
        history: prior,
        context: { page: pageRef.current, pageName: SITE_MAP[pageRef.current]?.label || pageRef.current, mode },
      }),
    });
    if (!res.ok) {
      console.error('[GuildAI] API error', res.status);
      throw new Error(String(res.status));
    }
    const raw = await res.text();
    let body;
    try { body = JSON.parse(raw); } catch { body = { text: raw.slice(0, 600) }; }
    return normalizeReply(body);
  };

  const ask = async (message) => {
    setBusy(true);
    setLastUser(message);
    const prior = history.current.slice(-10);
    const mode = feedbackRef.current ? 'feedback' : 'chat';
    let reply;
    let keepFeedback = false;

    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        reply = offlineBubble();
        keepFeedback = mode === 'feedback';
      } else {
        const local = mode === 'chat' ? localNavReply(message) : null;
        if (local) {
          reply = local.bubble;
          goToSite(local.navId);
          if (window.innerWidth < 600) setOpen(false);
        } else {
          reply = await askServer(message, prior, mode);
          if (reply.awaitingFeedback) setFeedbackMode(true);
        }
      }
    } catch (err) {
      const status = Number(err?.message);
      reply = status === 429 || status === 503 ? rateLimitedBubble() : errorBubble();
      keepFeedback = mode === 'feedback'; // the feedback was not saved: let the visitor retry
    }

    if (mode === 'feedback' && !keepFeedback) setFeedbackMode(false);

    // Feedback text is never kept in the chat history sent back to the server.
    if (mode === 'chat') {
      history.current.push(
        { role: 'user', content: message },
        { role: 'assistant', content: reply.segments.map((s) => s.text).join(' ') }
      );
      history.current = history.current.slice(-20);
    }

    setBusy(false);
    show(reply);
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = text.trim();
    if (!v || busy) return;
    setText('');
    await ask(v);
  };

  // ── render ──
  if (!open) {
    return (
      <div className="gai-root">
        <div className="gai-launcher">
          {nudge && (
            <div className="gai-nudge" role="status">
              <button type="button" className="gai-nudge-x" aria-label="Dismiss" onClick={() => setNudge(false)}>×</button>
              <p>{nudgeText}</p>
              <div className="gai-options">
                <button type="button" onClick={openAssistant}>Ask a question</button>
              </div>
            </div>
          )}
          <button type="button" className="gai-orb-btn" onClick={openAssistant} aria-label="Open the Animation Guild of Uganda assistant">
            <AssistantOrb size={68} mood="idle" />
          </button>
        </div>
      </div>
    );
  }

  const mood = busy ? 'thinking' : bubble?.segments?.[segIdx]?.mood || 'idle';
  const placeholder = feedbackMode ? 'Type your feedback…' : 'Ask me about the Guild…';

  return (
    <div className="gai-root">
      <div className="gai-panel" role="dialog" aria-label="Animation Guild of Uganda assistant">
        <button type="button" className="gai-x" onClick={close} aria-label="Close assistant">✕</button>

        <div className="gai-character">
          <AssistantOrb size={96} mood={mood} talking={!busy && !done} />
        </div>

        {lastUser && !feedbackMode && <p className="gai-you">You: {lastUser}</p>}

        <div className="gai-dialogue" aria-live="polite" onClick={skip}>
          <p>{busy ? 'Thinking…' : shown}</p>

          {done && !busy && bubble?.options?.length > 0 && (
            <div className="gai-options">
              {bubble.options.map((o) => (
                <button key={o.label} type="button" onClick={(ev) => { ev.stopPropagation(); perform(o); }}>{o.label}</button>
              ))}
            </div>
          )}

          {done && !busy && bubble?.suggestions?.length > 0 && (
            <div className="gai-chips">
              {bubble.suggestions.map((s) => (
                <button key={s} type="button" onClick={(ev) => { ev.stopPropagation(); ask(s); }}>{s}</button>
              ))}
            </div>
          )}
        </div>

        <form className="gai-composer" onSubmit={submit}>
          <input
            ref={inputRef}
            className={feedbackMode ? 'gai-feedback-mode' : ''}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            maxLength={feedbackMode ? 600 : 300}
            aria-label={placeholder}
          />
          <button type="submit" disabled={busy || !text.trim()}>{feedbackMode ? 'Submit' : 'Send'}</button>
        </form>

        <p className="gai-foot">
          <span>Please do not share personal details.</span>
          {!feedbackMode && <button type="button" className="gai-link" onClick={startFeedback}>Give feedback</button>}
        </p>
      </div>
    </div>
  );
}
