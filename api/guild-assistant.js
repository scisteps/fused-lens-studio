// api/guild-assistant.js
// Vercel serverless function: POST /api/guild-assistant
// All logic lives in ./_lib/assistantCore.js (shared with the local Express server).
//
// Diagnostics (optional): set ASSISTANT_DIAG_TOKEN in Vercel, then
//   curl -H "x-diag-token: <token>" "https://<your-site>/api/guild-assistant?ping=1"
// shows which env vars are present and whether the LLM + Firestore calls actually work.

import { handleAssistant, diagnose, isDiagAuthorized } from './_lib/assistantCore.js'

function parseBody(req) {
  const b = req.body
  if (b && typeof b === 'object') return b
  if (typeof b === 'string') {
    try { return JSON.parse(b) } catch { return {} }
  }
  return {}
}

function clientIdOf(req) {
  const explicit = req.headers['x-assistant-client']
  if (explicit) return String(explicit)
  const fwd = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown')
  return fwd.split(',')[0].trim()
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'GET') {
    if (isDiagAuthorized(req.headers['x-diag-token'])) {
      const report = await diagnose({ ping: req.query?.ping === '1' })
      return res.status(200).json(report)
    }
    return res.status(200).json({ ok: true, service: 'guild-assistant' })
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'method_not_allowed' })
  }

  const { status, json } = await handleAssistant({ body: parseBody(req), clientId: clientIdOf(req) })
  return res.status(status).json(json)
}
