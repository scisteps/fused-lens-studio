// src/components/assistant/AssistantProvider.jsx
// Context provider for the Guild Assistant: open state, messages, client id.
// Mirrors messages to sessionStorage (cap 30). Remembers open state.

import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const AssistantContext = createContext(null)

const SESSION_KEY = 'agu:assistant:messages'
const OPEN_KEY = 'agu:assistant:open'
const CLIENT_KEY = 'agu:assistant:clientId'
const MAX_MESSAGES = 30

function getClientId() {
  let id = sessionStorage.getItem(CLIENT_KEY)
  if (!id) {
    id = 'client_' + Math.random().toString(36).slice(2)
    try { sessionStorage.setItem(CLIENT_KEY, id) } catch {}
  }
  return id
}

export function AssistantProvider({ children }) {
  const [isOpen, setIsOpen] = useState(() => {
    try { return sessionStorage.getItem(OPEN_KEY) === 'true' } catch { return false }
  })
  const [messages, setMessages] = useState(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY)
      return raw ? JSON.parse(raw) : []
    } catch { return [] }
  })
  const [clientId] = useState(getClientId)

  // Persist open state
  useEffect(() => {
    try { sessionStorage.setItem(OPEN_KEY, String(isOpen)) } catch {}
  }, [isOpen])

  // Persist messages
  useEffect(() => {
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages.slice(-MAX_MESSAGES))) } catch {}
  }, [messages])

  const addMessage = useCallback((message) => {
    setMessages((prev) => [...prev.slice(-MAX_MESSAGES + 1), message])
  }, [])

  const clearMessages = useCallback(() => {
    setMessages([])
    try { sessionStorage.removeItem(SESSION_KEY) } catch {}
  }, [])

  const value = {
    isOpen,
    setIsOpen,
    messages,
    addMessage,
    clearMessages,
    clientId,
  }

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>
}

export function useAssistant() {
  const ctx = useContext(AssistantContext)
  if (!ctx) throw new Error('useAssistant must be used within AssistantProvider')
  return ctx
}