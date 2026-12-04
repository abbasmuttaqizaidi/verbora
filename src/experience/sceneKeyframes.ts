export interface SculptureKeyframe {
  progress: number
  /** World-space position of the entire voice sculpture */
  position: [number, number, number]
  /** World-space Euler rotation (radians) */
  rotation: [number, number, number]
  scale: number
  /** Camera position [x, y, z] for subtle spatial perspective shift */
  cameraPos: [number, number, number]
  /** Camera lookAt target [x, y, z] */
  cameraTarget: [number, number, number]
  /** Horizontal span of the 28 sculptural segments */
  spread: number
  /** Depth curvature along Z creating a 3D sculptural arc */
  arcDepth: number
  /** Vertical harmonic wave amplitude */
  waveAmp: number
  /** Harmonic frequency */
  waveFreq: number
  /** Twist across individual rods */
  twist: number
  /** 0 = poised balanced clarity, 1 = scattered hesitant irregularity */
  irregularity: number
  /** Height expansion factor */
  heightScale: number
  /** Radial halo opening (0 = linear harmonic arc, 1 = cradling gallery frame) */
  haloOpening: number
}

/**
 * Scroll-linked spatial choreography keyframes for the 3-Chapter Prototype:
 * 0.00–0.28 : Chapter 01 (Home) — Prominent right/central-right expressive sculpture
 * 0.28–0.42 : Curved cross-viewport glide into Chapter 02 (About Us)
 * 0.42–0.64 : Chapter 02 (About Us) — Left-aligned; transforms from hesitation (0.40) to balanced clarity (0.62)
 * 0.64–0.84 : Sweeps into deeper gallery arc framing the Trainer portrait on the right
 * 0.84–1.00 : Chapter 03 (Trainer) — Architectural halo framing Master Coach & grounded finale
 */
export const SCENE_KEYFRAMES: SculptureKeyframe[] = [
  {
    progress: 0.0,
    position: [1.54, 0.1, 0.24],
    rotation: [0.15, -0.46, 0.05],
    scale: 1.06,
    cameraPos: [0.04, 0.12, 6.2],
    cameraTarget: [0.12, 0.0, -0.15],
    spread: 2.82,
    arcDepth: 0.74,
    waveAmp: 0.42,
    waveFreq: 1.38,
    twist: 0.54,
    irregularity: 0.14,
    heightScale: 1.05,
    haloOpening: 0.08,
  },
  {
    progress: 0.24,
    // Curved diagonal arc sweeping forward through center as Home transitions out
    position: [0.22, 0.3, 0.68],
    rotation: [0.24, 0.44, -0.05],
    scale: 0.98,
    cameraPos: [0.0, 0.18, 5.9],
    cameraTarget: [0.0, 0.04, -0.1],
    spread: 3.12,
    arcDepth: 1.04,
    waveAmp: 0.36,
    waveFreq: 1.65,
    twist: 0.92,
    irregularity: 0.46,
    heightScale: 0.98,
    haloOpening: 0.16,
  },
  {
    progress: 0.4,
    // Chapter 02 Entry (About Us): Left side, fragmented hesitant formation
    position: [-1.58, 0.08, -0.16],
    rotation: [0.2, 1.46, -0.06],
    scale: 1.0,
    cameraPos: [-0.2, 0.1, 6.28],
    cameraTarget: [-0.14, 0.0, -0.2],
    spread: 2.94,
    arcDepth: 0.92,
    waveAmp: 0.38,
    waveFreq: 2.15,
    twist: 1.18,
    irregularity: 0.88,
    heightScale: 0.96,
    haloOpening: 0.05,
  },
  {
    progress: 0.6,
    // Chapter 02 Settled (About Us): Left side, reorganized into poised, balanced clarity
    position: [-1.52, 0.06, -0.06],
    rotation: [0.12, 2.34, 0.02],
    scale: 1.02,
    cameraPos: [-0.16, 0.08, 6.18],
    cameraTarget: [-0.12, 0.0, -0.2],
    spread: 2.66,
    arcDepth: 0.5,
    waveAmp: 0.26,
    waveFreq: 2.0,
    twist: 0.3,
    irregularity: 0.0,
    heightScale: 1.0,
    haloOpening: 0.0,
  },
  {
    progress: 0.74,
    // Sweeping curved arc behind content toward Trainer stage
    position: [-0.12, 0.22, -1.06],
    rotation: [0.18, 3.06, 0.04],
    scale: 1.04,
    cameraPos: [0.06, 0.12, 6.45],
    cameraTarget: [0.06, 0.02, -0.35],
    spread: 3.24,
    arcDepth: 1.02,
    waveAmp: 0.32,
    waveFreq: 1.85,
    twist: 0.52,
    irregularity: 0.0,
    heightScale: 1.04,
    haloOpening: 0.48,
  },
  {
    progress: 0.86,
    // Chapter 03 (Trainer): Architectural halo cradling right-side Trainer portrait at deeper Z
    position: [1.08, 0.16, -1.2],
    rotation: [0.14, 3.68, -0.03],
    scale: 1.02,
    cameraPos: [0.14, 0.1, 6.34],
    cameraTarget: [0.12, 0.02, -0.4],
    spread: 2.98,
    arcDepth: 0.96,
    waveAmp: 0.3,
    waveFreq: 1.8,
    twist: 0.44,
    irregularity: 0.0,
    heightScale: 1.06,
    haloOpening: 0.72,
  },
  {
    progress: 1.0,
    // Chapter 03 Finale: Grounded, balanced sculptural composure alongside Trainer story & CTA
    position: [0.36, 0.08, -0.82],
    rotation: [0.12, 4.32, 0.0],
    scale: 0.96,
    cameraPos: [0.04, 0.08, 6.24],
    cameraTarget: [0.04, 0.0, -0.3],
    spread: 2.52,
    arcDepth: 0.62,
    waveAmp: 0.25,
    waveFreq: 1.92,
    twist: 0.28,
    irregularity: 0.0,
    heightScale: 0.98,
    haloOpening: 0.22,
  },
]

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

