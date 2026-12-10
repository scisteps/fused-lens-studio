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
    id: 'guild-alex-musisi',
    kind: 'site',
    title: 'Alex Musisi — Executive Secretary',
    keywords: [
      'alex musisi', 'executive secretary', 'director',
      'animation director', 'katoon mentor', 'media',
      'founder', 'award', 'lecturer', 'trainer',
      'entrepreneur', 'art of african animation',
      'ikon awards', 'author', 'writer'
    ],
    text: 'Alex Musisi is a Ugandan award-winning animation director and digital content consultant. He is also a lecturer, trainer, and entrepreneur. He founded Katoon Mentor Media Ltd and has won multiple awards. Alex Musisi is the author of The Art of African Animation, a practical textbook and industry guide for African animators, storytellers, and digital content creators.\n\nIKON Awards: The iKON Awards is Uganda\'s premier annual awards program recognizing excellence in film, television, and mainstream media across Uganda and the wider African continent.',
    label: 'Executive Committee',
    show: { pageId: 'committee', sectionId: null }
  },

  {
    id: 'guild-art-of-african-animation',
    kind: 'site',
    title: 'The Art of African Animation — Alex Musisi',
    keywords: [
      'art of african animation',
      'african animation',
      'alex musisi',
      'animation textbook',
      'animation book',
      'african animators',
      'storytelling',
      'character design',
      'visual effects',
      'sound',
      'production pipelines',
      'ai animation',
      'digital content creators',
      'animation education',
      'animation industry guide'
    ],
    text: 'The Art of African Animation: This is a practical textbook and industry guide written for African animators, storytellers, and digital content creators. Written by Alex Musisi, the book draws from real industry experience and explores the complete animation journey, from concept development and storytelling to character design, visual effects, sound, production pipelines, and emerging AI-powered tools. It is more than just a textbook — it is a practical guide and an inspiration source for the next generation of African animators, storytellers, and digital content creators.\n\nThe book was featured in the Animation Guild Uganda showcase on October 15, 2026, as part of the AO AAC showcase (2 of 6).',
    label: 'Books and Publications',
    // FIX: was { pageId: 'news', sectionId: null } — that made a second chunk
    // claim the `news` nav target and blanked the homepage. This is supplementary
    // info, not a nav destination.
    show: null
  },

  {
    id: 'guild-juliet-nsiima',
    kind: 'site',
    title: 'Dr. Juliet Kategaya Nsiima — Treasurer',
    keywords: [
      'juliet', 'nsiima', 'kategaya', 'treasurer',
      'makerere', 'lecturer', 'graphic designer',
      'animation designer', 'bauhouse', 'consultant',
      'new vision', 'monitor', 'kyambogo', 'isbat',
      'doctorate', 'phd', 'painting', 'interior design',
      'special effects', 'uganda consulate', 'guangzhou'
    ],
    text: 'Dr. Juliet Kategaya Nsiima is a Graphic and Animation Designer. She is a lecturer in animation at Makerere University and a consultant for Bauhouse Designers (U) Ltd, an animation design training consultancy based in Kampala, Uganda. Bauhouse Designers (U) Ltd is involved in capacity building of students from secondary to university levels in the fields of creative illustration, graphic design, and animation design.\n\nAcademic Background: Juliet holds a Bachelor of Arts degree in Industrial and Fine Art, majoring in Painting and Graphic Design. She also holds a Master\'s and a Doctoral degree in Art Design Theory, majoring in Interior Design and Animation respectively.\n\nProfessional Experience: She has worked as a graphic designer at Uganda\'s two leading newspapers, The New Vision and Daily Monitor. From 2000 to 2019, she served as the editorial and PR consultant for the Uganda Consulate in Guangzhou, People\'s Republic of China.\n\nTeaching Experience: She has lectured at Kyambogo University (2021) and ISBAT University (2022–2024), teaching graphic design, animation, special effects, and research.\n\nDr. Juliet Kategaya Nsiima is the Treasurer of the Animation Guild Uganda.',
    label: 'Executive Committee',
    show: { pageId: 'committee', sectionId: null }
  },

  {
    id: 'guild-nsibicat',
    kind: 'site',
    title: 'Nsibicat',
    keywords: [
      'nsibicat',
      'nsibirwa',
      'cathy',
      'cathy nsibirwa',
      'guardians of nature',
      'illustrator',
      'ugandan illustrator',
      'handmade dolls',
      'character dolls',
      'animation',
      'creative artist'
    ],
    text: 'Nsibicat, also known as Cathy Nsibirwa, is a Ugandan illustrator and creative artist. She is the creator of Guardians of Nature, an illustrated comic. She also creates handmade dolls inspired by animated characters.',
    // FIX: was 'Guild Creative Community' — the only chunk with that label,
    // which breaks renderers that group/switch on `label`. Match the committee.
    label: 'Executive Committee',
    show: { pageId: 'committee', sectionId: null }
  },

  {
    id: 'guild-raymond-malinga',
    kind: 'site',
    title: 'Raymond Malinga — President',
    keywords: ['raymond malinga', 'president', 'film director', 'animator', 'creatures animation', 'studio', 'ceo', 'kampala'],
    text: 'Raymond Malinga is a Ugandan film director, animator, and the co-founder and CEO of Creatures Animation Studio in Kampala. He is the President of the Animation Guild Uganda.',
    label: 'Executive Committee',
    show: { pageId: 'committee', sectionId: null }
  },

  {
    id: 'guild-sam-nungi',
    kind: 'site',
    title: 'Sam Nungi — Vice Secretary',
    keywords: [
      'sam nungi', 'nungi', 'nkurunungi', 'vice secretary',
      'animator', 'software developer', 'developer',
      'rejuv', 'lead animator', 'tech', 'programmer',
      'animation guild', 'executive'
    ],
    text: 'Sam Nungi is a Ugandan animator and software developer. He is the Vice Secretary of the Animation Guild Uganda and works as the Lead Animator at Rejuv.',
    label: 'Executive Committee',
    show: { pageId: 'committee', sectionId: null }
  },

  {
    id: 'guild-kizito-mbuga',
    kind: 'site',
    title: 'Kizito Mbuga — Vice Treasurer',
    keywords: [
      'kizito mbuga', 'kizito', 'mbuga', 'vice treasurer',
      'treasurer', 'finance', 'executive', 'animation guild'
    ],
    text: 'Kizito Mbuga is the Vice Treasurer of the Animation Guild Uganda.',
    label: 'Executive Committee',
    show: { pageId: 'committee', sectionId: null }
  },

  // ⚠️ Confirm her Guild role before adding this chunk.
  // Replace 'MEMBER_ROLE_HERE' with her actual role.
  // If she has no formal role, remove the Guild role sentence.
  {
    id: 'guild-dominic-dipio',
    kind: 'site',
    title: 'Prof. Dominic Dipio',
    keywords: [
      'dominic dipio', 'prof dipio', 'dr dipio', 'dipio',
      'filmmaker', 'author', 'professor', 'literature', 'film',
      'makerere', 'makerere university', 'ugandan filmmaker'
    ],
    text: 'Prof. Dominic Dipio is a Ugandan filmmaker, author, and Professor of Literature and Film at Makerere University. She is a MEMBER_ROLE_HERE of the Animation Guild Uganda.',
    label: 'Executive Committee',
    show: { pageId: 'committee', sectionId: null }
  },

  {
    id: 'guild-richard-musinguzi',
    kind: 'site',
    title: 'Richard Musinguzi — Founder, Katoto Studios',
    keywords: [
      'richard musinguzi', 'musinguzi', 'richard',
      'katoto', 'katoto studios', 'creator of katoto',
      'animator', 'architect', 'painter', 'musician',
      'studio founder', 'kampala'
    ],
    text: 'Richard Musinguzi is a Ugandan animator, architect, painter, and musician. He is best known as the creator of Katoto and the founder of Katoto Studios (Katoto).',
    label: 'About',
    show: { pageId: 'committee', sectionId: null }
  },

  {
    id: 'guild-jay-joseph-vijay',
    kind: 'site',
    title: 'Jay Joseph Vijay — Vice President',
    keywords: [
      'jay joseph vijay', 'jay vijay', 'vijay', 'jay',
      'vice president', 'vp', 'deputy president',
      'executive', 'animation guild', 'leadership'
    ],
    text: 'Jay Joseph Vijay is the Vice President of the Animation Guild Uganda.',
    label: 'Executive Committee',
    show: { pageId: 'committee', sectionId: null }
  },

  {
    id: 'guild-mission', kind: 'site', title: 'Guild Mission and Belief',
    keywords: ['mission', 'belief', 'story', 'resonate', 'cultural', 'educational', 'social', 'economic', 'development', 'constitution'],
    text: 'At Animation Guild Uganda, we believe every animator should tell a story that resonates deeply with those who view it. We, the members of the Animation Guild of Uganda, recognising the importance of animation and the wider digital creative arts sector to Uganda\'s cultural, educational, social and economic development, hereby establish this Constitution to provide a framework for professional development, representation, collaboration, ethical practice and sustainable growth of the animation industry in Uganda.',
    label: 'About page',
    show: { pageId: 'home', sectionId: 'about' }
  },

  {
    id: 'guild-stats', kind: 'site', title: 'Guild Statistics',
    keywords: ['stats', 'statistics', 'animators', 'partners', 'awards', '200+', '500+', '15', 'numbers', 'growth'],
    text: 'The Animation Guild Uganda has 200+ animators involved, 500+ partners, and has won 15 awards.',
    label: 'About page',
    show: { pageId: 'home', sectionId: 'about' }
  },

  {
    id: 'guild-services', kind: 'site', title: 'Services Offered',
    keywords: ['services', 'offer', 'professional development', 'mentorship', 'training', 'seminars', 'peer-to-peer', 'engagement', 'highlight films', 'showcase platforms', 'festivals', 'screenings', 'competitions', 'collective representation', 'advocacy', 'bargaining', 'legal support'],
    text: 'What We Offer: Promoting professional development — peer-to-peer sharing, engagement sessions, seminars, highlight films. Supporting animation education — aligning private training methodologies, reviewing the basics. Providing showcase platforms — festivals, screenings, competitions. Establishing collective representation — corporate events, advocacy, lawful collective bargaining, legal support for members.',
    label: 'Services page',
    show: { pageId: 'home', sectionId: 'services' }
  },

  {
    id: 'guild-membership', kind: 'site', title: 'Membership Details',
    keywords: ['membership', 'sign up', 'free', 'six months', 'premium', 'fee', 'category', 'members card', 'voting rights'],
    text: 'Guild Membership: Sign up and get a free membership for 6 months. Upgrade to premium any time by paying your category\'s fee. What Members Get: Participate in networking, exhibitions, screenings, competitions and festivals.',
    label: 'Membership page',
    show: { pageId: 'home', sectionId: 'membership' }
  },

  {
    id: 'guild-roadmap', kind: 'site', title: 'RoadMap and Milestones',
    keywords: ['roadmap', 'milestone', 'journey', 'constitution', 'interim leadership', 'kenya', 'brand review', 'logo', 'mushe alex', 'uganda film festival', 'grand launch', 'katoto studios'],
    text: 'Our Journey — RoadMap: Milestone 1: Unveiling the draft constitution and conducting interim leadership nominations. Milestone 2: Collaborated with leading brands in Kenya. Milestone 3: Brand review and logo design competition spearheaded by Mushe Alex. Milestone 4: Official representation at the Uganda Film Festival (UFF), featuring guild participation on stage to present industry awards and cement national visibility. Milestone 5: The official Grand Launch event, envisioned as a major public gathering involving sponsors, international guests, academic institutions, and the wider East African creative community.',
    label: 'RoadMap page',
    show: { pageId: 'home', sectionId: 'roadmap' }
  },

  {
    id: 'guild-contact-full', kind: 'site', title: 'Full Contact Details',
    keywords: ['email', 'phone', 'address', 'katoto studios', 'kampala', 'contact us'],
    text: 'Contact Us: Email — animationguilduganda@gmail.com. Phone — +256 702624936. Address — Katoto Studios, Kampala. Use the contact form on the Home page Contact section.',
    label: 'Contact page',
    show: { pageId: 'home', sectionId: 'contact' }
  },

  {
    id: 'guild-news-recent', kind: 'site', title: 'Recent News and Events',
    keywords: ['news', 'ikon awards', 'african animation', 'afriff', 'globe awards', 'ncdc', 'u24', 'uganda film festival', 'grand launch', 'october 2026', 'september 2026', 'november 2026'],
    text: 'Recent News and Events: iKON Awards nominations (October 24, 2026) — The iKON Awards: Film & Television is Uganda\'s premier annual awards program recognizing excellence in film, television, and mainstream media across Uganda and the wider African continent. The Art of African Animation by Alex Musisi (October 15, 2026) — A practical textbook and industry guide written for African animators, storytellers, and digital creators. Ugandan Winners at the AFRIFF Globe Awards (November 7, 2026) — Ugandans nominated at the AFRIFF Globe Awards, the official prize-giving ceremony that closes the annual Africa International Film Festival (AFRIFF), held in Lagos, Nigeria. The NCDC U24 Stakeholder\'s meeting (October 20, 2026) — About launching U24 as the National Youth development & Education TV channel with stakeholders present. Uganda Film Festival 2026 (September 5, 2026) — Guild representation on stage to present industry awards and cement national visibility. Grand Launch (September 15, 2026) — This meeting was held at the Animation Guild Uganda headquarters at Katoto Studios.',
    label: 'News & Events page',
    show: { pageId: 'news', sectionId: null }
  },

  // CONSTITUTION KNOWLEDGE

  {
    id: 'const-preamble-art1',
    kind: 'constitution',
    title: 'Constitution — Preamble and Article 1',
    keywords: ['preamble', 'constitution', 'name', 'registered office', '51A kimera road', 'ntinda', 'kampala', 'animation guild of uganda', 'association', 'cooperative societies act'],
    text: 'Constitution of the Animation Guild of Uganda. Preamble: We, the members of the Animation Guild of Uganda, recognising the importance of animation and the wider digital creative arts sector to Uganda\'s cultural, educational, social and economic development, hereby establish this Constitution to provide a framework for professional development, representation, collaboration, ethical practice and sustainable growth of the animation industry in Uganda. Article 1 — Name and Registered Office: 1.1 The name of the organisation shall be "Animation Guild of Uganda", hereinafter referred to as "the Guild". 1.2 The registered office of the Guild shall be situated at: 51A Kimera Road, Ntinda Kampala, Uganda. 1.3 The Guild may establish branches or chapters in Uganda as approved by the Executive Committee and in accordance with applicable law.',
    label: 'Constitution, Preamble and Article 1',
    show: null
  },

  {
    id: 'const-art2-objects',
    kind: 'constitution',
    title: 'Constitution — Article 2 Objects',
    keywords: ['objects', 'article 2', 'animation industry', 'professional development', 'mentorship', 'training', 'workshops', 'screenings', 'competitions', 'festivals', 'collective representation', 'advocacy', 'intellectual property', 'resource centre', 'archives', 'meet the artist', 'bank accounts', 'websites', 'digital platforms'],
    text: 'Article 2 — Objects of the Guild: 1. Build and promote a sound animation industry in Uganda and bring together animators and other professionals who contribute directly or indirectly to animation production for agreed common-interest projects. 2. Promote professional development through peer-to-peer sharing, mentorship, training, workshops, seminars and constructive critique of members\' work. 3. Support and encourage animation education and promote professional training methodologies. 4. Provide opportunities for members to showcase their work through exhibitions, screenings, competitions, festivals, expos and other industry events. 5. Recognise excellence and outstanding achievement in animation and related creative fields. 6. Promote public awareness and appreciation of animation through mass media, digital platforms, cultural festivals and educational programmes. 7. Act as a platform for collective representation, dialogue, advocacy and, where lawful, collective bargaining for the protection of members\' professional interests and rights. 8. Promote formalisation of the animation industry, professional standards, fair work practices, ethical conduct and a more organised and viable creative workforce. 9. Promote awareness and protection of intellectual property rights and encourage appropriate industry standards concerning work ethics and remuneration. 10. Encourage documentation, journalism, research, preservation and critical evaluation of animation history, productions, techniques and contemporary industry trends in Uganda and elsewhere. 11. Establish or support an Animation Resource Centre or other facilities for screenings, classes, exhibitions, workshops, seminars, research, archives and community engagement. 12. Establish and maintain archives of animation artwork, production materials, publications and other relevant records for education, research and cultural preservation. 13. Organise "Meet the Artist" and other professional networking events associated with screenings, expos, seminars and industry activities. 14. Establish funds and work with government agencies, development partners, funding agencies, educational institutions, private companies, NGOs and other organisations to advance the objects of the Guild. 15. Support charitable, social-benefit and welfare activities for members and the wider creative community. 16. Create referral and networking systems through which members may access lawful professional opportunities. 17. Acquire, lease, hold and use equipment, property and other assets necessary for the lawful advancement of the Guild\'s objects. 18. Open and operate bank accounts with reputable financial institutions in Uganda and, where lawful, elsewhere. 19. Create and maintain websites, digital platforms, publications and communication channels in furtherance of the Guild\'s objects. 20. Cooperate with like-minded associations, public bodies, educational institutions, cultural institutions, private-sector organisations and international partners. 21. Undertake any other lawful activity necessary or incidental to achieving the objects of the Guild.',
    label: 'Constitution, Article 2 Objects',
    show: null
  },

  {
    id: 'const-art3-membership',
    kind: 'constitution',
    title: 'Constitution — Article 3 Membership (short)',
    keywords: ['membership', 'article 3', 'categories', 'professional', 'student', 'studio', 'corporate', 'honorary', 'patron', 'international'],
    text: 'Article 3 Membership: Open to persons and organisations in East Africa connected with animation. Categories include Ordinary/Professional, Student, Studio/Corporate, Honorary/Patron, and International/Associate. Fees set by General Meeting on recommendation of Executive Committee.',
    label: 'Constitution, Article 3 Membership',
    show: null
  },

  {
    id: 'const-art4-rights-duties',
    kind: 'constitution',
    title: 'Constitution — Article 4 Rights and Duties',
    keywords: ['rights', 'duties', 'article 4', 'vote', 'election', 'fees', 'resignation', 'suspension', 'expulsion'],
    text: 'Article 4: Members have rights to participate, vote, stand for election, receive information, fair treatment. Duties include paying fees, participating constructively, protecting Guild reputation, complying with Constitution, respecting IP and ethics. Cessation through resignation, non-payment, death, or expulsion by two-thirds vote.',
    label: 'Constitution, Article 4 Rights and Duties',
    show: null
  },

  {
    id: 'const-art5-exec-committee',
    kind: 'constitution',
    title: 'Constitution — Article 5 Executive Committee',
    keywords: ['executive committee', 'article 5', 'office bearers', 'chairperson', 'vice-chairperson', 'secretary', 'treasurer', 'election', 'term', 'quorum'],
    text: 'Article 5: Executive Committee shall comprise Chairperson, Vice-Chairperson, Secretary, Assistant Secretary, Treasurer, Assistant Treasurer, and additional members. All elected must be paid-up voting members. Serve 2-year terms, eligible for re-election. Executive Committee manages Guild affairs, meets quarterly, quorum is simple majority.',
    label: 'Constitution, Article 5 Executive Committee',
    show: null
  },

  {
    id: 'const-art6-office-bearers',
    kind: 'constitution',
    title: 'Constitution — Article 6 Office Bearers Duties',
    keywords: ['office bearers', 'chairperson', 'vice-chairperson', 'secretary', 'treasurer', 'duties', 'correspondence', 'notices', 'agenda', 'minutes', 'membership register', 'financial statements', 'budgets'],
    text: 'Article 6: Chairperson presides and provides leadership. Vice-Chairperson assists. Secretary manages correspondence, notices, agendas, minutes, membership register, records. Assistant Secretary assists Secretary. Treasurer receives/account for funds, maintains books, issues receipts, prepares statements and budgets. Assistant Treasurer assists Treasurer.',
    label: 'Constitution, Article 6 Office Bearers Duties',
    show: null
  },

  {
    id: 'const-art7-9-general-elections',
    kind: 'constitution',
    title: 'Constitution — Articles 7-9 General Meetings and Elections',
    keywords: ['general meeting', 'annual general meeting', 'special general meeting', 'quorum', 'voting', 'election', 'removal', 'audit', 'financial year'],
    text: 'Articles 7-9: Annual General Meeting held yearly, notice required. Special General Meeting called by Executive Committee or one-third of voting members. Quorum 50% voting members. Voting simple majority, Chairperson casting vote on tie. Elections at AGM or special meeting. Removal requires written notice and hearing. Auditor appointed. Financial year 1 Jan to 31 Dec.',
    label: 'Constitution, Articles 7-9 General Meetings and Elections',
    show: null
  },

  {
    id: 'const-art10-12-finances-audit',
    kind: 'constitution',
    title: 'Constitution — Articles 10-12 Finances, Audit, Assets',
    keywords: ['finances', 'audit', 'assets', 'trustees', 'financial year', 'subscriptions', 'donations', 'bank accounts', 'signatories'],
    text: 'Articles 10-12: Guild funds from subscriptions, donations, grants, sponsorships, event income, training income. Funds used only for Guild objects. Bank accounts with approved institutions. Joint signatories (Chairperson, Treasurer, another). Proper books of account maintained. Financial year 1 Jan to 31 Dec. Auditor appointed/reviewer. Members may inspect books on written notice.',
    label: 'Constitution, Articles 10-12 Finances, Audit, Assets',
    show: null
  },

  {
    id: 'const-art13-14-15-16-17-18-19-dissol',
    kind: 'constitution',
    title: 'Constitution — Articles 13-19 Assets, Amendment, Dissolution, Liability',
    keywords: ['amendment', 'dissolution', 'winding up', 'liability', 'indemnity', 'by-laws', 'conflict with law', 'general miscellaneous'],
    text: 'Articles 13-19: Assets held per Ugandan law/trustees. Amendment requires 2/3 voting members. Dissolution requires 2/3 voting members, remaining assets to Ugandan body corporate with similar objects. No personal liability for members except by law or written undertaking. Office bearers accountable for negligence, breach, fraud, wilful misconduct. By-laws, policies, codes of conduct permitted. Where Constitution conflicts with mandatory Ugandan law, law prevails.',
    label: 'Constitution, Articles 13-19 Assets, Amendment, Dissolution, Liability',
    show: null
  }
]

export function findChunk(id) {
  return GUILD_CHUNKS.find((c) => c.id === id) || null
}

export function allSiteChunks() {
  return GUILD_CHUNKS
}