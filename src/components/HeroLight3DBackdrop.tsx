import { useEffect, useRef } from 'react'

interface HeroLight3DBackdropProps {
  containerRef: React.RefObject<HTMLElement | null>
}

interface Node3D {
  bx: number
  by: number
  bz: number
  phase: number
  size: number
}

/**
 * Crisp Light-Theme 3D Spatial Backdrop for Home V2 Hero:
 * - Real-time 3D perspective canvas rendering a rotating royal-blue wireframe globe,
 *   3D sweeping voice-wave ribbons, and depth-sorted luminous nodes
 * - Synchronized CSS preserve-3d orbital rings, perspective grid & floating glass prisms
 * - Smooth rAF mouse-tracking parallax + reduced-motion fallback
 */
export function HeroLight3DBackdrop({ containerRef }: HeroLight3DBackdropProps) {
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

    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0

    const isNarrow = window.innerWidth < 768

    // Floating 3D depth nodes
    const nodeCount = isNarrow ? 30 : 54
    const nodes: Node3D[] = []
    for (let i = 0; i < nodeCount; i++) {
      const spreadX = ((i * 73) % 100) / 100 - 0.5
      const spreadY = ((i * 41) % 100) / 100 - 0.5
      const spreadZ = ((i * 29) % 100) / 100
      nodes.push({
        bx: spreadX * 1180,
        by: spreadY * 540,
        bz: -100 + spreadZ * 720,
        phase: (i * 137.5 * Math.PI) / 180,
        size: i % 4 === 0 ? 3.4 : 2.1,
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
    }

    const onPointerLeave = () => {
      targetX = 0
      targetY = 0
    }

    heroEl.addEventListener('pointermove', onPointerMove, { passive: true })
    heroEl.addEventListener('pointerleave', onPointerLeave, { passive: true })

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
      camZ = 540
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

    const startTime = performance.now()

    const renderFrame = (now: number) => {
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001

      currentX += (targetX - currentX) * 0.08
      currentY += (targetY - currentY) * 0.08

      heroEl.style.setProperty('--hv2-px', currentX.toFixed(4))
      heroEl.style.setProperty('--hv2-py', currentY.toFixed(4))

      ctx.clearRect(0, 0, width, height)

      const focal = Math.min(width, height) * 0.96

      // 1. 3D Rotating Architectural Globe (centered behind right Bento Showcase)
      const globeCx = width < 980 ? width * 0.5 : width * 0.72
      const globeCy = width < 980 ? height * 0.62 : height * 0.49
      const globeR = Math.min(width, height) * (isNarrow ? 0.28 : 0.34)
      const globeYaw = elapsed * 0.26 + currentX * 0.42
      const globePitch = 0.3 - currentY * 0.24
      const gCosY = Math.cos(globeYaw)
      const gSinY = Math.sin(globeYaw)
      const gCosP = Math.cos(globePitch)
      const gSinP = Math.sin(globePitch)

      const latCount = 7
      const segs = isNarrow ? 26 : 38
      ctx.lineWidth = 1.1
      for (let l = 1; l < latCount; l++) {
        const lat = (l / latCount - 0.5) * Math.PI
        const r = Math.cos(lat) * globeR
        const y = Math.sin(lat) * globeR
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
            globeCx,
            globeCy,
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
            globeCx,
            globeCy,
            560
          )
          if (!p0 || !p1) continue
          const isFront = (p0.rawZ + p1.rawZ) * 0.5 < 0
          const alpha = isFront ? 0.26 : 0.08
          ctx.strokeStyle =
            l === 3
              ? `rgba(2, 132, 199, ${(alpha * 1.4).toFixed(3)})`
              : `rgba(37, 99, 235, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()
        }
      }

      const lonCount = isNarrow ? 6 : 10
      for (let m = 0; m < lonCount; m++) {
        const lon = (m / lonCount) * Math.PI
        const cosLon = Math.cos(lon)
        const sinLon = Math.sin(lon)
        for (let s = 0; s < segs; s++) {
          const a0 = (s / segs) * Math.PI * 2
          const a1 = ((s + 1) / segs) * Math.PI * 2
          const p0 = projectPoint(
            Math.cos(a0) * globeR * cosLon,
            Math.sin(a0) * globeR,
            Math.cos(a0) * globeR * sinLon,
            gCosY,
            gSinY,
            gCosP,
            gSinP,
            focal,
            globeCx,
            globeCy,
            560
          )
          const p1 = projectPoint(
            Math.cos(a1) * globeR * cosLon,
            Math.sin(a1) * globeR,
            Math.cos(a1) * globeR * sinLon,
            gCosY,
            gSinY,
            gCosP,
            gSinP,
            focal,
            globeCx,
            globeCy,
            560
          )
          if (!p0 || !p1) continue
          const isFront = (p0.rawZ + p1.rawZ) * 0.5 < 0
          const alpha = isFront ? 0.22 : 0.07
          ctx.strokeStyle = `rgba(14, 165, 233, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()
        }
      }

      // Orbiting 3D glowing spheres on globe equator/meridians
      const orbitCount = isNarrow ? 5 : 8
      for (let n = 0; n < orbitCount; n++) {
        const theta = elapsed * (0.48 + (n % 3) * 0.14) + n * 1.15
        const phi = Math.sin(elapsed * 0.4 + n) * 0.8
        const np = projectPoint(
          Math.cos(phi) * Math.cos(theta) * globeR * 1.04,
          Math.sin(phi) * globeR * 1.04,
          Math.cos(phi) * Math.sin(theta) * globeR * 1.04,
          gCosY,
          gSinY,
          gCosP,
          gSinP,
          focal,
          globeCx,
          globeCy,
          560
        )
        if (!np || np.rawZ > globeR * 0.25) continue
        const r = Math.max(2.5, 3.8 * np.scale)
        const grad = ctx.createRadialGradient(np.x, np.y, 0, np.x, np.y, r * 3.8)
        grad.addColorStop(0, n % 3 === 0 ? 'rgba(245, 158, 11, 0.9)' : 'rgba(2, 132, 199, 0.9)')
        grad.addColorStop(0.45, n % 3 === 0 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.28)')
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(np.x, np.y, r * 3.8, 0, Math.PI * 2)
        ctx.fill()
      }

      // 2. 3 Sweeping 3D Voice-Wave Ribbons across Hero bottom
      const waveYaw = currentX * 0.18
      const wavePitch = 0.22 - currentY * 0.12
      const wCosY = Math.cos(waveYaw)
      const wSinY = Math.sin(waveYaw)
      const wCosP = Math.cos(wavePitch)
      const wSinP = Math.sin(wavePitch)
      const waveSteps = isNarrow ? 30 : 52

      for (let r = 0; r < 3; r++) {
        const ribbonZ = -30 + r * 110
        const ribbonYBase = 140 + r * 26
        const amp = 32 - r * 5
        const freq = 0.0055 + r * 0.0014
        const speed = 1.35 - r * 0.22

        const waveGrad = ctx.createLinearGradient(0, height * 0.45, width, height * 0.9)
        waveGrad.addColorStop(0, `rgba(14, 165, 233, ${(0.12 + r * 0.03).toFixed(2)})`)
        waveGrad.addColorStop(0.5, `rgba(37, 99, 235, ${(0.32 - r * 0.06).toFixed(2)})`)
        waveGrad.addColorStop(1, `rgba(2, 132, 199, ${(0.12 + r * 0.03).toFixed(2)})`)

        ctx.strokeStyle = waveGrad
        ctx.lineWidth = r === 0 ? 2 : 1.35
        ctx.beginPath()
        let started = false
        for (let s = 0; s <= waveSteps; s++) {
          const t = s / waveSteps - 0.5
          const wx = t * 1400
          const wy =
            ribbonYBase +
            Math.sin(wx * freq + elapsed * speed + r * 1.1) * amp +
            Math.cos(wx * freq * 1.8 - elapsed * 0.8) * (amp * 0.4)
          const pt = projectPoint(
            wx,
            wy,
            ribbonZ + Math.sin(t * Math.PI * 2 + elapsed * 0.6) * 42,
            wCosY,
            wSinY,
            wCosP,
            wSinP,
            focal,
            width * 0.54,
            height * 0.58,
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

      // 3. Depth-Sorted Floating Nodes
      const pYaw = currentX * 0.22
      const pPitch = -currentY * 0.14
      const pCosY = Math.cos(pYaw)
      const pSinY = Math.sin(pYaw)
      const pCosP = Math.cos(pPitch)
      const pSinP = Math.sin(pPitch)

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        const pt = projectPoint(
          n.bx + Math.cos(elapsed * 0.6 + n.phase) * 14,
          n.by + Math.sin(elapsed * 0.8 + n.phase) * 18,
          n.bz,
          pCosY,
          pSinY,
          pCosP,
          pSinP,
          focal,
          width * 0.55,
          height * 0.5,
          500
        )
        if (!pt || pt.x < -20 || pt.x > width + 20 || pt.y < -20 || pt.y > height + 20) continue
        const alpha = Math.max(0.12, Math.min(0.45, 1 - (pt.z - 200) / 960))
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(2, 132, 199, ${alpha.toFixed(3)})`
            : `rgba(56, 189, 248, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, Math.max(1.1, n.size * pt.scale), 0, Math.PI * 2)
        ctx.fill()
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
    <div className="hero-v2-3d-stage" aria-hidden="true">
      <div className="hero-v2-aura hero-v2-aura-1" />
      <div className="hero-v2-aura hero-v2-aura-2" />
      <div className="hero-v2-dot-grid" />

      {/* 3D Receding Perspective Horizon Grid */}
      <div className="hero-v2-floor-wrap">
        <div className="hero-v2-floor-grid" />
      </div>

      {/* Real-time 3D Globe + Voice-Wave Ribbons Canvas */}
      <canvas ref={canvasRef} className="hero-v2-canvas" />

      {/* CSS Preserve-3D Orbital Rings Behind Right Showcase */}
      <div className="hero-v2-gyro">
        <div className="hero-v2-ring hero-v2-ring-1" />
        <div className="hero-v2-ring hero-v2-ring-2" />
        <div className="hero-v2-ring hero-v2-ring-3" />
      </div>

      {/* Floating 3D Glass Cubes / Shards */}
      <div className="hero-v2-shard hero-v2-shard-1" />
      <div className="hero-v2-shard hero-v2-shard-2" />
    </div>
  )
}
