// server/lib/assistant/assistantSiteMap.js
// Pure data site map for the Guild Assistant. Used by both the server (router,
// retrieval) and the frontend (action executor, browse buttons).
// No React, no imports — just plain JS data.

export const PAGES = [
  {
    id: 'home',
    path: '/',
    label: 'Home',
    aliases: ['home', 'main page', 'homepage'],
    sections: [
      { id: 'hero', label: 'Home / Hero', selector: '[data-assistant=home]' },
      { id: 'about', label: 'About the Guild', selector: '[data-assistant=about]' },
      { id: 'services', label: 'Services', selector: '[data-assistant=services]' },
      { id: 'membership', label: 'Membership', selector: '[data-assistant=membership]' },
      { id: 'roadmap', label: 'RoadMap', selector: '[data-assistant=roadmap]' },
      { id: 'contact', label: 'Contact', selector: '[data-assistant=contact]' },
    ],
    elements: [
      { id: 'social-media', label: 'Social media icons', selector: '[data-assistant=social-media]' },
    ],
  },
  {
    id: 'signup',
    path: '/signup',
    label: 'Sign Up',
    guestOnly: true,
    aliases: ['sign up', 'register', 'join', 'create account'],
    sections: [],
    elements: [],
  },
  {
    id: 'login',
    path: '/login',
    label: 'Log in',
    guestOnly: true,
    aliases: ['log in', 'login', 'sign in', 'sign-in'],
    sections: [],
    elements: [],
  },
  {
    id: 'news',
    path: '/news-events',
    label: 'News & Events',
    aliases: ['news', 'events', 'headlines', 'latest news'],
    sections: [],
    elements: [],
  },
  {
    id: 'committee',
    path: '/members',
    label: 'Executive Committee',
    aliases: ['committee', 'executive', 'leadership', 'exco', 'members'],
    sections: [],
    elements: [],
  },
  {
    id: 'directory',
    path: '/portfolio',
    label: 'Member Portfolios',
    aliases: ['portfolio', 'members', 'directory'],
    sections: [],
    elements: [],
  },
  {
    id: 'footer',
    path: '/',
    label: 'Footer',
    aliases: ['footer', 'bottom of page'],
    sections: [],
    elements: [
      { id: 'find-us', label: 'Find us (address & email)', selector: '[data-assistant=find-us]' },
      { id: 'follow-us', label: 'Follow us (social media)', selector: '[data-assistant=follow-us]' },
      { id: 'footer-links', label: 'Footer navigation links', selector: '[data-assistant=footer-links]' },
    ],
  },
]

export const pageById = (id) => PAGES.find((p) => p.id === id)
export const sectionOf = (page, id) => page?.sections?.find((s) => s.id === id)
export const elementOf = (page, id) => page?.elements?.find((e) => e.id === id)
export const pageForPath = (pathname) => PAGES.find((p) => p.path === pathname) || null
export const allPageIds = () => PAGES.map((p) => p.id)