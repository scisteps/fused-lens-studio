// api/_lib/aiCompanionConfig.js
// Single source of truth for what the Guild assistant may DO.
// The LLM only produces WORDS. Every navigation target comes from SITE_MAP below,
// never from model output.
//
// >>> EDIT SITE_MAP so path/hash match the real routes/sections of your Vite site. <<<
// Your About section already uses id="about", so hash-style sections are assumed.
// For a real route use { path: '/news', hash: '' }. For a section use { path: '/', hash: 'news' }.

export const MOODS = ['idle', 'happy', 'thinking', 'celebrate', 'encourage'];

export const SITE_MAP = {
  home:       { label: 'Home',                    path: '/', hash: '' },
  about:      { label: 'About the Guild',         path: '/', hash: 'about' },
  membership: { label: 'Membership',              path: '/', hash: 'membership' },
  news:       { label: 'News & announcements',    path: '/', hash: 'news' },
  events:     { label: 'Events',                  path: '/', hash: 'events' },
  executive:  { label: 'Executive Committee',     path: '/', hash: 'executive' },
  contact:    { label: 'Contact the Guild',       path: '/', hash: 'contact' },
};

export const NAV_IDS = Object.keys(SITE_MAP);

// Returns the action object the browser executes, or null if the id is not on the map.
export function resolveNav(id) {
  const key = String(id || '').trim().toLowerCase();
  const n = SITE_MAP[key];
  if (!n) return null;
  return { type: 'navigate', id: key, label: n.label, path: n.path, hash: n.hash };
}

export const FEEDBACK_CATEGORIES = {
  bug_or_technical: 'Website problem',
  complaint: 'Complaint',
  suggestion: 'Suggestion',
  membership: 'Membership',
  events_news: 'Events or news',
  website_content: 'Website content',
  praise: 'Praise',
  other: 'General feedback',
};

// Predefined replies: no LLM involved. say = [mood, text] pairs; nav = SITE_MAP ids.
export const SCRIPTED = {
  greeting: {
    say: [
      ['happy', 'Hello! I am the Animation Guild of Uganda assistant.'],
      ['happy', 'Ask me about the Guild, membership, news or events.'],
    ],
    nav: ['about', 'membership', 'news'],
    suggestions: ['How do I join the Guild?', 'Who is on the Executive Committee?', 'What events are coming up?'],
  },
  thanks: {
    say: [['happy', 'You are welcome! Ask me anything else about the Guild.']],
    nav: [],
    suggestions: ['I want to give feedback'],
  },
  outOfScope: {
    say: [
      ['idle', 'That is outside what I can help with.'],
      ['idle', 'I can answer questions about the Guild, membership, news and events.'],
    ],
    nav: ['about', 'membership', 'news'],
    suggestions: ['What is the Guild?', 'How do I join the Guild?'],
  },
  notFound: {
    say: [
      ['thinking', 'I do not have confirmed information on that.'],
      ['idle', 'The Contact section is the best way to ask the Guild directly.'],
    ],
    nav: ['contact', 'about'],
    suggestions: ['What is the Guild?', 'I want to give feedback'],
  },
  private: {
    say: [
      ['idle', 'I cannot see member records, payments or application status.'],
      ['idle', 'Please contact the Guild directly for anything about your own account.'],
    ],
    nav: ['contact', 'membership'],
    suggestions: [],
  },
  feedbackAsk: {
    say: [
      ['happy', 'I would love to hear it. Type your feedback in your next message.'],
      ['idle', 'Please do not include phone numbers or other personal details.'],
    ],
    nav: [],
    suggestions: [],
  },
  feedbackFail: {
    say: [['idle', 'Sorry, I could not save your feedback just now. Please try again, or use the Contact section.']],
    nav: ['contact'],
    suggestions: [],
  },
};
