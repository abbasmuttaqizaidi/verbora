# Full-Screen Cinematic Hero Intro Animation — Technical Specification & Blueprint

This document explains the complete architecture, 3rd-party libraries, timeline engine, HTML/JSX structure, CSS styling, and scene-by-scene choreography behind the **Full-Screen Intro Animation** implemented in `src/components/hero/`. It is written so an AI coding agent can reproduce or adapt this exact pattern for a different brand or project.

---

## 1. High-Level Concept & 2-Phase Architecture

The hero does **not** use video files, Canvas, or WebGL/Three.js. Instead, it is a **pure DOM + inline SVG + GPU-composited motion graphics engine** running on a single deterministic clock:

1. **Phase 1 — Full-Screen Intro (`is-intro-phase`, `100dvh` edge-to-edge)**
   - Hides the full site navbar and any floating widgets (by toggling `body.vhm-intro-active`).
   - Shows only minimal top-right floating controls (`Skip Intro` + `Hamburger Menu`).
   - Plays a **4-scene visual story** (~5.8 seconds) with a 2px hairline progress bar at the bottom edge.
   - Ends on the final centered hero headline & CTAs inside Scene 4 (`BrandRevealScene`).
2. **Phase 2 — Settled Hero Layout (`is-settled`)**
   - Triggered automatically at `16250ms` (or immediately when the user clicks **Skip**, or on initial render if `prefers-reduced-motion: reduce` is enabled).
   - Reveals the real `SiteHeader` with a left-to-right staggered drop-in (`vhmNavItemIn`).
   - Measures the horizontal center offset of each hero text line (`useCenterShiftX` in `useLayoutEffect`) and glides them sentence-by-sentence from the viewport center to the left column using pure GPU `translate3d` transforms.
   - Mounts the docked 4:3 looping stage on the right column after a `240ms` delay (without controls; hovering blurs the stage and reveals a `Know More` CTA).

---

## 2. 3rd-Party Libraries & Dependencies

From `package.json`:

| Library | Version | Purpose in Intro Animation |
|---|---|---|
| `motion` | `^15.0.3` | Imported from `motion/react`: `MotionConfig`, `AnimatePresence`, `motion`, `useReducedMotion`, `useInView`, `useMotionValue`, `useMotionValueEvent`, `useTransform`. Handles GPU transitions, `layoutId` shared element morphing, SVG `pathLength`, and `MotionValue`-driven frame updates without React re-renders. |
| `lucide-react` | `^0.468.0` | Crisp UI icons: `SkipForward`, `Menu`, `X`, `ChevronRight`, `ArrowRight`, `Search`, `ArrowUp`, `MessageCircle`, `Mic`, `TrendingUp`, `Play`, `Trophy`. |
| `react` / `react-dom` | `^19.0.0` | Component tree, `useLayoutEffect` measurement, refs, and state transitions at scene boundaries. |
| `@tanstack/react-router` | `^1.120.0` | Optional `<Link>` navigation inside the intro menu drawer and primary CTA (easily replaceable with Next.js `<Link>`, React Router `<Link>`, or plain `<a>`). |
| **Google Fonts** | CSS `<link>` | `'DM Sans'` and `'Manrope'` loaded in `index.html`. |

> **Note for Adaptation:** Even if `gsap` or `three` exist elsewhere in a repo, **neither is used** for this intro animation. Only `motion/react` + `lucide-react` + CSS are required.

---

## 3. Master Timeline Engine (`requestAnimationFrame` + `MotionValue`)

Instead of independent `setTimeout` chains or CSS-only timelines (which drift when tabs background or pause), all scenes subscribe to **one deterministic clock** in `src/components/hero/motion/hooks/useMotionTimeline.ts`.

### Why `MotionValue`?
- `elapsedMV` (`0` to `TOTAL_DURATION = 6000ms`), `progressMV` (`0..1`), and `sceneProgressMV` (`0..1`) update on every `requestAnimationFrame` **without triggering React re-renders**.
- React state (`activeScene`, `activeIndex`) only updates when crossing a scene boundary (~4 times per loop).
- Continuous animations (like the typing index, 32-bar voice waveform, floating bubbles, and bottom progress bar) read `elapsedMV` directly via `useTransform` or threshold checks inside `useMotionValueEvent`.

