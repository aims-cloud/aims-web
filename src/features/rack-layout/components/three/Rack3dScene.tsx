import { useCallback, useEffect, useRef, useState } from 'react'
import { AdaptiveDpr, CameraControls, PerformanceMonitor, Preload } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Box3, Vector3 } from 'three'
import type { RackLayoutState } from '../../hooks/useRackLayoutQueries'
import { RACK_3D_DEFAULTS } from '../../model/rack3dDefaults'
import { rackFrameHeight } from '../../model/rack3dScene'
import type { RackDevice, RackSummary } from '../../types/rackLayout'
import type { QualityTier, Rack3dScene as SceneModel } from '../../types/rack3d'
import DeviceInstances, { type PlacedDevice } from './DeviceInstances'
import RackFrames3d from './RackFrames3d'
import RackOverlays from './RackOverlays'
import SceneEnvironment from './SceneEnvironment'
import { useRackMaterials } from './materials'

interface Rack3dSceneProps {
  scene: SceneModel
  tier: QualityTier
  focusedRackId: number | null
  /** 패널 선택 장비(Phase 3) — 색 강조만 */
  selectedUnitId: number | null
  /** 증가할 때마다 초기 시점으로 복귀 */
  resetToken: number
  stateByRackId: ReadonlyMap<number, RackLayoutState>
  errorMessageByRackId: ReadonlyMap<number, string>
  onRetry: (rackId: number) => void
  onFocusRack: (rackId: number) => void
  onSelectDevice: (rack: RackSummary, device: RackDevice) => void
  onPerformanceFallback: () => void
}

const FAR_LOD: Record<QualityTier, number> = { high: 12, standard: 6 }

/**
 * 캔버스 내부 (specs/019 plan M-5). 카메라는 drei CameraControls(camera-controls v3):
 * 포커스 = fitToBox(랙 박스, 전환) 후 정면 회전(FR-035, ≤1초), 범위 제한(바닥 아래·장면 밖 금지),
 * 360° 회전 허용(clarify Q3). LOD 는 카메라-장면 거리로 세부 파트를 숨긴다(FR-037).
 *
 * 2026-09-22 2차(FR-049): 초기 프레이밍은 "캔버스가 실제 크기를 가진 뒤 최초 1회 + 시점 초기화 + 랙 수 변화" 에만
 * 실행한다. 이후 캔버스 리사이즈는 R3F 가 종횡비만 갱신하고 사용자 시점은 유지한다.
 */
