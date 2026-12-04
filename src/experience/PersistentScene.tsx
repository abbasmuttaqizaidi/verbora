import { Component, ReactNode, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { EXPERIENCE_TOKENS } from './designTokens'
import { VoiceSculpture } from './VoiceSculpture'
import { ExperienceFallback } from './ExperienceFallback'

interface PersistentSceneProps {
  scrollProgressRef: React.MutableRefObject<number>
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
  reducedMotion: boolean
  isMobile: boolean
  isLowPower: boolean
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    )
  } catch {
    return false
  }
}

/**
 * Single persistent fixed React Three Fiber canvas spanning all chapters.
 * Never blocks pointer scrolling or HTML interactions (`pointerEvents: 'none'`).
 */
export function PersistentScene({
  scrollProgressRef,
  pointerRef,
  reducedMotion,
  isMobile,
  isLowPower,
}: PersistentSceneProps) {
  const [webglSupported, setWebglSupported] = useState<boolean>(true)
  const useLightQuality = isMobile || isLowPower

  useEffect(() => {
    setWebglSupported(detectWebGLSupport())
  }, [])

  if (!webglSupported) {
    return <ExperienceFallback reason="no-webgl" />
  }

  return (
    <SceneErrorBoundary fallback={<ExperienceFallback reason="no-webgl" />}>
      <div className="exp-canvas-layer" aria-hidden="true">
        <Canvas
          shadows={!useLightQuality}
          dpr={useLightQuality ? [1, 1.25] : [1, 1.75]}
          camera={{ position: [0.04, 0.12, 6.2], fov: 40, near: 0.1, far: 40 }}
          gl={{
            antialias: !isLowPower,
            alpha: false,
            powerPreference: useLightQuality ? 'default' : 'high-performance',
          }}
        >
          <color attach="background" args={[EXPERIENCE_TOKENS.colors.bgCanvas]} />
          <fog attach="fog" args={[EXPERIENCE_TOKENS.colors.bgCanvas, 9.8, 21]} />

          {/* Soft Studio Lighting */}
          <ambientLight intensity={0.72} color="#fffdf9" />
          <hemisphereLight args={['#ffffff', '#dfd8cb', 0.88]} />
          <directionalLight
            position={[5.5, 6.8, 5.5]}
            intensity={1.34}
            color="#fffaf0"
            castShadow={!useLightQuality}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-5, 2.5, -2.5]} intensity={0.46} color="#dce7f7" />

          {/* Procedural Studio Reflections (zero external HDR network fetches) */}
          <Environment resolution={useLightQuality ? 128 : 256}>
            <group rotation={[-Math.PI / 4, 0, 0]}>
              <Lightformer
                form="rect"
                intensity={2.1}
                color="#fffcf5"
                scale={[8, 4, 1]}
                position={[4, 4, 4]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.25}
                color="#e5eef9"
                scale={[6, 5, 1]}
                position={[-5, 2, 2]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="ring"
                intensity={0.85}
                color="#f7efe2"
                scale={5}
                position={[0, -3, 2]}
                rotation={[-Math.PI / 2, 0, 0]}
              />
            </group>
          </Environment>

          <VoiceSculpture
            scrollProgressRef={scrollProgressRef}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            useLightQuality={useLightQuality}
          />

          {!useLightQuality && (
            <ContactShadows
              position={[0, -1.82, -0.25]}
              opacity={0.15}
              scale={12}
              blur={2.6}
              far={4.5}
              color="#352f26"
            />
          )}
        </Canvas>
      </div>
    </SceneErrorBoundary>
  )
}
