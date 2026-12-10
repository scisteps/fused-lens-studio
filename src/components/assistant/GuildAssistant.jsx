// src/components/assistant/GuildAssistant.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/useAuth'
import { useAssistant } from './AssistantProvider'
import { runAction } from './runAction'
import { pageById, pageForPath, PAGES } from '../../data/assistantSiteMap.js'
import gsap from 'gsap'
import './assistant.css'

const STARTER_BUTTONS = [
  { label: 'How do I sign up?', pageId: 'signup' },
  { label: 'What is the Guild?', pageId: 'home' },
  { label: 'Latest news', pageId: 'news' },
  { label: 'Meet the committee', pageId: 'committee' },
]

const GREETING_TEXT =
  'Hello! I\'m Chat AGU, your assistant for Animation Guild Uganda. ' +
  'I can tell you about the Guild, help you sign up, show you the latest news, ' +
  'or introduce the Executive Committee. What would you like to do?'

const API_BASE = '/api/guild-assistant'

export function GuildAssistant() {
  const { isOpen, setIsOpen, messages, addMessage, clientId } = useAssistant()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const signedIn = !!user

  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [showHeadlineIds, setShowHeadlineIds] = useState([])
  const [typewriterText, setTypewriterText] = useState('')
  const [typewriterComplete, setTypewriterComplete] = useState(false)
  const [browseExpanded, setBrowseExpanded] = useState(false)
  const transcriptRef = useRef(null)
  const hasGreeted = useRef(false)
  const [heroHold, setHeroHold] = useState(true)
  const [typewriterTexts, setTypewriterTexts] = useState({})

  const currentPageId = pageForPath(location.pathname)?.id || 'home'

  useEffect(() => {
    if (location.pathname === '/') {
      const timer = setTimeout(() => setHeroHold(false), 3800)
      return () => clearTimeout(timer)
    }
    setHeroHold(false)
  }, [location.pathname])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setIsOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setIsOpen])

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight
    }
  }, [messages])

  // Auto-greet when the panel first opens with no prior messages.
  // Starts with empty text, then typewriter-animates the greeting,
  // then reveals starter buttons one at a time with GSAP.
  useEffect(() => {
    if (isOpen && messages.length === 0 && !hasGreeted.current) {
      hasGreeted.current = true
      setTypewriterText('')
      setTypewriterComplete(false)

      addMessage({
        id: Date.now().toString(),
        role: 'assistant',
        text: '', // start empty — typewriter fills it in
        source: null,
        buttons: STARTER_BUTTONS,
        actions: [],
        headlines: [],
        mode: 'greeting',
        typewriter: true,
        timestamp: Date.now(),
      })

      // Typewriter effect: reveal one character at a time
      let i = 0
      const typeInterval = setInterval(() => {
        setTypewriterText(GREETING_TEXT.slice(0, i + 1))
        i++
        if (i >= GREETING_TEXT.length) {
          clearInterval(typeInterval)
          setTypewriterComplete(true)
        }
      }, 35)

      return () => clearInterval(typeInterval)
    }
  }, [isOpen, messages.length, addMessage])

  // Typewriter effect for assistant messages (not greeting)
  useEffect(() => {
    // Find the latest assistant message that isn't a greeting and isn't complete
    const latestMsg = messages
      .slice()
      .reverse()
      .find(
        (m) => m.role === 'assistant' && m.mode !== 'greeting' && !typewriterTexts[m.id]
      )

    if (!latestMsg) return

    // Initialize typewriter step for this message if not already started
    const existingSteps = typewriterTexts
    if (!existingSteps[latestMsg.id]) {
      setTypewriterTexts((prev) => ({ ...prev, [latestMsg.id]: 0 }))
    }

    // Start typewriter interval for this message
    const step = existingSteps[latestMsg.id] || 0
    if (step >= latestMsg.text.length) {
      // Already complete, mark as done
      setTypewriterTexts((prev) => ({ ...prev, [latestMsg.id]: true }))
      return
    }

    const interval = setInterval(() => {
      setTypewriterTexts((prev) => ({
        ...prev,
        [latestMsg.id]: prev[latestMsg.id] + 1,
      }))
      const newStep = prev[latestMsg.id] + 1
      if (newStep >= latestMsg.text.length) {
        clearInterval(interval)
        setTypewriterTexts((prev) => ({
          ...prev,
          [latestMsg.id]: true, // mark complete
        }))
      }
    }, 35)

    return () => clearInterval(interval)
  }, [messages, typewriterTexts])

  // GSAP: fade in starter buttons one at a time after typewriter completes
  useEffect(() => {
    if (!typewriterComplete) return
    STARTER_BUTTONS.forEach((_, idx) => {
      gsap.to(`.starter-btn-${idx}`, {
        opacity: 1,
        y: 0,
        duration: 0.5,
        delay: idx * 0.12,
        ease: 'power2.out',
      })
    })
  }, [typewriterComplete])

  // GSAP: expand/collapse browse section smoothly
  useEffect(() => {
    const grid = document.querySelector('.assistant__browse-grid')
    if (!grid) return
    if (browseExpanded) {
      gsap.fromTo(grid,
        { opacity: 0, height: 0 },
        { opacity: 1, height: 'auto', duration: 0.35, ease: 'power2.out' }
      )
    } else {
      gsap.to(grid, { opacity: 0, height: 0, duration: 0.25, ease: 'power2.in' })
    }
  }, [browseExpanded])

  const handleAction = useCallback((action) => {
    runAction(action, { navigate, pathname: location.pathname })
    // Do NOT auto-close the chat; keep it open unless the user closes it manually
  }, [navigate, location.pathname, setIsOpen])

  const sendMessage = useCallback(async (e, override) => {
    if (e) e.preventDefault()
    const text = String(override ?? input).trim()
    if (!text || sending) return

    const userMsg = { id: Date.now().toString(), role: 'user', text, timestamp: Date.now() }
    addMessage(userMsg)
    setInput('')
    setSending(true)

    try {
      const history = messages.slice(-6).map((m) => ({ role: m.role, content: m.text }))
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(clientId ? { 'X-Assistant-Client': clientId } : {}),
        },
        body: JSON.stringify({
          message: text,
          history,
          context: {
            pageId: currentPageId,
            signedIn,
            shownHeadlineIds: showHeadlineIds,
          },
        }),
      })

      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        console.error('[assistant] API error', res.status, errText)
        throw new Error(`API ${res.status}`)
      }

      const data = await res.json()
      console.info('[assistant] response', data)

      const assistantMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: data.text || '',
        source: data.source || null,
        buttons: Array.isArray(data.buttons) ? data.buttons : [],
        actions: Array.isArray(data.actions) ? data.actions : [],
        headlines: Array.isArray(data.headlines) ? data.headlines : [],
        mode: data.mode || 'fallback',
        timestamp: Date.now(),
      }

      if (assistantMsg.headlines.length > 0) {
        setShowHeadlineIds((prev) => [
          ...new Set([...prev, ...assistantMsg.headlines.map((h) => h.id)]),
        ])
      }

      addMessage(assistantMsg)

      for (const action of assistantMsg.actions) {
        handleAction(action)
      }
    } catch (err) {
      console.error('[assistant] send failed', err)
      addMessage({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: "I'm having trouble right now. Please try again later.",
        source: null,
        buttons: [],
        actions: [],
        headlines: [],
        mode: 'fallback',
        timestamp: Date.now(),
      })
    } finally {
      setSending(false)
    }
  }, [input, sending, messages, clientId, currentPageId, signedIn, showHeadlineIds, addMessage, handleAction])

  const handleButtonTap = (button) => {
    // Navigate first (if the button targets a page), then send its label
    // as the query so the assistant actually responds.
    if (button.pageId) {
      const page = pageById(button.pageId)
      if (page) {
        navigate(page.path)
        // Do NOT auto-close; keep chat open for user
      }
    }
    sendMessage(null, button.label)
  }

  const renderMessage = (msg) => {
    const isUser = msg.role === 'user'
    // Use typewriterText for the greeting message so it types out char by char
    // For non-greeting messages, use the per-message typewriter progress
    const isGreeting = msg.mode === 'greeting' && msg.typewriter
    const displayText = isGreeting
      ? typewriterText
      : typewriterTexts[msg.id] !== true
      ? msg.text.slice(0, typewriterTexts[msg.id] || 0)
      : msg.text
    const showCursor = msg.mode === 'greeting' && msg.typewriter && !typewriterComplete
    return (
      <div className={`assistant__msg assistant__msg--${msg.role}`} key={msg.id}>
        <div className="assistant__msg-bubble">
          {displayText}
          {showCursor && <span className="typewriter-cursor">▋</span>}
        </div>
        {!isUser && msg.source && (
          <div className="assistant__source">Source: {msg.source.label}</div>
        )}
        {!isUser && msg.headlines && msg.headlines.length > 0 && (
          <div className="assistant__headlines">
            {msg.headlines.map((h) => (
              <div key={h.id} className="assistant__headline">
                {h.title} — {new Date(h.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </div>
            ))}
          </div>
        )}
        {!isUser && msg.buttons && msg.buttons.length > 0 && (
          <div className="assistant__buttons">
            {msg.buttons.map((b, idx) => {
              const isStarter = msg.mode === 'greeting'
              return (
                <button
                  key={b.label}
                  type="button"
                  className={`assistant__btn ${isStarter ? 'assistant__btn--primary starter-btn-' + idx : 'assistant__btn--outline'}`}
                  style={isStarter ? { opacity: 0, transform: 'translateY(12px)' } : undefined}
                  onClick={() => handleButtonTap(b)}
                >
                  {b.label}
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const browseRow = (
    <div className="assistant__browse" onClick={() => setBrowseExpanded((prev) => !prev)}>
      <div className="assistant__browse-header">
        <strong>Browse the site</strong>
        <span className={`assistant__browse-chevron ${browseExpanded ? 'open' : ''}`}>▾</span>
      </div>
      {browseExpanded && (
        <div className="assistant__browse-grid">
          {PAGES.map((p) => {
            if (p.guestOnly && signedIn) return null
            return (
              <button key={p.id} type="button" className="assistant__btn assistant__btn--browse" onClick={(e) => {
                e.stopPropagation()
                handleButtonTap({ label: p.label, pageId: p.id })
              }}>
                {p.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )

  if (!isOpen) {
    if (heroHold && location.pathname === '/') return null
    return (
      <button
        type="button"
        className="assistant__launcher"
        aria-label="Open Chat AGU"
        onClick={() => setIsOpen(true)}
      >
        Chat AGU
      </button>
    )
  }

  return (
    <div className="assistant__panel" role="dialog" aria-label="Chat AGU">
      <div className="assistant__header">
        <h3>Chat AGU</h3>
        <div className="assistant__page-indicator">
          {currentPageId && (
            <span className="assistant__page-label">
              {pageById(currentPageId)?.label || currentPageId}
            </span>
          )}
        </div>
        <button type="button" className="assistant__close" onClick={() => setIsOpen(false)} aria-label="Collapse chat">
          ×
        </button>
      </div>

      <div className="assistant__transcript" ref={transcriptRef} role="log" aria-live="polite">
        {messages.map(renderMessage)}
        {messages.length > 0 && browseRow}
      </div>

      <div className="assistant__composer">
        <form onSubmit={sendMessage} className="assistant__form">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about the Guild…"
            disabled={sending}
            className="assistant__input"
          />
          <button type="submit" className="assistant__send" disabled={sending}>
            →
          </button>
        </form>
      </div>
    </div>
  )
}