### Core Clock Logic
```ts
// Clamped delta prevents jumps after tab switch or debugger pause
const delta = Math.min(64, Math.max(0, now - lastFrameTsRef.current))
lastFrameTsRef.current = now

const nextMs = elapsedRef.current + delta
if (onCompleteRef.current && !completedRef.current && nextMs >= completeAtMs) {
  completedRef.current = true
  onCompleteRef.current() // Hands off to Phase 2 at 5800ms
  return
}
syncFromElapsed(nextMs)
```

### Auto-Pause Conditions
Playback runs only when **all** of these are true:
1. `!isUserPaused`
2. `!isHoverPaused` (used in Phase 2 docked stage)
3. `isInViewport` (via `useInView(stageRef, { amount: 0.2 })`)
4. `isTabVisible` (via `document.visibilityState !== 'hidden'` in `usePageVisibility`)
5. `!reducedMotion || hasStartedManualPlayback`

---

## 4. Scene Schedule & Easing Tokens (`motion.config.ts`)

### Easing & Spring Presets
```ts
export const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const
export const GLIDE_EASE = [0.16, 1, 0.3, 1] as const
export const SOFT_SPRING = {
  type: 'spring',
  stiffness: 180,
  damping: 24,
  mass: 0.8,
} as const
```

### 4-Scene Timeline (`TOTAL_DURATION = 6000`, `INTRO_COMPLETE_AT_MS = 5800`)

| # | Scene ID | Time Window (ms) | Duration | Visual Composition & Motion |
|---|---|---|---|---|
| 1 | `search` | `0 → 2000` | `2.0s` | Centered white pill (`AnimatedSearchInput`, `layoutId="hero-search-pill"`). Types *"How to speak English fluently?"* between `320ms–1360ms` (`1.04s`) using deterministic weighted character delays (`buildTypingSchedule`). At `1640ms` (`end - 360`), submit button turns blue (`is-ready`), pulses, and emits a ring ripple (`.vhm-search-ripple`). |
| 2 | `struggle` | `2000 → 3250` | `1.25s` | Search pill morphs via `layoutId` into compact mode at the top. 3 staggered doubt cards (`ConversationBubble`) enter from left, right, and bottom with `useTransform` sinusoidal `floatY` (`Math.sin(ms * 0.002 + phase) * 2.5`). At `3010ms` (`end - 240`), cards converge inward and fade out. |
| 3 | `programs` | `3250 → 5000` | `1.75s` | Center spotlight halo (`.vhm-gym-halo`) + 2 expanding concentric rings (`.vhm-gym-ring`). Lockup zooms in (`scale: 0.86 → 1.0 → 1.04`): eyebrow, masked title (`Communication` slides up from `y: 105%`, `Gym` springs in with diagonal sheen sweep `.vhm-gym-accent-sheen`), expanding divider line (`scaleX: 0 → 1`), staggered tagline words, and spring-animated price pill. Zooms out at `4750ms` (`end - 250`). |
| 4 | `brand` | `5000 → 6000` | `1.0s` | In `variant="intro"` (`showHeroCopy={true}`), `BrandRevealScene` renders the `VoiceWaveform` (settling amplitude at `start + 350` = `5350ms`) above the **centered** `HeroContent` (eyebrow, `<h1>`, description, CTAs). At `5800ms` (`end - 200`), `onIntroComplete` fires and transitions to Phase 2. *(In Phase 2 docked mode, Scene 4 instead displays the brand logo + tagline.)* |

---

## 5. HTML / DOM Structure

Below is the exact rendered DOM hierarchy during Phase 1 (`introComplete === false`) and Phase 2 (`introComplete === true`).

