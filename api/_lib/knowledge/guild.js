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
  {
    id: 'guild-alex-musisi', kind: 'site', title: 'Alex Musisi — Executive Secretary',
    keywords: ['alex musisi', 'executive secretary', 'director', 'animation director', 'katoon mentor', 'media', 'founder', 'award', 'lecturer', 'trainer', 'entrepreneur'],
    text: 'Alex Musisi is a Ugandan award-winning animation director and digital content consultant. He is also a lecturer, trainer, and entrepreneur. He founded Katoon Mentor Media Ltd and has won multiple awards. Alex Musisi is the Executive Secretary of the Animation Guild Uganda.',
    label: 'Executive Committee', show: { pageId: 'committee', sectionId: null }
  },
  {
    id: 'guild-juliet-nsiima', kind: 'site', title: 'Dr. Juliet Kategaya Nsiima — Treasurer',
    keywords: ['juliet', 'nsiima', 'kategaya', 'treasurer', 'makerere', 'lecturer', 'graphic designer', 'animation designer', 'bauhouse', 'consultant', 'new vision', 'monitor', 'kyambogo', 'isbat', 'doctorate', 'phd'],
    text: 'Dr. Juliet Kategaya Nsiima is a Graphic and Animation Designer. She is a lecturer in animation at Makerere University and a consultant for Bauhouse Designers (U) Ltd, an animation design training consultancy based in Kampala, Uganda. Bauhouse Designers (U) Ltd is involved in capacity building of students from secondary to university levels in the fields of creative illustration, graphic design, and animation design. Juliet holds a Bachelor of Arts degree in Industrial and Fine Art (majoring in Painting and Graphic Design), a Master\'s and Doctoral degree in Art Design Theory (majoring in Interior Design and Animation respectively). She has worked as a graphic designer in Uganda\'s top two newspapers, The New Vision and Monitor and was the editorial and PR consultant for the Uganda Consulate in Guangzhou, P.R. China from 2000 to 2019. She has taught as a lecturer at Kyambogo University (2021) and ISBAT University (2022-24) in the fields of graphic design, animation, special effects and research. Dr. Juliet is the Treasurer of the Animation Guild Uganda.',
    label: 'Executive Committee', show: { pageId: 'committee', sectionId: null }
  },
  {
    id: 'guild-raymond-malinga', kind: 'site', title: 'Raymond Malinga — President',
    keywords: ['raymond malinga', 'president', 'film director', 'animator', 'creatures animation', 'studio', 'ceo', 'kampala'],
    text: 'Raymond Malinga is a Ugandan film director, animator, and the co-founder and CEO of Creatures Animation Studio in Kampala. He is the President of the Animation Guild Uganda.',
    label: 'Executive Committee', show: { pageId: 'committee', sectionId: null }
  },
  {
    id: 'guild-mission', kind: 'site', title: 'Guild Mission and Belief',
    keywords: ['mission', 'belief', 'story', 'resonate', 'cultural', 'educational', 'social', 'economic', 'development', 'constitution'],
    text: 'At Animation Guild Uganda, we believe every animator should tell a story that resonates deeply with those who view it. We, the members of the Animation Guild of Uganda, recognising the importance of animation and the wider digital creative arts sector to Uganda\'s cultural, educational, social and economic development, hereby establish this Constitution to provide a framework for professional development, representation, collaboration, ethical practice and sustainable growth of the animation industry in Uganda.',
    label: 'About page', show: { pageId: 'home', sectionId: 'about' }
  },
  {
    id: 'guild-stats', kind: 'site', title: 'Guild Statistics',
    keywords: ['stats', 'statistics', 'animators', 'partners', 'awards', '200+', '500+', '15', 'numbers', 'growth'],
    text: 'The Animation Guild Uganda has 200+ animators involved, 500+ partners, and has won 15 awards.',
    label: 'About page', show: { pageId: 'home', sectionId: 'about' }
  },
  {
    id: 'guild-services', kind: 'site', title: 'Services Offered',
    keywords: ['services', 'offer', 'professional development', 'mentorship', 'training', 'seminars', 'peer-to-peer', 'engagement', 'highlight films', 'showcase platforms', 'festivals', 'screenings', 'competitions', 'collective representation', 'advocacy', 'bargaining', 'legal support'],
    text: 'What We Offer: Promoting professional development — peer-to-peer sharing, engagement sessions, seminars, highlight films. Supporting animation education — aligning private training methodologies, reviewing the basics. Providing showcase platforms — festivals, screenings, competitions. Establishing collective representation — corporate events, advocacy, lawful collective bargaining, legal support for members.',
    label: 'Services page', show: { pageId: 'home', sectionId: 'services' }
  },
  {
    id: 'guild-membership', kind: 'site', title: 'Membership Details',
    keywords: ['membership', 'sign up', 'free', 'six months', 'premium', 'fee', 'category', 'members card', 'voting rights'],
    text: 'Guild Membership: Sign up and get a free membership for 6 months. Upgrade to premium any time by paying your category\'s fee. What Members Get: Participate in networking, exhibitions, screenings, competitions and festivals.',
    label: 'Membership page', show: { pageId: 'home', sectionId: 'membership' }
  },
  {
    id: 'guild-roadmap', kind: 'site', title: 'RoadMap and Milestones',
    keywords: ['roadmap', 'milestone', 'journey', 'constitution', 'interim leadership', 'kenya', 'brand review', 'logo', 'mushe alex', 'uganda film festival', 'grand launch', 'katoto studios'],
    text: 'Our Journey — RoadMap: Milestone 1: Unveiling the draft constitution and conducting interim leadership nominations. Milestone 2: Collaborated with leading brands in Kenya. Milestone 3: Brand review and logo design competition spearheaded by Mushe Alex. Milestone 4: Official representation at the Uganda Film Festival (UFF), featuring guild participation on stage to present industry awards and cement national visibility. Milestone 5: The official Grand Launch event, envisioned as a major public gathering involving sponsors, international guests, academic institutions, and the wider East African creative community.',
    label: 'RoadMap page', show: { pageId: 'home', sectionId: 'roadmap' }
  },
  {
    id: 'guild-contact-full', kind: 'site', title: 'Full Contact Details',
    keywords: ['email', 'phone', 'address', 'katoto studios', 'kampala', 'contact us'],
    text: 'Contact Us: Email — animationguilduganda@gmail.com. Phone — +256 702624936. Address — Katoto Studios, Kampala. Use the contact form on the Home page Contact section.',
    label: 'Contact page', show: { pageId: 'home', sectionId: 'contact' }
  },
  {
    id: 'guild-news-recent', kind: 'site', title: 'Recent News and Events',
    keywords: ['news', 'ikon awards', 'african animation', 'afriff', 'globe awards', 'ncdc', 'u24', 'uganda film festival', 'grand launch', 'october 2026', 'september 2026', 'november 2026'],
    text: 'Recent News and Events: iKON Awards nominations (October 24, 2026) — The iKON Awards: Film & Television is Uganda\'s premier annual awards program recognizing excellence in film, television, and mainstream media across Uganda and the wider African continent. The Art of African Animation by Alex Musisi (October 15, 2026) — A practical textbook and industry guide written for African animators, storytellers, and digital creators. Ugandan Winners at the AFRIFF Globe Awards (November 7, 2026) — Ugandans nominated at the AFRIFF Globe Awards, the official prize-giving ceremony that closes the annual Africa International Film Festival (AFRIFF), held in Lagos, Nigeria. The NCDC U24 Stakeholder\'s meeting (October 20, 2026) — About launching U24 as the National Youth development & Education TV channel with stakeholders present. Uganda Film Festival 2026 (September 5, 2026) — Guild representation on stage to present industry awards and cement national visibility. Grand Launch (September 15, 2026) — This meeting was held at the Animation Guild Uganda headquarters at Katoto Studios.',
    label: 'News & Events page', show: { pageId: 'news', sectionId: null }
  },
]
export function findChunk(id) {
  return GUILD_CHUNKS.find((c) => c.id === id) || null
}
export function allSiteChunks() {
  return GUILD_CHUNKS
}