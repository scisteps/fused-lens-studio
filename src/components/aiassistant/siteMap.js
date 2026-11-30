// siteMap.js: the ONLY places the assistant can send a visitor.
// Mirror of SITE_MAP in api/_lib/aiCompanionConfig.js (keep the ids identical).
// The server only sends an id; the path and hash used here come from THIS file,
// so a model (or a tampered response) can never send someone to an arbitrary URL.
//
// >>> EDIT path/hash to match your real routes and section ids. <<<
// A section on the home page = { path: '/', hash: 'news' }  (needs id="news" on the element).
// A real route = { path: '/news', hash: '' }.

export const SITE_MAP = {
  home:       { label: 'Home',                 path: '/', hash: '' },
  about:      { label: 'About the Guild',      path: '/', hash: 'about' },
  membership: { label: 'Membership',           path: '/', hash: 'membership' },
  news:       { label: 'News & announcements', path: '/', hash: 'news' },
  events:     { label: 'Events',               path: '/', hash: 'events' },
  executive:  { label: 'Executive Committee',  path: '/', hash: 'executive' },
  contact:    { label: 'Contact the Guild',    path: '/', hash: 'contact' },
};

// Same page: smooth-scroll to the section. Different page: normal navigation.
// If you use react-router, replace the window.location.assign branch with navigate(path + '#' + hash).
export function goToSite(id) {
  const t = SITE_MAP[id];
  if (!t) return false;
  const samePage = window.location.pathname.replace(/\/$/, '') === t.path.replace(/\/$/, '');

  if (samePage) {
    if (!t.hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.history.replaceState(null, '', t.path);
      return true;
    }
    const el = document.getElementById(t.hash);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `${t.path}#${t.hash}`);
      return true;
    }
  }
  window.location.assign(t.hash ? `${t.path}#${t.hash}` : t.path);
  return true;
}