### Phase 1: Full-Screen Intro DOM
```html
<!-- body receives class="vhm-intro-active" while introComplete is false -->
<section id="home" class="vhm-hero is-intro-phase" aria-label="HERO">
  <div class="vhm-intro-shell">

    <!-- Floating Top-Right Skip + Menu (no top navbar strip) -->
    <div class="vhm-intro-corner">
      <button type="button" class="vhm-intro-skip-btn" aria-label="Skip intro animation">
        <!-- SkipForward SVG icon -->
      </button>
      <button type="button" class="vhm-intro-hamburger" aria-label="Open navigation menu" aria-expanded="false">
        <!-- Menu / X SVG icon -->
      </button>
      <!-- Optional when menuOpen: .vhm-intro-menu-backdrop + <nav class="vhm-intro-menu-drawer"> -->
    </div>

    <!-- Full-Viewport Stage -->
    <div class="vhm-stage is-intro" role="region" aria-label="Communication journey animation">
      <!-- Background Crossfade & Architectural Grid -->
      <div class="vhm-stage-bg is-light" aria-hidden="true"></div>
      <div class="vhm-stage-bg is-navy" aria-hidden="true"></div>
      <div class="vhm-stage-grid is-light" aria-hidden="true"></div>

      <!-- Screen-reader summary -->
      <p class="vhm-sr-only">Animated visual story...</p>

      <!-- Active Scene Slot -->
      <div class="vhm-stage-layers">
        <div class="vhm-scene-slot">
          <!-- One of the 4 .vhm-scene containers below -->
        </div>
      </div>

      <!-- Bottom 2px Hairline Progress Bar -->
      <div class="vhm-intro-progress" aria-hidden="true">
        <span class="vhm-intro-progress-fill" style="transform: scaleX(...)"></span>
      </div>
    </div>

  </div>
</section>
```

### Inner HTML of Each Scene

1. **Scene 1 (`SearchScene`)**:
```html
<div class="vhm-scene vhm-scene-search">
  <div class="vhm-search-pill" aria-hidden="true">
    <span class="vhm-search-icon"><!-- Search icon --></span>
    <span class="vhm-search-text">
      <span>How to speak English fluently?</span>
      <span class="vhm-search-caret"></span>
    </span>
    <span class="vhm-search-submit is-ready">
      <span class="vhm-search-ripple"></span>
      <!-- ArrowUp icon -->
    </span>
  </div>
</div>
```

2. **Scene 2 (`StruggleScene`)**:
```html
<div class="vhm-scene vhm-scene-struggle">
  <div class="vhm-struggle-top">
    <div class="vhm-search-pill is-compact">...</div>
  </div>
  <div class="vhm-struggle-cards">
    <!-- index = 0, 1, 2 (staggered left, right, center) -->
    <div class="vhm-struggle-card-wrap is-pos-0">
      <div class="vhm-struggle-card">
        <span class="vhm-struggle-icon"><!-- MessageCircle icon --></span>
        <span class="vhm-struggle-copy">What if I make a mistake?</span>
      </div>
    </div>
  </div>
</div>
```

3. **Scene 3 (`ProgramsScene`)**:
```html
<div class="vhm-scene vhm-scene-programs vhm-scene-gym-intro">
  <div class="vhm-gym-halo" aria-hidden="true"></div>
  <span class="vhm-gym-ring" aria-hidden="true"></span>
  <span class="vhm-gym-ring is-secondary" aria-hidden="true"></span>

  <div class="vhm-gym-intro-lockup">
    <p class="vhm-gym-intro-eyebrow">INTRODUCING</p>
    <h3 class="vhm-gym-intro-title">
      <span class="vhm-gym-word-mask">
        <span class="vhm-gym-word-main">Communication</span>
      </span>
      <span class="vhm-gym-word-accent">
        Gym
        <span class="vhm-gym-accent-sheen" aria-hidden="true"></span>
      </span>
    </h3>
    <div class="vhm-gym-intro-divider" aria-hidden="true">
      <span class="vhm-gym-divider-dot"></span>
      <span class="vhm-gym-intro-line"></span>
      <span class="vhm-gym-divider-dot"></span>
    </div>
    <p class="vhm-gym-intro-tagline">
      <span class="vhm-gym-tag-word">Speak.</span>
      <!-- ... -->
    </p>
    <div class="vhm-gym-price">
      <strong>₹1,999</strong>
      <span>/ month</span>
    </div>
  </div>
</div>
```

