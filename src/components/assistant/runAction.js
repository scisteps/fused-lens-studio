// src/components/assistant/runAction.js
// Navigate and scroll executor for assistant actions.
// Polls for the target element since CMS content loads asynchronously.
// After scrolling, adds a highlight class so the target stands out.

import { pageById, sectionOf, elementOf } from '../../data/assistantSiteMap.js'

export function scrollToSelector(selector, { tries = 25, every = 200, highlight = true } = {}) {
  let n = 0
  const t = setInterval(() => {
    const el = document.querySelector(selector)
    if (el) {
      clearInterval(t)
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      el.focus?.({ preventScroll: true })
      if (highlight) {
        el.classList.add('assistant-highlight')
        setTimeout(() => el.classList.remove('assistant-highlight'), 3000)
      }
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

  if (a.type === 'highlight') {
    // Format: "page-id > element-id" e.g. "footer > follow-us"
    const parts = String(a.elementId || '').split(/\s*>\s*/)
    const targetPageId = parts[0]
    const targetElementId = parts[1]
    const targetPage = targetPageId ? pageById(targetPageId) : page
    if (!targetPage || !targetElementId) return
    const el = elementOf(targetPage, targetElementId)
    if (!el) return
    if (pathname !== targetPage.path) navigate(targetPage.path)
    scrollToSelector(el.selector, { highlight: true })
  }
}