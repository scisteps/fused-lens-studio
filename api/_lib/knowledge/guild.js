// server/lib/assistant/knowledge/guild.js
export const LAST_REVIEWED = '2026-11-29'
export const GUILD_CHUNKS = [
  {
    id: 'guild-about', kind: 'site', title: 'About the Guild',
    keywords: ['about', 'guild', 'mission'],
    text: 'The Animation Guild Uganda (AGU) is a professional association for animators, artists, studios, educators, and students. We promote professional development, representation, and sustainable growth of Uganda\'s animation industry through mentorship, training, and industry partnerships.',
    label: 'Home page, About', show: { pageId: 'home', sectionId: 'about' }
  },
  {
    id: 'guild-benefits', kind: 'site', title: 'Benefits of Joining',
    keywords: ['benefits', 'why join', 'perks', 'free'],
    text: 'Membership is free for the first six months. Members get a Guild Membership Card, access to exclusive events, professional development, mentorship, networking, exhibitions, screenings, competitions, funding information, and voting rights.',
    label: 'Home page, Membership', show: { pageId: 'home', sectionId: 'membership' }
  },
  {
    id: 'guild-categories', kind: 'site', title: 'Membership Categories',
    keywords: ['categories', 'professional', 'student', 'studio', 'international'],
    text: 'Categories: Professional (practitioners), Student (full-time students), Studio/Corporate (organisations), Honorary/Patron (by invitation), International/Associate (outside Uganda). Choose your category when signing up.',
    label: 'Home page, Membership', show: { pageId: 'home', sectionId: 'membership' }
  },
  {
    id: 'guild-contact', kind: 'site', title: 'Contact the Guild',
    keywords: ['contact', 'email', 'phone', 'address', 'kampala'],
    text: 'Reach the Animation Guild Uganda by email at animationguilduganda@gmail.com or phone at +256 702624936. Based at Katoto Studios, Kampala, Uganda. Use the contact form on the Home page Contact section.',
    label: 'Home page, Contact', show: { pageId: 'home', sectionId: 'contact' }
  },
  {
    id: 'guild-social', kind: 'site', title: 'Social Media',
    keywords: ['social', 'instagram', 'facebook', 'linkedin', 'follow', 'whatsapp', 'youtube'],
    text: 'Follow the Animation Guild Uganda on Instagram, Facebook, and LinkedIn. Social media icons are in the footer Follow us section and the Contact section.',
    label: 'Social media links', show: { pageId: 'footer', elementId: 'follow-us' }
  },
  {
    id: 'guild-events', kind: 'site', title: 'Events and News',
    keywords: ['events', 'news', 'workshops', 'screenings', 'festivals'],
    text: 'The Guild runs events, workshops, screenings, and festivals for Uganda\'s animation community. News is published at /news-events. Members read full articles; guests see headlines.',
    label: 'News & Events page', show: { pageId: 'news', sectionId: null }
  },
  {
    id: 'guild-pages', kind: 'site', title: 'Site Pages',
    keywords: ['pages', 'navigation', 'menu', 'home', 'signup', 'login', 'news', 'members', 'portfolio'],
    text: 'Public pages: Home, Sign Up, Log In, News & Events, Executive Committee (Members), Member Portfolios. Home scrolls to About, Services, Membership, RoadMap, Contact sections.',
    label: 'Site navigation', show: null
  },
]
export function findChunk(id) {
  return GUILD_CHUNKS.find((c) => c.id === id) || null
}
export function allSiteChunks() {
  return GUILD_CHUNKS
}