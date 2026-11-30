// assistantScripts.js: replies that cost no server call and work offline.
// Replaces Scripts.js + offlineCompanion.js + the scripted part of companionFeatures.js.
// A bubble = { segments: [{text, mood}], options: [{label, nav?|cancelFeedback?}], suggestions: [string] }
import { SITE_MAP } from './siteMap';

const seg = (text, mood = 'idle') => ({ text, mood });

export const greetingBubble = (page) => {
  const here = SITE_MAP[page]?.label;
  return {
    segments: [
      seg('Hello! I am the Animation Guild of Uganda assistant.', 'happy'),
      seg(here && page !== 'home' ? `Ask me anything about the Guild, or about ${here.toLowerCase()}.` : 'Ask me about the Guild, membership, news or events.', 'happy'),
    ],
    options: [
      { label: SITE_MAP.membership.label, nav: 'membership' },
      { label: SITE_MAP.news.label, nav: 'news' },
      { label: SITE_MAP.events.label, nav: 'events' },
    ],
    suggestions: ['How do I join the Guild?', 'Who is on the Executive Committee?', 'What is the Guild?'],
  };
};

export const offlineBubble = () => ({
  segments: [seg('You seem to be offline, so I cannot answer questions right now.', 'idle'), seg('The buttons below still work.', 'idle')],
  options: [
    { label: SITE_MAP.about.label, nav: 'about' },
    { label: SITE_MAP.membership.label, nav: 'membership' },
    { label: SITE_MAP.contact.label, nav: 'contact' },
  ],
  suggestions: [],
});

export const backOnlineBubble = () => ({
  segments: [seg('You are back online. What would you like to know?', 'happy')],
  options: [],
  suggestions: ['How do I join the Guild?'],
});

export const errorBubble = () => ({
  segments: [seg('Sorry, I could not process that just now. Please try again, or contact the Guild directly.', 'thinking')],
  options: [{ label: SITE_MAP.contact.label, nav: 'contact' }],
  suggestions: [],
});

export const rateLimitedBubble = () => ({
  segments: [seg('I am getting a lot of questions right now. Please try again in a moment.', 'thinking')],
  options: [{ label: SITE_MAP.contact.label, nav: 'contact' }],
  suggestions: [],
});

export const feedbackAskBubble = () => ({
  segments: [
    seg('I would love to hear it. Type your feedback in the box below.', 'happy'),
    seg('Please do not include phone numbers or other personal details.', 'idle'),
  ],
  options: [{ label: 'Never mind', cancelFeedback: true }],
  suggestions: [],
});

export const feedbackCancelledBubble = () => ({
  segments: [seg('No problem. What else can I help you with?', 'happy')],
  options: [],
  suggestions: ['How do I join the Guild?', 'What events are coming up?'],
});

export const nudgeText = 'Questions about the Guild or how to join? Ask me.';

// ── Local navigation shortcuts: "open membership", "take me to events"... (no server call) ──
const NAV_VERB = /^(please\s+)?(open|go to|take me( to)?|show( me)?|bring me( to)?|where( is|'s)?)\b/i;
const QUESTION_WORDS = /\b(how|what|who|when|why|which|much|cost|fee|fees|price|requirement|requirements)\b/i;
const TARGETS = [
  { re: /\b(member|membership|join|register|registration)\b/i, id: 'membership', label: 'the Membership section' },
  { re: /\b(news|announcements?)\b/i, id: 'news', label: 'the News section' },
  { re: /\bevents?\b/i, id: 'events', label: 'the Events section' },
  { re: /\b(executive|committee|leadership|leaders)\b/i, id: 'executive', label: 'the Executive Committee' },
  { re: /\bcontact\b/i, id: 'contact', label: 'the Contact section' },
  { re: /\babout\b/i, id: 'about', label: 'the About section' },
  { re: /\bhome\b/i, id: 'home', label: 'the top of the page' },
];

// Returns { bubble, navId } or null. Only short, plainly navigational messages match.
export function localNavReply(message) {
  const text = String(message || '').trim();
  if (text.split(/\s+/).length > 6 || !NAV_VERB.test(text) || QUESTION_WORDS.test(text)) return null;
  const hit = TARGETS.find((t) => t.re.test(text));
  if (!hit) return null;
  return {
    navId: hit.id,
    bubble: { segments: [seg(`Sure, taking you to ${hit.label}.`, 'happy')], options: [{ label: SITE_MAP[hit.id].label, nav: hit.id }], suggestions: [] },
  };
}
