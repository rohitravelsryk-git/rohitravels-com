---
name: framer-motion
description: Use when implementing polished, accessible UI motion with Framer Motion in Rohi Travels or other React interfaces. Apply animation principles thoughtfully to transitions, gestures, staged reveals, and layout changes.
---

# Framer Motion Animation Principles

Use Framer Motion's declarative React API to create purposeful, restrained interface motion. Prefer clarity, accessibility, performance, and consistency over decoration. Respect reduced-motion preferences and avoid animating large areas or critical booking content in ways that delay interaction.

## 1. Squash and Stretch

Use subtle scale changes to give interactive elements a responsive feel.

```jsx
<motion.div
  animate={{ scaleX: [1, 1.04, 1], scaleY: [1, 0.97, 1] }}
  transition={{ duration: 0.3, times: [0, 0.5, 1] }}
/>
```

## 2. Anticipation

Use a small preparatory movement before a larger transition only when it improves feedback.

```jsx
<motion.div
  variants={{
    idle: { y: 0, scaleY: 1 },
    anticipate: { y: 4, scaleY: 0.98 },
    arrive: { y: 0, scaleY: 1 }
  }}
  initial="idle"
  animate={["anticipate", "arrive"]}
  transition={{ duration: 0.35, times: [0, 0.2, 1] }}
/>
```

## 3. Staging

Keep the primary action or content visually prominent. Use opacity, blur, scale, and layering sparingly so supporting elements do not compete with the main message.

```jsx
<motion.div animate={{ opacity: 0.65 }} />
<motion.div animate={{ scale: 1.02 }} />
```

## 4. Straight Ahead / Pose to Pose

Use keyframes for deliberate sequences with clear intermediate states.

```jsx
<motion.div
  animate={{ x: [0, 24, 48], y: [0, -8, 0] }}
  transition={{ duration: 0.45, ease: "easeInOut" }}
/>
```

## 5. Follow Through and Overlapping Action

Stagger related elements slightly so a group feels coordinated without moving as one rigid block.

```jsx
<motion.div animate={{ x: 24 }} transition={{ duration: 0.3 }}>
  <motion.span animate={{ x: 24 }} transition={{ duration: 0.3, delay: 0.04 }} />
  <motion.span animate={{ x: 24 }} transition={{ duration: 0.35, delay: 0.08 }} />
</motion.div>
```

## 6. Slow In and Slow Out

Use easing to make movement feel natural. Avoid abrupt starts and stops unless the interaction calls for a crisp response.

```jsx
<motion.div
  animate={{ x: 48 }}
  transition={{ duration: 0.35, ease: [0.42, 0, 0.58, 1] }}
/>
```

## 7. Arc

Use curved movement for expressive, non-essential decorative motion. Do not use it for essential navigation or booking controls.

```jsx
<motion.div
  animate={{ x: [0, 24, 48], y: [0, -18, 0] }}
  transition={{ duration: 0.5, ease: "easeInOut" }}
/>
```

## 8. Secondary Action

Use restrained hover and press states to make buttons and controls feel responsive.

```jsx
<motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
  <motion.span whileHover={{ rotate: 4 }}>Icon</motion.span>
</motion.button>
```

## 9. Timing

Use consistent timing tokens. Keep feedback fast and avoid delaying user actions.

```jsx
const timings = {
  fast: { duration: 0.15 },
  normal: { duration: 0.25 },
  slow: { duration: 0.45 },
  spring: { type: "spring", stiffness: 300, damping: 24 }
};
```

## 10. Exaggeration

Use exaggeration only for playful, non-critical moments. Keep business, travel, fare, and booking interfaces professional and understated.

```jsx
<motion.div
  animate={{ scale: [1, 1.04, 1] }}
  transition={{ duration: 0.3 }}
/>
```

## 11. Solid Drawing

Use perspective and 3D transforms only when they support comprehension. Avoid excessive 3D motion that harms readability or causes motion discomfort.

```jsx
<motion.div
  style={{ perspective: 800 }}
  animate={{ rotateY: 8 }}
  transition={{ duration: 0.35 }}
/>
```

## 12. Appeal

Make interactions feel polished through consistent spacing, easing, hierarchy, and subtle feedback—not unnecessary effects.

```jsx
<motion.div
  whileHover={{ y: -2, boxShadow: "0 12px 28px rgba(0,0,0,0.10)" }}
  transition={{ duration: 0.2 }}
/>
```

## Stagger Children

Use staggered reveals for lists and card groups. Keep delays short so content remains immediately available.

```jsx
const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 }
  }
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 }
};

<motion.ul variants={container} initial="hidden" animate="show">
  {items.map((entry) => (
    <motion.li key={entry.id} variants={item}>
      {entry.label}
    </motion.li>
  ))}
</motion.ul>
```

## Key Framer Motion Features

- `animate` — target state
- `variants` — reusable named animation states
- `whileHover` / `whileTap` — pointer and press feedback
- `transition` — timing, easing, and spring behavior
- `AnimatePresence` — enter and exit transitions
- `useAnimation` — imperative animation controls
- `layout` — animate layout changes

## Rohi Travels implementation guidance

- Prefer subtle motion that supports navigation, fare discovery, and booking confidence.
- Keep fare details, prices, schedules, and booking buttons readable and immediately usable.
- Use Cinnabar (#E2553C) as an accent, not as a reason to animate every element.
- Ensure animations do not cause layout shifts, hide content, or require scrolling to reach key actions.
- Respect `prefers-reduced-motion`; provide reduced or no motion when requested.
- Avoid autoplaying, looping, or attention-grabbing motion for essential content.
- Use existing `framer-motion` dependency; do not add a duplicate animation package.

## Provenance

Adapted from the OpenMontage Framer Motion skill, upstream source:
https://github.com/OpenMontageInc/OpenMontage/blob/main/.agents/skills/framer-motion/SKILL.md

Skill listing: https://skills-hub.ai/skills/openmontage-framer-motion
The Skills Hub listing identifies the skill as unsigned. This project copy contains instruction text only; no upstream scripts or install hooks are included.