export default function Rack3dScene({
  scene, tier, focusedRackId, selectedUnitId, resetToken, stateByRackId, errorMessageByRackId,
  onRetry, onFocusRack, onSelectDevice, onPerformanceFallback,
}: Rack3dSceneProps) {
  const materials = useRackMaterials()
  const controls = useRef<CameraControls>(null)
  const size = useThree((s) => s.size)
  // makeDefault 로 등록된 컨트롤 — ref 보다 늦게 준비될 수 있어 의존성으로 두고 초기 프레이밍을 재시도한다
  const defaultControls = useThree((s) => s.controls)
  const [hovered, setHovered] = useState<PlacedDevice | null>(null)
  const [showDetail, setShowDetail] = useState(true)
  const d = RACK_3D_DEFAULTS
  const center = new Vector3(scene.extent.width / 2, scene.extent.height / 2, 0)

  const framed = useRef<{ done: boolean; token: number; racks: number }>({ done: false, token: 0, racks: -1 })

  // 초기 시점 / 시점 초기화 / 랙 수 변화: 전체 랙 바운딩 박스를 정면 3/4 뷰로.
  // size 는 "최초 실제 크기 확정" 감지용 — 이미 프레이밍했으면 리사이즈에 반응하지 않는다.
  useEffect(() => {
    const c = controls.current
    if (c === null || defaultControls === null) return
    if (size.width <= 300 && size.height <= 150) return
    const f = framed.current
    if (f.done && f.token === resetToken && f.racks === scene.racks.length) return
    framed.current = { done: true, token: resetToken, racks: scene.racks.length }
    const box = new Box3(
      new Vector3(-d.rackWidthM / 2, 0, -scene.extent.depth / 2),
      new Vector3(scene.extent.width - d.rackWidthM / 2, scene.extent.height, scene.extent.depth / 2),
    )
    const animate = resetToken > 0
    void c.fitToBox(box, animate, { paddingTop: 0.15, paddingBottom: 0.05, paddingLeft: 0.25, paddingRight: 0.25 })
    void c.rotateTo(0.5, 1.25, animate)
    c.setBoundary(box.clone().expandByScalar(4))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 최초 1회·초기화 요청·랙 수 변화에만 재프레이밍(리사이즈마다 초기화 금지)
  }, [resetToken, scene.racks.length, size.width, size.height, defaultControls])

  // 랙 클릭으로 요청된 포커스만 카메라를 움직인다. 장비 클릭·패널 전이·장면 재생성(Phase 3)으로
  // focusedRackId 가 바뀌어도 사용자 시점은 유지한다.
  const focusRequest = useRef<number | null>(null)
  const [focusToken, setFocusToken] = useState(0)
  const handleFocusRack = useCallback((rackId: number) => {
    focusRequest.current = rackId
    setFocusToken((t) => t + 1) // 같은 랙 재클릭도 다시 맞춘다
    onFocusRack(rackId)
  }, [onFocusRack])

  // 포커스 모드: 해당 랙 박스로 ≤1초 이동 후 정면
  useEffect(() => {
    const c = controls.current
    if (c === null || focusedRackId === null || focusRequest.current !== focusedRackId) return
    focusRequest.current = null
    const target = scene.racks.find((r) => r.rack.id === focusedRackId)
    if (target === undefined) return
    const [x, , z] = target.placement.position
    const h = rackFrameHeight(target.totalUnits, d)
    const box = new Box3(new Vector3(x - d.rackWidthM / 2, 0, z - d.rackDepthM / 2), new Vector3(x + d.rackWidthM / 2, h, z + d.rackDepthM / 2))
    void c.fitToBox(box, true, { paddingTop: 0.15, paddingBottom: 0.05, paddingLeft: 0.4, paddingRight: 0.4 })
    void c.rotateTo(0, Math.PI / 2 - 0.15, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 랙 클릭 요청에만 반응(장면 재생성·장비 선택 시 시점 유지)
  }, [focusedRackId, focusToken])

  // 거리 기반 LOD — 임계 통과 시에만 state 변경
  useFrame(({ camera }) => {
    const dist = camera.position.distanceTo(center)
    const next = dist < FAR_LOD[tier]
    if (next !== showDetail) setShowDetail(next)
  })

  return (
    <>
      <SceneEnvironment tier={tier} width={scene.extent.width} depth={scene.extent.depth} />
      <CameraControls
        ref={controls}
        makeDefault
        smoothTime={0.35}
        minDistance={0.5}
        maxDistance={Math.max(8, scene.extent.width * 3)}
        maxPolarAngle={Math.PI / 2 - 0.03}
        dollyToCursor
        regress
      />
      <AdaptiveDpr />
      <PerformanceMonitor flipflops={3} onFallback={onPerformanceFallback} />
      <group onPointerMissed={() => setHovered(null)}>
        <RackFrames3d racks={scene.racks} materials={materials} focusedRackId={focusedRackId} showDetail={showDetail} onFocusRack={handleFocusRack} />
        <DeviceInstances
          racks={scene.racks}
          materials={materials}
          focusedRackId={focusedRackId}
          hoveredUnitId={hovered?.placement.unitId ?? null}
          selectedUnitId={selectedUnitId}
          showDetail={showDetail}
          onHover={setHovered}
          onSelect={onSelectDevice}
        />
      </group>
      <RackOverlays racks={scene.racks} stateByRackId={stateByRackId} errorMessageByRackId={errorMessageByRackId} onRetry={onRetry} hovered={hovered} />
      <Preload all />
    </>
  )
}