4. **Scene 4 (`BrandRevealScene` in intro finale mode)**:
```html
<div class="vhm-scene vhm-scene-brand vhm-scene-hero-finale">
  <div class="vhm-radial-light" aria-hidden="true"></div>
  <div class="vhm-brand-wave vhm-finale-wave"><!-- VoiceWaveform --></div>
  <div class="vhm-finale-copy-wrap">
    <div class="vhm-content is-centered">
      <p class="vhm-eyebrow">COMMUNICATION. REIMAGINED.</p>
      <h1 class="vhm-headline">Your voice changes everything.</h1>
      <p class="vhm-description">Build the confidence to speak, express and grow...</p>
      <div class="vhm-cta-row">
        <a class="vhm-btn-primary">...</a>
        <a class="vhm-btn-secondary">...</a>
      </div>
    </div>
  </div>
</div>
```

### Phase 2: Settled Hero DOM (Post-Intro Handoff)
```html
<div class="vhm-header-reveal is-stagger-revealing">
  <div class="vhm-header-content">
    <!-- Real SiteHeader (.brand, .navigation > *, .header-actions > *) -->
  </div>
</div>

<section id="home" class="vhm-hero is-settled">
  <div class="vhm-settled-shell">
    <div class="vhm-container">
      <!-- Left: HeroContent (.vhm-content.is-gliding with data-glide-item="0..3") -->
      <!-- Right: .vhm-docked-stage-slot -> HeroMotionStage (variant="stage", frameless looping canvas) -->
    </div>
    <div class="vhm-trust-container">
      <!-- Bottom Trust Bar -->
    </div>
  </div>
</section>
```

---

## 6. Complete CSS Reference (`src/components/hero/hero.css`)

### Design Tokens & Root Shell
```css
.vhm-hero {
  --vhm-navy: #101c30;
  --vhm-blue: #075bb9;
  --vhm-soft-blue: #7dd3fc;
  --vhm-cloud: #f8fafc;
  --vhm-light-bg: #eef3f9;
  --vhm-muted: #64748b;
  --vhm-border: #dce4ee;

  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0;
  background: linear-gradient(180deg, #f8fbff 0%, #f1f6fc 100%);
  color: var(--vhm-navy);
  font-family: 'DM Sans', Manrope, -apple-system, BlinkMacSystemFont, sans-serif;
  box-sizing: border-box;
  overflow-x: clip;
  position: relative;
}

.vhm-hero.is-settled {
  padding: 96px 0 56px;
}

/* Hide floating FABs cleanly while intro is running */
body.vhm-intro-active .whatsapp-floating-wrap {
  opacity: 0 !important;
  pointer-events: none !important;
  transform: translateY(10px) !important;
}
```

### Intro Shell, Progress Bar & Top-Right Corner Controls
```css
.vhm-intro-shell {
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  position: relative;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}

.vhm-intro-progress {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: rgba(7, 91, 185, 0.1);
  z-index: 80;
  pointer-events: none;
}

.vhm-intro-progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #06265b 0%, #075bb9 55%, #04a8eb 100%);
  transform-origin: left center;
}

.vhm-intro-corner {
  position: fixed;
  top: 20px;
  right: 28px;
  z-index: 80;
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.vhm-intro-skip-btn,
.vhm-intro-hamburger {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid #d2e2f2;
  background: rgba(255, 255, 255, 0.92);
  color: #101c30;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  box-shadow: 0 8px 22px rgba(16, 28, 48, 0.08);
  transition: transform 0.18s ease, border-color 0.18s ease, color 0.18s ease, background-color 0.18s ease;
}

.vhm-intro-menu-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(16, 28, 48, 0.18);
  z-index: 78;
}

.vhm-intro-menu-drawer {
  position: fixed;
  top: 70px;
  right: 28px;
  z-index: 82;
  width: min(290px, calc(100vw - 32px));
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #d4e3f2;
  box-shadow: 0 24px 56px rgba(16, 28, 48, 0.16);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
```

