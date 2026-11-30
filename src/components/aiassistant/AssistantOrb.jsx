// AssistantOrb.jsx: the assistant's face. A coloured circle with sparkle stars; moods are CSS
// animations (see guildAssistant.css). Colours come from the CSS variables, so re-theme there.
//
// Want a real animated character instead (you ARE an animation guild)?
// Render a Lottie <Player/> inside .gai-character in GuildAssistant.jsx in place of <AssistantOrb/>,
// using one animation file per mood (idle, happy, thinking, celebrate, encourage), the same way the
// StepQuiz version did with companionAnimations.js.
import React from 'react';

// Four-point sparkle centred on (cx, cy) with radius r.
const star = (cx, cy, r) =>
  `M${cx} ${cy - r} Q${cx} ${cy} ${cx + r} ${cy} Q${cx} ${cy} ${cx} ${cy + r} Q${cx} ${cy} ${cx - r} ${cy} Q${cx} ${cy} ${cx} ${cy - r}Z`;

export default function AssistantOrb({ size = 96, mood = 'idle', talking = false }) {
  return (
    <svg
      className={`gai-orb gai-orb--${mood}${talking ? ' gai-orb--talking' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Animation Guild of Uganda assistant"
    >
      <circle cx="50" cy="50" r="48" fill="var(--gai-primary)" />
      <path className="gai-orb__star gai-orb__star--a" d={star(46, 56, 24)} fill="var(--gai-light)" />
      <path className="gai-orb__star gai-orb__star--b" d={star(72, 30, 11)} fill="var(--gai-light)" />
      <path className="gai-orb__star gai-orb__star--c" d={star(73, 74, 8)} fill="var(--gai-light)" />
    </svg>
  );
}