function smoothstep(t: number): number {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/**
 * Catmull-Rom spline interpolation for scalar values across 4 control points,
 * producing genuinely curved spatial trajectories between chapters.
 */
function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t
  const t3 = t2 * t
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  )
}

function catmullRomVec3(
  v0: [number, number, number],
  v1: [number, number, number],
  v2: [number, number, number],
  v3: [number, number, number],
  t: number
): [number, number, number] {
  return [
    catmullRom(v0[0], v1[0], v2[0], v3[0], t),
    catmullRom(v0[1], v1[1], v2[1], v3[1], t),
    catmullRom(v0[2], v1[2], v2[2], v3[2], t),
  ]
}

/**
 * Continuously interpolates between chapter keyframes using smooth curved splines
 * and adapts spatial offsets gracefully for smaller viewports.
 */
export function evaluateSculptureState(
  rawProgress: number,
  isMobile: boolean
): Omit<SculptureKeyframe, 'progress'> {
  const p = clamp01(rawProgress)

  let idx = 0
  while (idx < SCENE_KEYFRAMES.length - 2 && p > SCENE_KEYFRAMES[idx + 1].progress) {
    idx++
  }

  const prev = SCENE_KEYFRAMES[Math.max(0, idx - 1)]
  const from = SCENE_KEYFRAMES[idx]
  const to = SCENE_KEYFRAMES[idx + 1]
  const next = SCENE_KEYFRAMES[Math.min(SCENE_KEYFRAMES.length - 1, idx + 2)]

  const span = Math.max(0.0001, to.progress - from.progress)
  const rawT = clamp01((p - from.progress) / span)
  const easedT = smoothstep(rawT)

  // Spline-smoothed spatial trajectory for position and camera motion
  const pos = catmullRomVec3(prev.position, from.position, to.position, next.position, rawT)
  const cam = catmullRomVec3(prev.cameraPos, from.cameraPos, to.cameraPos, next.cameraPos, rawT)
  const target = catmullRomVec3(
    prev.cameraTarget,
    from.cameraTarget,
    to.cameraTarget,
    next.cameraTarget,
    rawT
  )
  const rot: [number, number, number] = [
    lerp(from.rotation[0], to.rotation[0], easedT),
    lerp(from.rotation[1], to.rotation[1], easedT),
    lerp(from.rotation[2], to.rotation[2], easedT),
  ]
  const scale = lerp(from.scale, to.scale, easedT)

  // Responsive spatial adaptation on narrow viewports so sculpture sits cleanly in mobile upper stage
  const mobilePos: [number, number, number] = isMobile
    ? [pos[0] * 0.24, pos[1] + 0.72, pos[2] - 0.55]
    : pos
  const mobileCam: [number, number, number] = isMobile
    ? [cam[0] * 0.3, cam[1] + 0.14, cam[2] + 1.45]
    : cam

  return {
    position: mobilePos,
    rotation: rot,
    scale: isMobile ? scale * 0.8 : scale,
    cameraPos: mobileCam,
    cameraTarget: isMobile ? [0, 0.18, -0.2] : target,
    spread: lerp(from.spread, to.spread, easedT),
    arcDepth: lerp(from.arcDepth, to.arcDepth, easedT),
    waveAmp: lerp(from.waveAmp, to.waveAmp, easedT),
    waveFreq: lerp(from.waveFreq, to.waveFreq, easedT),
    twist: lerp(from.twist, to.twist, easedT),
    irregularity: lerp(from.irregularity, to.irregularity, easedT),
    heightScale: lerp(from.heightScale, to.heightScale, easedT),
    haloOpening: lerp(from.haloOpening, to.haloOpening, easedT),
  }
}