### Stage Layers, Architectural Grid & Full-Screen Scaling
```css
.vhm-stage.is-intro {
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  aspect-ratio: auto;
  border-radius: 0;
  border: none;
  box-shadow: none;
  position: relative;
  overflow: hidden;
  isolation: isolate;
}

.vhm-stage-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.vhm-stage-bg.is-light {
  background:
    radial-gradient(circle at 75% 22%, rgba(168, 216, 255, 0.26) 0%, transparent 52%),
    linear-gradient(160deg, #f8fafc 0%, #eef3f9 100%);
}

.vhm-stage-bg.is-navy {
  background:
    radial-gradient(circle at 50% 42%, rgba(7, 91, 185, 0.22) 0%, transparent 58%),
    linear-gradient(165deg, #122139 0%, #101c30 65%, #0c1525 100%);
}

/* Subtle 40px architectural grid faded radially at edges */
.vhm-stage-grid {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(16, 28, 48, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(16, 28, 48, 0.035) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(circle at 50% 50%, #000 35%, transparent 88%);
  -webkit-mask-image: radial-gradient(circle at 50% 50%, #000 35%, transparent 88%);
}

.vhm-stage-layers {
  position: absolute;
  inset: 0;
  z-index: 2;
}

.vhm-scene-slot {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 32px 48px;
  box-sizing: border-box;
}

.vhm-stage.is-intro .vhm-scene-slot {
  padding: 56px 36px;
}

.vhm-scene {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
```

### Scene-Specific CSS Patterns

#### Scene 1 & 2: Search Pill & Blinking Caret
```css
.vhm-search-pill {
  width: min(460px, 100%);
  background: #ffffff;
  border: 1px solid var(--vhm-border);
  border-radius: 999px;
  padding: 9px 9px 9px 18px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow:
    0 16px 38px rgba(16, 28, 48, 0.08),
    0 2px 6px rgba(16, 28, 48, 0.03);
}

.vhm-stage.is-intro .vhm-search-pill {
  width: min(580px, 100%);
  padding: 12px 12px 12px 22px;
}

.vhm-search-caret {
  display: inline-block;
  width: 2px;
  height: 1.1em;
  background: var(--vhm-blue);
  border-radius: 2px;
  margin-left: 2px;
  animation: vhmBlink 0.78s steps(1) infinite;
}

@keyframes vhmBlink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}

.vhm-search-submit.is-ready {
  background: var(--vhm-blue);
  color: #ffffff;
}

.vhm-search-ripple {
  position: absolute;
  inset: -2px;
  border-radius: 50%;
  border: 2px solid var(--vhm-blue);
  pointer-events: none;
}
```

#### Scene 2: Staggered Struggle Cards
```css
.vhm-struggle-card-wrap { width: 100%; display: flex; box-sizing: border-box; }
.vhm-struggle-card-wrap.is-pos-0 { justify-content: flex-start; padding-left: 6%; }
.vhm-struggle-card-wrap.is-pos-1 { justify-content: flex-end; padding-right: 6%; }
.vhm-struggle-card-wrap.is-pos-2 { justify-content: center; }

.vhm-struggle-card {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: 86%;
  padding: 12px 16px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--vhm-border);
  box-shadow: 0 12px 28px rgba(16, 28, 48, 0.065);
}
```

#### Scene 3: Spotlight Rings & Masked Title Sheen
```css
.vhm-gym-halo {
  position: absolute;
  width: 72%;
  height: 72%;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(7, 91, 185, 0.14) 0%, rgba(168, 216, 255, 0.1) 42%, transparent 72%);
  pointer-events: none;
}

.vhm-gym-ring {
  position: absolute;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  border: 1.5px solid rgba(7, 91, 185, 0.24);
  pointer-events: none;
}
.vhm-stage.is-intro .vhm-gym-ring { width: 440px; height: 440px; }
.vhm-stage.is-intro .vhm-gym-ring.is-secondary { width: 340px; height: 340px; }

.vhm-gym-word-mask {
  display: inline-block;
  overflow: hidden;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}

.vhm-gym-word-accent {
  position: relative;
  display: inline-block;
  overflow: hidden;
  color: var(--vhm-blue);
}

.vhm-gym-accent-sheen {
  position: absolute;
  inset: 0;
  width: 60%;
  background: linear-gradient(110deg, transparent 20%, rgba(255, 255, 255, 0.8) 50%, transparent 80%);
  pointer-events: none;
}
```

