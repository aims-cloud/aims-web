import { ContactShadows, Environment } from '@react-three/drei'
import type { QualityTier } from '../../types/rack3d'

interface SceneEnvironmentProps {
  tier: QualityTier
  /** 장면 폭·깊이 — 바닥·그림자 범위 */
  width: number
  depth: number
}

/** 3D 씬 전용 배경색(차콜) — 페이지 테마와 무관(2026-09-22 2차, FR-030 개정) */
export const SCENE_BACKGROUND = '#1b1e24'

/**
 * 조명·환경 (specs/019 FR-030·046, 2026-09-22 2차 — 다크 배경).
 * HDRI 는 셀프호스팅 CC0(Poly Haven studio_small_03 1k), 배경으로 노출하지 않고 반사·IBL 로만 쓴다(FR-038).
 * 어두운 배경에서 검은 장비 실루엣이 묻히지 않도록: 키 라이트(전면 우상) + 프론트 필(정면 낮은 각) + 림 라이트(후면 상단)
 * 3점 구성, 헤미스피어로 바닥 반사광, 바닥은 배경보다 살짝 밝은 매트로 실루엣 경계를 만든다.
 * High: 키 라이트 실시간 그림자 + 접촉 그림자 / Standard: 접촉 그림자만(FR-037).
 */
export default function SceneEnvironment({ tier, width, depth }: SceneEnvironmentProps) {
  const cx = width / 2
  return (
    <>
      <color attach="background" args={[SCENE_BACKGROUND]} />
      <fog attach="fog" args={[SCENE_BACKGROUND, 30, 80]} />
      <Environment files="/3d/hdri/studio_small_03_1k.hdr" background={false} environmentIntensity={0.3} />
      <hemisphereLight args={['#c9d3e0', '#2a2e35', 0.3]} />
      {/* 키 라이트 — 전면 우상단, 그림자 */}
      <directionalLight
        position={[cx + 3.5, 6, 5.5]}
        intensity={tier === 'high' ? 0.8 : 0.7}
        color="#ffffff"
        castShadow={tier === 'high'}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-cx - 3}
        shadow-camera-right={cx + 3}
        shadow-camera-top={4}
        shadow-camera-bottom={-2}
        shadow-camera-near={1}
        shadow-camera-far={20}
        target-position={[cx, 1, 0]}
      />
      {/* 프론트 필 라이트 — 카메라 쪽 정면 낮은 각도, 그림자 없음: 장비 전면(베이·포트·베젤)을 직접 비춘다(실측 튜닝) */}
      <directionalLight position={[cx, 2.2, 8]} intensity={1.0} color="#e8eef8" />
      {/* 림 라이트 — 후면 상단: 어두운 배경에서 섀시 윤곽 분리 */}
      <directionalLight position={[cx - 2, 5, -6]} intensity={0.5} color="#9fb4d6" />
      {/* 바닥 — 배경보다 한 단계 밝은 매트(실루엣 경계). 장비·랙이 아니므로 단색 허용 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, -0.001, 0]} receiveShadow>
        <planeGeometry args={[width + 10, depth + 10]} />
        <meshStandardMaterial color="#1a1c21" roughness={1} metalness={0} envMapIntensity={0.05} />
      </mesh>
      <ContactShadows position={[cx, 0.0005, 0]} scale={[width + 3, depth + 3]} opacity={0.7} blur={2} far={1.2} resolution={1024} frames={1} color="#000000" />
    </>
  )
}
