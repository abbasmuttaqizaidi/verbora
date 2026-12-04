import { useEffect, useRef } from 'react'

interface Hero3DBackdropProps {
  /** Shared pointer coordinates updated via CSS vars on parent `.hero` */
  containerRef: React.RefObject<HTMLElement | null>
}

interface FloatingParticle3D {
  bx: number
  by: number
  bz: number
  phase: number
  size: number
  hue: 'cyan' | 'blue' | 'ice'
}

/**
 * Interactive 3D Hero Backdrop replacing the front-page background video:
 * - Real-time 3D perspective canvas: rotating wireframe communication globe,
 *   3 layered 3D voice-wave ribbons, and depth-sorted luminous bokeh particles
 * - Interactive cursor 3D spotlight + synchronized CSS 3D orbital rings & floor grid
 * - Smooth rAF pointer parallax + reduced-motion support
 */
export function Hero3DBackdrop({ containerRef }: Hero3DBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const heroEl = containerRef.current
    if (!canvas || !heroEl) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0

    // Normalized [-1, 1] pointer coords + spotlight percent [0, 100]
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let targetSpotX = 68
    let targetSpotY = 42
    let currentSpotX = 68
    let currentSpotY = 42

    const isNarrow = window.innerWidth < 768

    // Ambient 3D depth particles (foreground bokeh + background stars)
    const particleCount = isNarrow ? 42 : 76
    const particles: FloatingParticle3D[] = []
    for (let i = 0; i < particleCount; i++) {
      const seed = (i * 137.508) % 360
      const rad = (seed * Math.PI) / 180
      const spreadX = ((i * 73) % 100) / 100 - 0.5
      const spreadY = ((i * 41) % 100) / 100 - 0.5
      const spreadZ = ((i * 29) % 100) / 100
      particles.push({
        bx: spreadX * 1250,
        by: spreadY * 580,
        bz: -120 + spreadZ * 780,
        phase: rad,
        size: i % 5 === 0 ? 3.4 : i % 2 === 0 ? 2.1 : 1.4,
        hue: i % 4 === 0 ? 'ice' : i % 2 === 0 ? 'cyan' : 'blue',
      })
    }

    const resize = () => {
      const rect = heroEl.getBoundingClientRect()
      width = Math.max(320, Math.floor(rect.width))
      height = Math.max(320, Math.floor(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    resizeObserver?.observe(heroEl)
    window.addEventListener('resize', resize, { passive: true })

    const onPointerMove = (e: PointerEvent) => {
      const rect = heroEl.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const rx = (e.clientX - rect.left) / rect.width
      const ry = (e.clientY - rect.top) / rect.height
      targetX = Math.max(-1, Math.min(1, rx * 2 - 1))
      targetY = Math.max(-1, Math.min(1, ry * 2 - 1))
      targetSpotX = Math.max(0, Math.min(100, rx * 100))
      targetSpotY = Math.max(0, Math.min(100, ry * 100))
    }

    const onPointerLeave = () => {
      targetX = 0
      targetY = 0
      targetSpotX = 68
      targetSpotY = 42
    }

    heroEl.addEventListener('pointermove', onPointerMove, { passive: true })
    heroEl.addEventListener('pointerleave', onPointerLeave, { passive: true })

    const startTime = performance.now()

    const projectPoint = (
      x: number,
      y: number,
      z: number,
      cosY: number,
      sinY: number,
      cosP: number,
      sinP: number,
      focal: number,
      cx: number,
      cy: number,
      camZ = 520
    ) => {
      const x1 = x * cosY - z * sinY
      const z1 = x * sinY + z * cosY
      const y2 = y * cosP - z1 * sinP
      const z2 = y * sinP + z1 * cosP + camZ
      if (z2 <= 40) return null
      const scale = focal / z2
      return {
        x: cx + x1 * scale,
        y: cy + y2 * scale,
        z: z2,
        rawZ: z1,
        scale,
      }
    }

    const renderFrame = (now: number) => {
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001

      currentX += (targetX - currentX) * 0.075
      currentY += (targetY - currentY) * 0.075
      currentSpotX += (targetSpotX - currentSpotX) * 0.08
      currentSpotY += (targetSpotY - currentSpotY) * 0.08

      heroEl.style.setProperty('--hero-px', currentX.toFixed(4))
      heroEl.style.setProperty('--hero-py', currentY.toFixed(4))
      heroEl.style.setProperty('--hero-mx', `${currentSpotX.toFixed(2)}%`)
      heroEl.style.setProperty('--hero-my', `${currentSpotY.toFixed(2)}%`)

      ctx.clearRect(0, 0, width, height)

      const focal = Math.min(width, height) * 0.96

      // ------------------------------------------------------------------
      // 1. 3D Rotating Communication Globe (Right/Center-Right Depth)
      // ------------------------------------------------------------------
      const globeCenterX = width < 980 ? width * 0.5 : width * 0.72
      const globeCenterY = width < 980 ? height * 0.34 : height * 0.48
      const globeRadius = Math.min(width, height) * (isNarrow ? 0.25 : 0.28)
      const globeYaw = elapsed * 0.24 + currentX * 0.38
      const globePitch = 0.28 - currentY * 0.22
      const gCosY = Math.cos(globeYaw)
      const gSinY = Math.sin(globeYaw)
      const gCosP = Math.cos(globePitch)
      const gSinP = Math.sin(globePitch)

      // Latitude rings
      const latCount = 7
      const segs = isNarrow ? 28 : 40
      ctx.lineWidth = 1
      for (let l = 1; l < latCount; l++) {
        const lat = (l / latCount - 0.5) * Math.PI
        const r = Math.cos(lat) * globeRadius
        const y = Math.sin(lat) * globeRadius
        for (let s = 0; s < segs; s++) {
          const a0 = (s / segs) * Math.PI * 2
          const a1 = ((s + 1) / segs) * Math.PI * 2
          const p0 = projectPoint(
            Math.cos(a0) * r,
            y,
            Math.sin(a0) * r,
            gCosY,
            gSinY,
            gCosP,
            gSinP,
            focal,
            globeCenterX,
            globeCenterY,
            560
          )
          const p1 = projectPoint(
            Math.cos(a1) * r,
            y,
            Math.sin(a1) * r,
            gCosY,
            gSinY,
            gCosP,
            gSinP,
            focal,
            globeCenterX,
            globeCenterY,
            560
          )
          if (!p0 || !p1) continue
          const isFront = (p0.rawZ + p1.rawZ) * 0.5 < 0
          const alpha = isFront ? 0.24 : 0.06
          ctx.strokeStyle =
            l === 3
              ? `rgba(125, 211, 252, ${(alpha * 1.45).toFixed(3)})`
              : `rgba(56, 189, 248, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()
        }
      }

      // Longitude meridians
      const lonCount = isNarrow ? 6 : 10
      for (let m = 0; m < lonCount; m++) {
        const lon = (m / lonCount) * Math.PI
        const cosLon = Math.cos(lon)
        const sinLon = Math.sin(lon)
        for (let s = 0; s < segs; s++) {
          const a0 = (s / segs) * Math.PI * 2
          const a1 = ((s + 1) / segs) * Math.PI * 2
          const p0 = projectPoint(
            Math.cos(a0) * globeRadius * cosLon,
            Math.sin(a0) * globeRadius,
            Math.cos(a0) * globeRadius * sinLon,
            gCosY,
            gSinY,
            gCosP,
            gSinP,
            focal,
            globeCenterX,
            globeCenterY,
            560
          )
          const p1 = projectPoint(
            Math.cos(a1) * globeRadius * cosLon,
            Math.sin(a1) * globeRadius,
            Math.cos(a1) * globeRadius * sinLon,
            gCosY,
            gSinY,
            gCosP,
            gSinP,
            focal,
            globeCenterX,
            globeCenterY,
            560
          )
          if (!p0 || !p1) continue
          const isFront = (p0.rawZ + p1.rawZ) * 0.5 < 0
          const alpha = isFront ? 0.20 : 0.05
          ctx.strokeStyle = `rgba(96, 165, 250, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()
        }
      }

      // Orbiting luminous nodes on globe surface
      const orbitNodes = isNarrow ? 5 : 9
      for (let n = 0; n < orbitNodes; n++) {
        const theta = elapsed * (0.45 + (n % 3) * 0.14) + n * 1.15
        const phi = Math.sin(elapsed * 0.35 + n) * 0.85
        const nx = Math.cos(phi) * Math.cos(theta) * globeRadius * 1.03
        const ny = Math.sin(phi) * globeRadius * 1.03
        const nz = Math.cos(phi) * Math.sin(theta) * globeRadius * 1.03
        const np = projectPoint(
          nx,
          ny,
          nz,
          gCosY,
          gSinY,
          gCosP,
          gSinP,
          focal,
          globeCenterX,
          globeCenterY,
          560
        )
        if (!np || np.rawZ > globeRadius * 0.25) continue
        const r = Math.max(2, 3.2 * np.scale)
        const grad = ctx.createRadialGradient(np.x, np.y, 0, np.x, np.y, r * 4.5)
        grad.addColorStop(0, n % 3 === 0 ? 'rgba(250, 204, 21, 0.95)' : 'rgba(186, 230, 253, 0.95)')
        grad.addColorStop(0.4, n % 3 === 0 ? 'rgba(250, 204, 21, 0.35)' : 'rgba(56, 189, 248, 0.35)')
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(np.x, np.y, r * 4.5, 0, Math.PI * 2)
        ctx.fill()
      }

      // ------------------------------------------------------------------
      // 2. 3 Layered Sweeping 3D Voice-Wave Ribbons
      // ------------------------------------------------------------------
      const waveYaw = currentX * 0.16
      const wavePitch = 0.22 - currentY * 0.12
      const wCosY = Math.cos(waveYaw)
      const wSinY = Math.sin(waveYaw)
      const wCosP = Math.cos(wavePitch)
      const wSinP = Math.sin(wavePitch)
      const ribbonCount = 3
      const waveSteps = isNarrow ? 34 : 56

      for (let r = 0; r < ribbonCount; r++) {
        const ribbonZ = -40 + r * 115
        const ribbonYBase = 125 + r * 26
        const amp = 34 - r * 5
        const freq = 0.0055 + r * 0.0014
        const speed = 1.4 - r * 0.25

        const waveGrad = ctx.createLinearGradient(0, height * 0.45, width, height * 0.85)
        waveGrad.addColorStop(0, `rgba(56, 189, 248, ${(0.08 + r * 0.04).toFixed(2)})`)
        waveGrad.addColorStop(0.5, `rgba(125, 211, 252, ${(0.34 - r * 0.07).toFixed(2)})`)
        waveGrad.addColorStop(1, `rgba(59, 130, 246, ${(0.12 + r * 0.03).toFixed(2)})`)

        ctx.strokeStyle = waveGrad
        ctx.lineWidth = r === 0 ? 1.8 : 1.2
        ctx.beginPath()
        let started = false
        for (let s = 0; s <= waveSteps; s++) {
          const t = s / waveSteps - 0.5
          const wx = t * 1400
          const wy =
            ribbonYBase +
            Math.sin(wx * freq + elapsed * speed + r * 1.1) * amp +
            Math.cos(wx * freq * 1.9 - elapsed * 0.8) * (amp * 0.42)
          const pt = projectPoint(
            wx,
            wy,
            ribbonZ + Math.sin(t * Math.PI * 2 + elapsed * 0.6) * 45,
            wCosY,
            wSinY,
            wCosP,
            wSinP,
            focal,
            width * 0.52,
            height * 0.56,
            520
          )
          if (!pt) continue
          if (!started) {
            ctx.moveTo(pt.x, pt.y)
            started = true
          } else {
            ctx.lineTo(pt.x, pt.y)
          }
        }
        ctx.stroke()
      }

      // ------------------------------------------------------------------
      // 3. Depth-Sorted Luminous 3D Bokeh Particles
      // ------------------------------------------------------------------
      const pYaw = currentX * 0.2 + Math.sin(elapsed * 0.25) * 0.06
      const pPitch = -currentY * 0.14 + Math.cos(elapsed * 0.2) * 0.04
      const pCosY = Math.cos(pYaw)
      const pSinY = Math.sin(pYaw)
      const pCosP = Math.cos(pPitch)
      const pSinP = Math.sin(pPitch)

      const projectedParticles: {
        x: number
        y: number
        z: number
        r: number
        alpha: number
        hue: FloatingParticle3D['hue']
      }[] = []

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        const driftY = Math.sin(elapsed * 0.8 + p.phase) * 18
        const driftX = Math.cos(elapsed * 0.55 + p.phase) * 12
        const pt = projectPoint(
          p.bx + driftX,
          p.by + driftY,
          p.bz,
          pCosY,
          pSinY,
          pCosP,
          pSinP,
          focal,
          width * 0.54,
          height * 0.5,
          500
        )
        if (!pt) continue
        const alpha = Math.max(0.1, Math.min(0.85, 1 - (pt.z - 200) / 1000))
        projectedParticles.push({
          x: pt.x,
          y: pt.y,
          z: pt.z,
          r: Math.max(0.9, p.size * pt.scale),
          alpha,
          hue: p.hue,
        })
      }

      projectedParticles.sort((a, b) => b.z - a.z)
      for (let i = 0; i < projectedParticles.length; i++) {
        const pt = projectedParticles[i]
        if (pt.x < -30 || pt.x > width + 30 || pt.y < -30 || pt.y > height + 30) continue

        if (pt.r > 2.4) {
          const halo = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.r * 3.5)
          halo.addColorStop(0, `rgba(186, 230, 253, ${(pt.alpha * 0.85).toFixed(3)})`)
          halo.addColorStop(0.45, `rgba(56, 189, 248, ${(pt.alpha * 0.25).toFixed(3)})`)
          halo.addColorStop(1, 'rgba(56, 189, 248, 0)')
          ctx.fillStyle = halo
          ctx.beginPath()
          ctx.arc(pt.x, pt.y, pt.r * 3.5, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillStyle =
            pt.hue === 'ice'
              ? `rgba(224, 242, 254, ${pt.alpha.toFixed(3)})`
              : pt.hue === 'cyan'
                ? `rgba(56, 189, 248, ${pt.alpha.toFixed(3)})`
                : `rgba(59, 130, 246, ${(pt.alpha * 0.85).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame)
      }
    }

    rafId = window.requestAnimationFrame(renderFrame)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
      window.removeEventListener('resize', resize)
      heroEl.removeEventListener('pointermove', onPointerMove)
      heroEl.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [containerRef])

  return (
    <div className="hero-3d-stage" aria-hidden="true">
      {/* Deep Atmospheric Gradient Base */}
      <div className="hero-3d-atmosphere" />

      {/* Interactive Cursor 3D Spotlight Aura */}
      <div className="hero-3d-spotlight" />

      {/* Volumetric Glowing Orbs in 3D Depth */}
      <div className="hero-3d-orb hero-3d-orb-primary" />
      <div className="hero-3d-orb hero-3d-orb-secondary" />

      {/* 3D Perspective Receding Horizon Grid */}
      <div className="hero-3d-floor-wrap">
        <div className="hero-3d-floor-grid" />
      </div>

      {/* Real-time 3D Globe + Voice-Wave Ribbons + Depth Bokeh Canvas */}
      <canvas ref={canvasRef} className="hero-3d-canvas" />

      {/* CSS 3D Preserve-3D Gyroscopic Orbital Rings (Right-Side Depth Accent) */}
      <div className="hero-3d-gyro-scene">
        <div className="hero-3d-gyro-core" />
        <div className="hero-3d-ring hero-3d-ring-1" />
        <div className="hero-3d-ring hero-3d-ring-2" />
        <div className="hero-3d-ring hero-3d-ring-3" />
      </div>

      {/* Floating 3D Glassmorphic Depth Shards */}
      <div className="hero-3d-prism hero-3d-prism-1" />
      <div className="hero-3d-prism hero-3d-prism-2" />

      {/* Readability Vignette so Hero Text & Navbar remain crisp */}
      <div className="hero-3d-vignette" />
    </div>
  )
}
