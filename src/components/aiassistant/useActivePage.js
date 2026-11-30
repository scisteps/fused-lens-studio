// useActivePage.js: replaces StepQuiz's Pageinfo/CompanionContext (which used react-router + auth).
// The Guild site is mostly one scrolling page, so "which page am I on" = "which section is most visible".
// Add data-assistant="<id>" to each section (About already has data-assistant="about"), using the
// same ids as siteMap.js: about, membership, news, events, executive, contact.
import { useEffect, useState } from 'react';

export function useActivePage() {
  const [id, setId] = useState('home');

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return undefined;

    const ratios = new Map();
    const seen = new WeakSet();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => ratios.set(e.target.getAttribute('data-assistant'), e.isIntersecting ? e.intersectionRatio : 0));
        let best = 'home';
        let max = 0;
        ratios.forEach((r, k) => { if (r > max) { max = r; best = k; } });
        setId(best);
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] }
    );

    const observeAll = () => {
      document.querySelectorAll('[data-assistant]').forEach((el) => {
        if (!seen.has(el)) { seen.add(el); io.observe(el); }
      });
    };
    observeAll();
    const t = setTimeout(observeAll, 1500); // sections that mount a moment later
    return () => { clearTimeout(t); io.disconnect(); };
  }, []);

  return id;
}
