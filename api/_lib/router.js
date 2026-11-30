// server/lib/assistant/router.js
// Deterministic router — no LLM involved. Handles greetings, navigation,
// sign-up help, and headline requests instantly and free of charge.
// Returns a reply object if it matches, otherwise null.

import { PAGES, pageById, pageForPath } from './assistantSiteMap.js'
import { resolveHeadlines } from './tools.js'
import { SIGNUP_STEPS } from './knowledge/signupGuide.js'

const NAV_VERBS = ['open', 'go to', 'take me to', 'where is', 'show me', 'navigate to', 'visit']
const GREETING_PATTERNS = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'greetings', 'howdy', 'yo']
const THANKS_PATTERNS = ['thank', 'thanks', 'thank you', 'appreciate']
const SIGNUP_PATTERNS = ['how do i sign up', 'how do i join', 'how do i register', 'sign up', 'join', 'register', 'create account', 'sign-up', 'signup', 'become a member', 'how to join', 'how to sign up', 'membership application']
const LOGIN_PATTERNS = ['log in', 'login', 'sign in', 'sign-in', 'already a member']
const NEWS_PATTERNS = ['news', 'latest', 'headlines', 'what is happening', "what's happening", 'give me some news', 'show me news', 'latest news', 'recent news', 'updates', 'current events']

const routerContext = { signedIn: false }

export async function route(message, context) {
  const m = String(message || '').trim()
  const lower = m.toLowerCase()
  const { pageId, signedIn } = context || {}
  routerContext.signedIn = signedIn || false

  if (!m) return null

  if (isGreeting(lower)) return greetingReply(signedIn)
  if (isThanks(lower)) return thanksReply()

  const navReply = matchNavigation(m, lower)
  if (navReply) return navReply

  if (isSignupRequest(lower)) return signupHelpReply(signedIn)
  if (isNewsRequest(lower)) return newsReply(context)
  if (isMenuRequest(lower)) return menuReply(signedIn)

  return null
}

// Whole-word / whole-phrase match. Plain includes() made "what is this" a greeting ("hi" in
// "this") and "your fees" a greeting ("yo" in "your").
function hasPhrase(lower, phrase) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(lower)
}

function isGreeting(lower) {
  const words = lower.split(/\s+/).filter(Boolean)
  if (words.length <= 3) {
    return GREETING_PATTERNS.some((p) => hasPhrase(lower, p))
  }
  return false
}

function isThanks(lower) {
  return THANKS_PATTERNS.some((p) => hasPhrase(lower, p)) && lower.split(/\s+/).length <= 4
}

function matchNavigation(message, lower) {
  const verb = NAV_VERBS.find((v) => lower.startsWith(v + ' ') || lower === v)
  if (!verb) return null

  const target = lower.replace(verb, '').trim()

  for (const page of PAGES) {
    for (const alias of page.aliases) {
      if (target === alias || target.includes(alias)) {
        // guestOnly pages (Sign Up, Log in) make no sense once the visitor is signed in.
        const alreadyIn = page.guestOnly && routerContext.signedIn
        if (alreadyIn) {
          return {
            mode: 'local',
            text: `You're already signed in, so you don't need the ${page.label} page. Is there anything else I can help with?`,
            source: null,
            actions: [],
            buttons: [],
            headlines: [],
            suggestions: ['Latest news', 'Meet the committee'],
          }
        }
        return {
          mode: 'local',
          text: `Sure, I can help you go to ${page.label}.`,
          source: null,
          actions: [{ type: 'navigate', pageId: page.id }],
          buttons: [{ label: page.label, pageId: page.id }],
          headlines: [],
          suggestions: [],
        }
      }
    }
    for (const section of page.sections) {
      if (target === section.label.toLowerCase()) {
        return {
          mode: 'local',
          text: `I can take you to the ${section.label} section on the ${page.label} page.`,
          source: null,
          actions: [{ type: 'scroll', pageId: page.id, sectionId: section.id }],
          buttons: [{ label: section.label, pageId: page.id }],
          headlines: [],
          suggestions: [],
        }
      }
    }
  }
  return null
}

function isSignupRequest(lower) {
  return SIGNUP_PATTERNS.some((p) => lower.includes(p))
}