#### Scene 4: Masked Kinetic Typography & SVG Underline
```css
.vhm-word-mask {
  display: inline-block;
  overflow: hidden;
  vertical-align: bottom;
  padding-bottom: 0.24em;
  margin-bottom: -0.24em;
}

.vhm-word-inner.is-accent {
  position: relative;
  color: var(--vhm-blue);
}

.vhm-accent-underline {
  position: absolute;
  left: -1px;
  right: -1px;
  bottom: -0.06em;
  width: calc(100% + 2px);
  height: 0.26em;
  pointer-events: none;
}
```

#### Scene 5: Philosophy Grid & Active Card Highlight
```css
.vhm-philosophy-grid {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.vhm-stage.is-intro .vhm-philosophy-grid {
  max-width: 820px;
  gap: 20px;
}

.vhm-philosophy-card {
  position: relative;
  border-radius: 18px;
  background: #ffffff;
  border: 1px solid var(--vhm-border);
  box-shadow: 0 12px 28px rgba(16, 28, 48, 0.055);
  padding: 22px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
}

.vhm-philosophy-card.is-active {
  background: linear-gradient(160deg, #ffffff 0%, #eff6ff 100%);
  border-color: rgba(7, 91, 185, 0.58);
  box-shadow:
    0 18px 36px rgba(7, 91, 185, 0.14),
    0 0 0 3px rgba(7, 91, 185, 0.12);
}

.vhm-philosophy-ripple {
  position: absolute;
  inset: -1px;
  border-radius: 18px;
  border: 2px solid rgba(7, 91, 185, 0.45);
  pointer-events: none;
}
```

### Phase 2 Handoff: Staggered Navbar & 2-Column Settled Grid
```css
.vhm-header-reveal {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 78px;
  z-index: 90;
  pointer-events: none;
}

@keyframes vhmNavItemIn {
  0% { opacity: 0; transform: translate3d(0, -10px, 0); }
  100% { opacity: 1; transform: translate3d(0, 0, 0); }
}

.vhm-header-reveal.is-stagger-revealing .brand,
.vhm-header-reveal.is-stagger-revealing .navigation > *:not(.mobile-menu-footer),
.vhm-header-reveal.is-stagger-revealing .header-actions > * {
  opacity: 0;
  animation: vhmNavItemIn 0.46s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  will-change: transform, opacity;
}

/* Settled 2-column grid (45% left copy / 55% right docked stage) */
.vhm-container {
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 36px;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(0, 0.45fr) minmax(0, 0.55fr);
  gap: 52px;
  align-items: center;
}

.vhm-content.is-gliding > * {
  will-change: transform;
}
```

### Mobile & Reduced Motion Overrides
- **`@media (max-width: 880px)`**: `.vhm-container` collapses to `1fr` single-column.
- **`@media (max-width: 540px)`**: Intro padding shrinks (`68px 20px 40px`), `.vhm-philosophy-grid` switches from 3 columns to `1fr` horizontal-row cards (`flex-direction: row; text-align: left;`), and font sizes clamp down cleanly using 3-class specificity (`.vhm-stage.is-intro .vhm-*`).
- **`@media (prefers-reduced-motion: reduce)`**: Disables `.vhm-search-caret` CSS blink animation, and `useReducedMotion()` bypasses Phase 1 straight to Phase 2.

---

## 7. Key Engineering Techniques (Phase 1 → Phase 2 Handoff)

If you give this document to another AI agent, emphasize these 4 implementation details that make the animation feel native at 60–120fps:

1. **Zero-Reflow Center-to-Left Text Glide (`useCenterShiftX`)**:
   - Instead of Motion's `layout` FLIP (which can distort font sizes/wrapping between centered and left-aligned containers), `HeroContent` marks 4 items with `data-glide-item="0..3"` (`eyebrow`, `h1`, `description`, `cta-row`).
   - On Phase 2 mount, `useLayoutEffect` calculates `Math.round(window.innerWidth / 2 - (rect.left + rect.width / 2))` for each element, sets that as `initial={{ x: delta }}`, and animates `x -> 0` with staggered delays (`0s`, `0.08s`, `0.16s`, `0.24s`).
2. **Staggered Stage Entry (`240ms` Delay)**:
   - `mountStage` waits `240ms` after `introComplete` becomes `true` before mounting the right-side looping `HeroMotionStage`, ensuring frame 1 of the sentence-by-sentence glide has zero competition.
3. **Decoupled Outer/Inner Transforms on Floating Cards**:
   - In `ConversationBubble`, the outer `motion.div` animates entry/exit (`x`, `y`, `scale`, `opacity`), while the inner `motion.div` applies `style={{ y: floatY }}` from `elapsedMV`. Separating them prevents conflicting transform targets.
4. **GPU-Only Properties**:
   - Every scene animates strictly `transform` (`x`, `y`, `scale`, `scaleX`, `scaleY`), `opacity`, and SVG `pathLength`. Avoid animating CSS `filter: blur()` or `width`/`height` during scene playback (blur is only applied on hover in the static docked stage).

---

## 8. File Map (Reference in This Repository)

- [HeroSection.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/HeroSection.tsx) — Phase 1/2 state machine, `IntroCornerControls`, `vhm-intro-active` body toggle, navbar stagger trigger.
- [HeroContent.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/HeroContent.tsx) — Hero copy + `useCenterShiftX` GPU glide.
- [HeroMotionStage.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/HeroMotionStage.tsx) — Viewport/hover wrapper, intro progress bar, hover CTA overlay.
- [MotionTimeline.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/MotionTimeline.tsx) — Background theme crossfade, architectural grid, scene switcher.
- [useMotionTimeline.ts](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/hooks/useMotionTimeline.ts) — `requestAnimationFrame` + `MotionValue` master clock.
- [usePageVisibility.ts](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/hooks/usePageVisibility.ts) — `visibilitychange` hook.
- [motion.config.ts](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/motion.config.ts) — Scene timings, copy, easing curves, typing schedule generator.
- [motion.types.ts](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/motion.types.ts) — TypeScript interfaces.
- Scenes: [SearchScene.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/scenes/SearchScene.tsx), [StruggleScene.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/scenes/StruggleScene.tsx), [ProgramsScene.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/scenes/ProgramsScene.tsx), [BrandRevealScene.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/scenes/BrandRevealScene.tsx).
- Elements: [AnimatedSearchInput.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/elements/AnimatedSearchInput.tsx), [ConversationBubble.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/elements/ConversationBubble.tsx), [VoiceWaveform.tsx](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/motion/elements/VoiceWaveform.tsx).
- Styles: [hero.css](file:///Users/syedabbasmuttaqizaidi/Desktop/development/VERBORA-TanStack-Source/src/components/hero/hero.css).

---

## 9. Prompt Template for Another AI Agent

You can copy and customize this prompt alongside `intro_animation.md` in a new project:

> "Build a 2-phase full-screen hero intro animation following the architecture, timeline engine, HTML structure, CSS tokens, and `motion/react` patterns documented in `intro_animation.md`.
> - Stack: React + TypeScript + `motion` (`motion/react`) + `lucide-react`.
> - Replace the brand copy, color CSS variables (`--vhm-*`), and the 6 scenes (`SCENES` array) with our new product story: [describe your 5–6 scenes, colors, headline, and CTAs].
> - Keep the single `requestAnimationFrame` `MotionValue` clock (`useMotionTimeline`), `Skip` + top-right hamburger controls, 2px bottom progress bar, `prefers-reduced-motion` bypass, and the zero-reflow `useCenterShiftX` center-to-left handoff into the 2-column hero + staggered navbar."
