// server/lib/assistant/llm.js
// LLM provider chain: Cloudflare first, OpenRouter fallback.
// Env-driven model names, timeout, 10-minute cooldown after 401/403/404/410.

const COOLDOWN_MS = 10 * 60 * 1000

// Provider cooldown state
const providerState = {
  cloudflare: { cooldownUntil: 0 },
  openrouter: { cooldownUntil: 0 },
}

function inCooldown(provider) {
  return Date.now() < providerState[provider].cooldownUntil
}

function markFailure(provider) {
  providerState[provider].cooldownUntil = Date.now() + COOLDOWN_MS
}

async function callCloudflare(systemPrompt, userMessage) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const apiToken = process.env.CLOUDFLARE_API_TOKEN
  const model = process.env.CLOUDFLARE_MODEL || '@cf/meta/llama-3.1-8b-instruct'

  if (!accountId || !apiToken) throw new Error('Cloudflare not configured')

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.35,
      max_tokens: 300,
    }),
    signal: AbortSignal.timeout(parseInt(process.env.AI_TIMEOUT_MS || '15000', 10)),
  })

  if (res.status === 401 || res.status === 403 || res.status === 404 || res.status === 410) {
    markFailure('cloudflare')
    throw new Error(`Cloudflare ${res.status}`)
  }
  if (!res.ok) throw new Error(`Cloudflare ${res.status}`)

  const data = await res.json()
  return data.response || data.result?.response || ''
}

async function callOpenRouter(systemPrompt, userMessage) {
  const apiKey = process.env.OPENROUTER_API_KEY
  const model = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free'

  if (!apiKey) throw new Error('OpenRouter not configured')

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://animationguilduganda.com',
      'X-Title': 'Guild Assistant',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.35,
      max_tokens: 300,
    }),
    signal: AbortSignal.timeout(parseInt(process.env.AI_TIMEOUT_MS || '15000', 10)),
  })

  if (res.status === 401 || res.status === 403 || res.status === 404 || res.status === 410) {
    markFailure('openrouter')
    throw new Error(`OpenRouter ${res.status}`)
  }
  if (!res.ok) throw new Error(`OpenRouter ${res.status}`)

  const data = await res.json()
  return data.choices?.[0]?.message?.content || ''
}

// callLLM tries Cloudflare first, then OpenRouter fallback.
// Returns the raw text response.
export async function callLLM(systemPrompt, userMessage, { preferCloudflare = true } = {}) {
  const errors = []

  // Try Cloudflare first (unless in cooldown)
  if (preferCloudflare && !inCooldown('cloudflare')) {
    try {
      const text = await callCloudflare(systemPrompt, userMessage)
      if (text && text.trim()) return text
      errors.push('cloudflare: empty response')
    } catch (err) {
      errors.push(`cloudflare: ${err.message}`)
    }
  }

  // Try OpenRouter (unless in cooldown)
  if (!inCooldown('openrouter')) {
    try {
      const text = await callOpenRouter(systemPrompt, userMessage)
      if (text && text.trim()) return text
      errors.push('openrouter: empty response')
    } catch (err) {
      errors.push(`openrouter: ${err.message}`)
    }
  }

  // Retry Cloudflare if OpenRouter also failed and Cloudflare wasn't tried yet
  if (!preferCloudflare && !inCooldown('cloudflare')) {
    try {
      const text = await callCloudflare(systemPrompt, userMessage)
      if (text && text.trim()) return text
      errors.push('cloudflare retry: empty response')
    } catch (err) {
      errors.push(`cloudflare retry: ${err.message}`)
    }
  }

  throw new Error(`All LLM providers failed: ${errors.join('; ')}`)
}