function isNewsRequest(lower) {
  return NEWS_PATTERNS.some((p) => lower.includes(p))
}

function isMenuRequest(lower) {
  // Only short messages: "help" inside a real question ("help me understand the
  // constitution") must reach the LLM instead of dumping the page menu.
  if (lower.split(/\s+/).filter(Boolean).length > 5) return false
  return ['what pages', 'where can i go', 'menu', 'site map', 'sitemap', 'what can i do', 'options', 'help'].some((p) => hasPhrase(lower, p))
}

function greetingReply(signedIn) {
  const already = signedIn ? 'Welcome back!' : 'Hello!'
  const text = `${already} I'm the Guild Assistant for Animation Guild Uganda. I can tell you about the Guild, help you sign up, show you the latest news, introduce the Executive Committee, or take you to any page on the site.`
  return {
    mode: 'local',
    text,
    source: null,
    actions: [],
    buttons: [
      { label: 'How do I sign up?', pageId: 'signup' },
      { label: 'What is the Guild?', pageId: 'home' },
      { label: 'Latest news', pageId: 'news' },
      { label: 'Meet the committee', pageId: 'committee' },
    ],
    headlines: [],
    suggestions: [],
  }
}

function thanksReply() {
  return {
    mode: 'local',
    text: "You're welcome! Is there anything else I can help you with about the Guild?",
    source: null,
    actions: [],
    buttons: [],
    headlines: [],
    suggestions: ['How do I sign up?', 'What is the Guild?', 'Latest news'],
  }
}

function signupHelpReply(signedIn) {
  if (signedIn) {
    return {
      mode: 'local',
      text: 'You are already signed in. You don\'t need to sign up again. Would you like to see the latest news or contact the Guild?',
      source: null,
      actions: [],
      buttons: [
        { label: 'Latest news', pageId: 'news' },
        { label: 'Contact', pageId: 'home' },
      ],
      headlines: [],
      suggestions: [],
    }
  }

  const steps = SIGNUP_STEPS.map((s, i) => `${i + 1}. ${s}`).join('\n')
  return {
    mode: 'local',
    text: `Here's how to sign up:\n${steps}\n\nMembership is free for the first six months. Ready to join?`,
    source: null,
    actions: [],
    buttons: [{ label: 'Sign Up', pageId: 'signup' }],
    headlines: [],
    suggestions: [],
  }
}

async function newsReply(context) {
  try {
    const headlines = await resolveHeadlines({ exclude: [], category: undefined, n: 3 })
    const shownIds = (context && context.shownHeadlineIds) || []
    const fresh = headlines.filter((h) => !shownIds.includes(h.id)).slice(0, 3)

    if (fresh.length === 0) {
      return {
        mode: 'local',
        text: "I don't have any new headlines to show right now. Check back later!",
        source: null,
        actions: [],
        buttons: [{ label: 'News & Events', pageId: 'news' }],
        headlines: [],
        suggestions: [],
      }
    }

    const text = fresh.map((h) => `• ${h.title} (${formatDate(h.date)})`).join('\n')
    return {
      mode: 'local',
      text: `Here are the latest headlines:\n${text}\n\nReading a full story needs a free account.`,
      source: null,
      actions: [],
      buttons: fresh.map((h) => ({ label: h.title, pageId: 'news' })),
      headlines: fresh.map((h) => ({ id: h.id, title: h.title, date: h.date, category: h.category })),
      suggestions: [],
    }
  } catch {
    return {
      mode: 'local',
      text: "I couldn't load the headlines right now. Please try again later.",
      source: null,
      actions: [],
      buttons: [{ label: 'News & Events', pageId: 'news' }],
      headlines: [],
      suggestions: [],
    }
  }
}

function formatDate(date) {
  if (!date) return ''
  const parsed = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function menuReply(signedIn) {
  const pagesToShow = signedIn
    ? PAGES.filter((p) => !p.guestOnly)
    : PAGES

  return {
    mode: 'local',
    text: 'Here are all the pages you can visit on the Guild site:',
    source: null,
    actions: [],
    buttons: pagesToShow.map((p) => ({ label: p.label, pageId: p.id })),
    headlines: [],
    suggestions: [],
  }
}