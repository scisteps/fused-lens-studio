// server/routes/guild-assistant.js
// Local dev wrapper (npm run dev:all). Production runs api/guild-assistant.js on Vercel.
// Both call the same shared core, so behaviour is identical.

import express from 'express'
import { handleAssistant, diagnose, isDiagAuthorized } from '../../api/_lib/assistantCore.js'

const router = express.Router()

router.get('/', async (req, res) => {
  if (isDiagAuthorized(req.headers['x-diag-token'])) {
    return res.json(await diagnose({ ping: req.query.ping === '1' }))
  }
  res.json({ ok: true, service: 'guild-assistant' })
})

router.post('/', async (req, res) => {
  const clientId = req.headers['x-assistant-client'] || req.ip || 'unknown'
  const { status, json } = await handleAssistant({ body: req.body, clientId })
  res.status(status).json(json)
})

export default router
