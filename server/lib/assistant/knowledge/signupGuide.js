// server/lib/assistant/knowledge/signupGuide.js
// Scripted sign-up guide — not LLM-written, so the steps stay exact.
// Taken from the SignUp.jsx form flow. Keep these in sync with the form.

export const SIGNUP_STEPS = [
  'Open Sign Up — tap the Sign Up button on the page.',
  'Personal details: enter your full name, date of birth, and phone number (pick the country code; default is Uganda +256).',
  'Digital details: enter your email, choose a password of at least 6 characters, and confirm it.',
  'Choose what kind of member you are — Professional, Student, Studio, International, or Honorary/Patron. Students enter their school or institution; everyone else picks a profession (choose Other to type your own).',
  'Portfolio: add at least one link to your work. Several links are fine.',
  'Optional short bio, up to 50 words. It appears on your public portfolio card.',
  'Tick the consent box (profile may be shared with organisations offering opportunities), then tap Create Account.',
  'Optional: enter the 6-digit SMS code to verify your phone (you can skip it), then you land on the Welcome screen.',
]

export const SIGNUP_GUIDE_TEXT = `Here's how to sign up:\n${SIGNUP_STEPS.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\nMembership is free for the first six months. Already a member? Tap Log in instead.`