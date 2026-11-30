// src/components/assistant/GuildAssistant.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/useAuth'
import { useAssistant } from './AssistantProvider'
import { runAction } from './runAction'
import { pageById, pageForPath, PAGES } from '../../data/assistantSiteMap.js'
import './assistant.css'

const STARTER_BUTTONS = [
  { label: 'How do I sign up?', pageId: 'signup' },
  { label: 'What is the Guild?', pageId: 'home' },
  { label: 'Latest news', pageId: 'news' },
  { label: 'Meet the committee', pageId: 'committee' },
]

const GREETING_TEXT =
  'Hello! I\'m the Guild Assistant for Animation Guild Uganda. ' +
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
  const transcriptRef = useRef(null)
  const hasGreeted = useRef(false)
  const [heroHold, setHeroHold] = useState(true)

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
  useEffect(() => {
    if (isOpen && messages.length === 0 && !hasGreeted.current) {
      hasGreeted.current = true
      addMessage({
        id: Date.now().toString(),
        role: 'assistant',
        text: GREETING_TEXT,
        source: null,
        buttons: STARTER_BUTTONS,
        actions: [],
        headlines: [],
        mode: 'greeting',
        timestamp: Date.now(),
      })
    }
  }, [isOpen, messages.length, addMessage])

  const handleAction = useCallback((action) => {
    runAction(action, { navigate, pathname: location.pathname })
    if (action.type === 'navigate' || action.type === 'scroll') {
      setIsOpen(false)
    }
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
        setIsOpen(false)
      }
    }
    sendMessage(null, button.label)
  }

  const renderMessage = (msg) => {
    const isUser = msg.role === 'user'
    return (
      <div className={`assistant__msg assistant__msg--${msg.role}`} key={msg.id}>
        <div className="assistant__msg-bubble">{msg.text}</div>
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
            {msg.buttons.map((b) => (
              <button key={b.label} type="button" className="assistant__btn assistant__btn--outline" onClick={() => handleButtonTap(b)}>
                {b.label}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  const starterRow = (
    <div className="assistant__starter">
      {STARTER_BUTTONS.map((b) => (
        <button key={b.label} type="button" className="assistant__btn assistant__btn--primary" onClick={() => handleButtonTap(b)}>
          {b.label}
        </button>
      ))}
    </div>
  )

  const browseRow = (
    <div className="assistant__browse">
      <strong>Browse the site</strong>
      <div className="assistant__browse-grid">
        {PAGES.map((p) => {
          if (p.guestOnly && signedIn) return null
          return (
            <button key={p.id} type="button" className="assistant__btn assistant__btn--browse" onClick={() => handleButtonTap({ label: p.label, pageId: p.id })}>
              {p.label}
            </button>
          )
        })}
      </div>
    </div>
  )

  if (!isOpen) {
    if (heroHold && location.pathname === '/') return null
    return (
      <button
        type="button"
        className="assistant__launcher"
        aria-label="Ask the Guild"
        onClick={() => setIsOpen(true)}
      >
        Ask the Guild
      </button>
    )
  }

  return (
    <div className="assistant__panel" role="dialog" aria-label="Guild Assistant">
      <div className="assistant__header">
        <h3>Guild Assistant</h3>
        <button type="button" className="assistant__close" onClick={() => setIsOpen(false)} aria-label="Collapse chat">
          ×
        </button>
      </div>

      <div className="assistant__transcript" ref={transcriptRef} role="log" aria-live="polite">
        {messages.length === 0 && !hasGreeted.current && starterRow}
        {messages.map(renderMessage)}
        {messages.length === 0 && browseRow}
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

      {messages.length > 0 && browseRow}
    </div>
  )
}