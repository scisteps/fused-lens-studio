// api/ai-companion.js
// Legacy path from the original project. It imported files that were never copied over
// (./_lib/companion/llm.js, ./_lib/companyFacts.js) and crashed on load. It now simply
// forwards to the Guild Assistant. You can delete this file; nothing in the site calls it.
export { default } from './guild-assistant.js'