/**
 * Computes individual sculptural rod transform in local sculpture space.
 * Combines organic waveform geometry, hesitation dispersion, and portrait halo framing.
 */
export function evaluateSegmentTransform(
  index: number,
  total: number,
  state: Omit<SculptureKeyframe, 'progress'>,
  elapsed: number,
  reducedMotion: boolean
): {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: [number, number, number]
} {
  const t = total > 1 ? index / (total - 1) : 0.5 // [0, 1]
  const centered = t - 0.5 // [-0.5, 0.5]
  const env = Math.sin(t * Math.PI) // Natural tapered envelope [0 .. 1 .. 0]

  // Deterministic pseudo-random offsets representing early hesitation
  const jitterSeed = Math.sin(index * 12.9898) * 43758.5453
  const jitter = (jitterSeed - Math.floor(jitterSeed)) * 2 - 1 // [-1, 1]
  const jitterAltSeed = Math.cos(index * 78.233) * 19341.123
  const jitterAlt = (jitterAltSeed - Math.floor(jitterAltSeed)) * 2 - 1
  const jitterY = jitterAlt * state.irregularity * 0.42
  const jitterX = jitter * state.irregularity * 0.14

  const ambientBreath = reducedMotion ? 0 : Math.sin(elapsed * 1.1 + index * 0.3) * 0.042

  // Sculptural halo lift pushes center segments slightly back & apart during Trainer framing
  const centerProx = Math.exp(-Math.pow(centered * 3.1, 2))
  const haloLiftY = centerProx * state.haloOpening * 0.24
  const haloRecessZ = -centerProx * state.haloOpening * 0.56

  // 3D curved spatial waveform arc
  const x = centered * state.spread + jitterX
  const z =
    Math.cos(centered * Math.PI * 1.15) * state.arcDepth -
    state.arcDepth * 0.45 +
    haloRecessZ +
    jitter * state.irregularity * 0.34
  const y =
    Math.sin(centered * Math.PI * state.waveFreq + elapsed * (reducedMotion ? 0 : 0.42)) *
      state.waveAmp *
      env +
    haloLiftY +
    jitterY +
    ambientBreath

  // Individual rod sculptural tilt & organic twist
  const rx = centered * state.twist * 0.68 + jitter * state.irregularity * 0.46
  const ry = centered * 0.58 + Math.sin(t * Math.PI * 2) * 0.22 + jitterAlt * state.irregularity * 0.28
  const rz =
    centered * 0.28 +
    jitter * state.irregularity * 0.36 +
    (reducedMotion ? 0 : Math.cos(elapsed * 0.85 + index * 0.24) * 0.035)

  // Sculptural capsule height modulation (expressive organic profile, softened in halo mode)
  const harmonicProfile =
    0.36 +
    0.7 * Math.pow(env, 0.78) +
    0.16 * Math.abs(Math.sin(t * Math.PI * 2.5))
  const haloTaper = 1 - centerProx * state.haloOpening * 0.24
  const sy = harmonicProfile * state.heightScale * haloTaper
  const sxz = 0.92 + 0.18 * env

  return {
    position: [x, y, z],
    rotation: [rx, ry, rz],
    scale: [sxz, sy, sxz],
  }
}
