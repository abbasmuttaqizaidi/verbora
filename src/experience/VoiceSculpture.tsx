import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EXPERIENCE_TOKENS } from './designTokens'
import { evaluateSculptureState, evaluateSegmentTransform } from './sceneKeyframes'

interface VoiceSculptureProps {
  scrollProgressRef: React.MutableRefObject<number>
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
  reducedMotion: boolean
  isMobile: boolean
  useLightQuality: boolean
}

const DESKTOP_SEGMENT_COUNT = EXPERIENCE_TOKENS.sculpture.segmentCount
const MOBILE_SEGMENT_COUNT = 16

/**
 * Signature 3D Voice Sculpture:
 * 28 individually transformable rounded matte-ceramic rods arranged into an organic
 * harmonic waveform around a delicate brushed-stone acoustic spine.
 * Continuously driven by scrollProgressRef in `useFrame` without React re-renders.
 */
export function VoiceSculpture({
  scrollProgressRef,
  pointerRef,
  reducedMotion,
  isMobile,
  useLightQuality,
}: VoiceSculptureProps) {
  const rootGroupRef = useRef<THREE.Group | null>(null)
  const spineRef = useRef<THREE.Mesh | null>(null)
  const meshRefs = useRef<(THREE.Mesh | null)[]>([])
  const smoothedProgressRef = useRef(scrollProgressRef.current)
  const { size } = useThree()
  const activeCount = isMobile || useLightQuality ? MOBILE_SEGMENT_COUNT : DESKTOP_SEGMENT_COUNT

  // Shared 3D geometry & physically-based materials
  const resources = useMemo(() => {
    const capsuleGeo = new THREE.CapsuleGeometry(0.056, 1.06, 16, 28)
    const spineGeo = new THREE.TorusGeometry(1.42, 0.011, 12, 96, Math.PI * 0.92)

    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: EXPERIENCE_TOKENS.sculpture.ceramicColor,
      roughness: EXPERIENCE_TOKENS.sculpture.ceramicRoughness,
      metalness: 0.02,
      clearcoat: EXPERIENCE_TOKENS.sculpture.ceramicClearcoat,
      clearcoatRoughness: 0.38,
      reflectivity: 0.5,
      envMapIntensity: 0.92,
    })

    const warmStoneMat = new THREE.MeshPhysicalMaterial({
      color: EXPERIENCE_TOKENS.sculpture.ceramicWarmColor,
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.14,
      clearcoatRoughness: 0.42,
      reflectivity: 0.45,
      envMapIntensity: 0.88,
    })

    const cobaltAccentMat = new THREE.MeshPhysicalMaterial({
      color: EXPERIENCE_TOKENS.sculpture.accentColor,
      roughness: 0.3,
      metalness: 0.12,
      clearcoat: 0.38,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.02,
    })

    const bronzeAccentMat = new THREE.MeshPhysicalMaterial({
      color: EXPERIENCE_TOKENS.sculpture.bronzeColor,
      roughness: 0.28,
      metalness: 0.64,
      clearcoat: 0.28,
      envMapIntensity: 1.12,
    })

    const spineMat = new THREE.MeshPhysicalMaterial({
      color: EXPERIENCE_TOKENS.sculpture.spineColor,
      roughness: 0.44,
      metalness: 0.24,
      transparent: true,
      opacity: 0.68,
    })

    return {
      capsuleGeo,
      spineGeo,
      ceramicMat,
      warmStoneMat,
      cobaltAccentMat,
      bronzeAccentMat,
      spineMat,
    }
  }, [])

  useEffect(() => {
    return () => {
      resources.capsuleGeo.dispose()
      resources.spineGeo.dispose()
      resources.ceramicMat.dispose()
      resources.warmStoneMat.dispose()
      resources.cobaltAccentMat.dispose()
      resources.bronzeAccentMat.dispose()
      resources.spineMat.dispose()
    }
  }, [resources])

  useFrame((state, delta) => {
    const root = rootGroupRef.current
    if (!root) return

    const dt = Math.min(delta, 0.05)
    const lerpFactor = reducedMotion ? 1 : 1 - Math.exp(-dt * 9.5)
    smoothedProgressRef.current +=
      (scrollProgressRef.current - smoothedProgressRef.current) * lerpFactor

    const isNarrowViewport = isMobile || size.width < 900
    const kf = evaluateSculptureState(smoothedProgressRef.current, isNarrowViewport)
    const elapsed = state.clock.getElapsedTime()

    // Subtle pointer tilt without disturbing scroll position (disabled on touch/mobile)
    const ptrX = reducedMotion || isNarrowViewport ? 0 : pointerRef.current.x
    const ptrY = reducedMotion || isNarrowViewport ? 0 : pointerRef.current.y

    root.position.set(kf.position[0], kf.position[1], kf.position[2])
    root.rotation.set(
      kf.rotation[0] + ptrY * -0.05,
      kf.rotation[1] + ptrX * 0.09,
      kf.rotation[2]
    )
    root.scale.setScalar(kf.scale)

    if (spineRef.current) {
      const spineScale = kf.spread / 2.82
      spineRef.current.scale.set(spineScale, 1, 0.8 + kf.arcDepth * 0.35)
    }

    // Smooth camera perspective drift coupled to chapter composition
    state.camera.position.set(
      kf.cameraPos[0] + ptrX * 0.1,
      kf.cameraPos[1] + ptrY * -0.07,
      kf.cameraPos[2]
    )
    state.camera.lookAt(kf.cameraTarget[0], kf.cameraTarget[1], kf.cameraTarget[2])

    // Update each active sculptural ceramic rod individually
    const widthBoost = activeCount === MOBILE_SEGMENT_COUNT ? 1.18 : 1
    for (let i = 0; i < activeCount; i++) {
      const mesh = meshRefs.current[i]
      if (!mesh) continue
      const seg = evaluateSegmentTransform(i, activeCount, kf, elapsed, reducedMotion)
      mesh.position.set(seg.position[0], seg.position[1], seg.position[2])
      mesh.rotation.set(seg.rotation[0], seg.rotation[1], seg.rotation[2])
      mesh.scale.set(seg.scale[0] * widthBoost, seg.scale[1], seg.scale[2] * widthBoost)
    }
  })

  const segmentIndices = useMemo(
    () => Array.from({ length: activeCount }, (_, i) => i),
    [activeCount]
  )

  return (
    <group ref={rootGroupRef}>
      {/* Delicate sculptural acoustic spine tying the segments together */}
      <mesh
        ref={spineRef}
        geometry={resources.spineGeo}
        material={resources.spineMat}
        position={[0, -0.06, -0.18]}
        rotation={[Math.PI * 0.52, 0.08, Math.PI * 0.04]}
      />

      {segmentIndices.map(idx => {
        const isCobaltAccent =
          activeCount === MOBILE_SEGMENT_COUNT
            ? idx === 7 || idx === 8
            : idx === 12 || idx === 13 || idx === 14 || idx === 15
        const isBronzeAccent =
          activeCount === MOBILE_SEGMENT_COUNT ? idx === 4 || idx === 11 : idx === 7 || idx === 20
        const material = isCobaltAccent
          ? resources.cobaltAccentMat
          : isBronzeAccent
            ? resources.bronzeAccentMat
            : idx % 2 === 0
              ? resources.ceramicMat
              : resources.warmStoneMat

        return (
          <mesh
            key={idx}
            ref={el => {
              meshRefs.current[idx] = el
            }}
            geometry={resources.capsuleGeo}
            material={material}
            castShadow={!useLightQuality}
            receiveShadow={!useLightQuality}
          />
        )
      })}
    </group>
  )
}
