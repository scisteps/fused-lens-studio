// src/components/assistant/runAction.js
// Navigate and scroll executor for assistant actions.
// Polls for the target element since CMS content loads asynchronously.

import { pageById, sectionOf } from '../../data/assistantSiteMap.js'

export function scrollToSelector(selector, { tries = 25, every = 200 } = {}) {
  let n = 0
  const t = setInterval(() => {
    const el = document.querySelector(selector)
    if (el) {
      clearInterval(t)
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      el.focus?.({ preventScroll: true })
    } else if (++n >= tries) {
      clearInterval(t) // 5 seconds, then give up quietly
    }
  }, every)
}

export function runAction(a, { navigate, pathname }) {
  const page = pageById(a.pageId)
  if (!page) return

  if (a.type === 'navigate') {
    if (pathname !== page.path) navigate(page.path)
    return
  }

  if (a.type === 'scroll') {
    const sec = sectionOf(page, a.sectionId)
    if (!sec) return
    if (pathname !== page.path) navigate(page.path)
    scrollToSelector(sec.selector)
  }
}