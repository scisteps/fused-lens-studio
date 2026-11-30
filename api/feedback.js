// api/_lib/companion/feedback.js
// Collects visitor feedback, categorises it with simple rules (no LLM, no cost, predictable),
// strips obvious personal details, and stores it in Firestore collection `assistantFeedback`.
// Lock that collection down in firestore.rules (no public read/write). The admin SDK bypasses rules.
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '../firebaseAdmin.js';
import { FEEDBACK_CATEGORIES } from '../aiCompanionConfig.js';

const RULES = [
  ['bug_or_technical', /\b(bug|error|broken|crash\w*|not working|doesn'?t work|does not work|slow|loading|glitch\w*|fail\w*|can'?t (open|load|log ?in|submit|see)|cannot (open|load|submit|see))\b/i],
  ['complaint', /\b(complain\w*|disappoint\w*|unhappy|terrible|poor|frustrat\w*|annoy\w*|angry|rude|ignored|unacceptable|worst)\b/i],
  ['suggestion', /\b(suggest\w*|should add|would be (nice|great|good)|please add|i wish|idea|feature|improve\w*|recommend\w*|could you add)\b/i],
  ['membership', /\b(member\w*|join\w*|regist\w*|fees?|subscription|student|studio)\b/i],
  ['events_news', /\b(events?|news|announcements?|workshops?|festivals?|screenings?|expo)\b/i],
  ['website_content', /\b(information|info|missing|outdated|wrong|incorrect|typo|content|page|text)\b/i],
  ['praise', /\b(love|great|awesome|amazing|excellent|thanks?|thank you|good job|well done|helpful|nice)\b/i],
];
const NEG = /\b(bug|error|broken|crash\w*|slow|terrible|poor|frustrat\w*|annoy\w*|angry|rude|ignored|unacceptable|worst|disappoint\w*|unhappy|bad|wrong|fail\w*)\b/i;
const POS = /\b(love|great|awesome|amazing|excellent|thanks?|thank you|good job|well done|helpful|nice|good)\b/i;

export function classifyFeedback(text) {
  const t = String(text || '');
  let category = 'other';
  for (const [cat, re] of RULES) {
    if (re.test(t)) { category = cat; break; }
  }
  const sentiment = NEG.test(t) ? 'negative' : POS.test(t) ? 'positive' : 'neutral';
  return { category, sentiment, label: FEEDBACK_CATEGORIES[category] };
}

// Remove emails and phone-like numbers before anything is stored.
export function redact(text) {
  return String(text || '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email removed]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[number removed]')
    .replace(/[\u0000-\u001f<>`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600);
}

export async function saveFeedback({ message, page }) {
  const { category, sentiment, label } = classifyFeedback(message);
  await adminDb.collection('assistantFeedback').add({
    message: redact(message),
    category,
    sentiment,
    page: String(page || 'unknown').slice(0, 40),
    status: 'new',
    createdAt: FieldValue.serverTimestamp(),
  });
  return { category, sentiment, label };
}
