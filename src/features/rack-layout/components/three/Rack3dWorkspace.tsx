import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { rackLayoutErrorMessage } from '../../api/rackLayoutQueries'
import type { RackLayoutsResult } from '../../hooks/useRackLayoutQueries'
import { buildRack3dScene } from '../../model/rack3dScene'
import { focusedRackIdOf } from '../../model/rackOperationsSelection'
import type { RackDevice, RackSummary } from '../../types/rackLayout'
import type { SelectedTarget } from '../../types/rackOperations'
import Rack3dHelpModal from './Rack3dHelpModal'
import Rack3dScene from './Rack3dScene'
import Rack3dSelectionOverlay from './Rack3dSelectionOverlay'
import Rack3dUnsupported from './Rack3dUnsupported'
import { SCENE_BACKGROUND } from './SceneEnvironment'
import { useQualityTier } from './useQualityTier'

export interface Rack3dWorkspaceProps {
  racks: RackSummary[]
  layouts: RackLayoutsResult
  selected: SelectedTarget
  onSelectRack: (rackId: number) => void
  onSelectDevice: (rack: RackSummary, device: RackDevice) => void
  onStepUp: () => void
  onBackTo2d: () => void
  visible: boolean
  /** 페이지 Modal(하드웨어 상세)이 열려 있으면 Esc 를 Modal 이 소비한다 */
  modalOpen: boolean
  /** 툴바 숨김 중(사용자 결정) — 패널 토글은 페이지 측에서 처리, 추후 툴바 복원 시 사용 */
  panelOpen: boolean
  onTogglePanel: () => void
}

/**
 * 3D 워크스페이스 = 툴바 + 캔버스 + 선택 라벨 (specs/019 plan N-6, ui-contract §12.1).
 * 캔버스 안에는 형상·hover 툴팁·선택 색 강조·한 줄 선택 라벨만 두고, 수치·목록은 `RackOperationsPanel` 이 담당한다.
 * 포커스 랙은 선택에서 파생한다(`focusedRackIdOf`, data-model §22). 2026-09-22 의 캔버스·조명·품질 규칙은 그대로다.
 */
export default function Rack3dWorkspace({
  racks, layouts, selected, onSelectRack, onSelectDevice, onStepUp, onBackTo2d, visible, modalOpen,
}: Rack3dWorkspaceProps) {
  const quality = useQualityTier()
  // const [resetToken, setResetToken] = useState(0)
  const [resetToken] = useState(0)
  const [glError, setGlError] = useState(false)
  const [glKey, setGlKey] = useState(0)
  const [helpOpen, setHelpOpen] = useState(false)
  const canvasHostRef = useRef<HTMLDivElement>(null)

  const scene = useMemo(() => buildRack3dScene(racks, layouts.layoutByRackId), [racks, layouts.layoutByRackId])

  const errorMessageByRackId = useMemo(() => {
    const m = new Map<number, string>()
    layouts.errorByRackId.forEach((err, id) => m.set(id, rackLayoutErrorMessage(err)))
    return m
  }, [layouts.errorByRackId])

  // const fallbackCount = useMemo(
  //   () => scene.racks.reduce((n, r) => n + r.devices.filter((p) => p.isFallback).length, 0),
  //   [scene],
  // )

  const focusedRackId = focusedRackIdOf(selected)
  const selectedRack = selected.kind === 'none' ? null : (racks.find((r) => r.id === selected.rackId) ?? null)
  const selectedDevice =
    selected.kind === 'device'
      ? (layouts.layoutByRackId.get(selected.rackId)?.devices.find((d) => d.unitId === selected.unitId) ?? null)
      : null

  // Esc → 한 단계 위(장비 → 랙 → 전체 보기). 도움말·하드웨어 Modal 이 열려 있으면 Modal 이 Esc 를 소비한다(FR-068).
  useEffect(() => {
    if (!visible || helpOpen || modalOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onStepUp()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible, helpOpen, modalOpen, onStepUp])

  // R3F Canvas 초기 측정 누락 대응(2026-09-22 실측) — 렌더러가 생길 때까지 resize 이벤트를 짧게 폴링
  useEffect(() => {
    if (!visible) return
    let tries = 0
    const id = window.setInterval(() => {
      const canvas = canvasHostRef.current?.querySelector('canvas')
      tries += 1
      if ((canvas !== null && canvas !== undefined && canvas.dataset.engine !== undefined) || tries > 10) {
        window.clearInterval(id)
        return
      }
      window.dispatchEvent(new Event('resize'))
    }, 100)
    return () => window.clearInterval(id)
  }, [visible])

  // const resetView = useCallback(() => {
  //   onStepUp()
  //   setResetToken((t) => t + 1)
  // }, [onStepUp])

  if (glError) {
    return (
      <Rack3dUnsupported
        reason="error"
        onBackTo2d={onBackTo2d}
        onRetry={() => {
          setGlError(false)
          setGlKey((k) => k + 1)
        }}
      />
    )
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      {/* <Rack3dToolbar
        tier={quality.tier}
        detected={quality.detected}
        manual={quality.manual}
        onChangeTier={quality.setManual}
        focused={focusedRackId !== null}
        onResetView={resetView}
        onClearFocus={onStepUp}
        onBackTo2d={onBackTo2d}
        onOpenHelp={() => setHelpOpen(true)}
        fallbackCount={fallbackCount}
        attributions={[]}
        panelOpen={panelOpen}
        onTogglePanel={onTogglePanel}
      /> */}
      <div
        ref={canvasHostRef}
        className="relative min-h-0 w-full flex-1 overflow-hidden rounded-md border border-gray-75"
        style={{ backgroundColor: SCENE_BACKGROUND }}
      >
        <Canvas
          key={glKey}
          shadows={quality.tier === 'high'}
          dpr={quality.tier === 'high' ? [1, 2] : [0.75, 1]}
          frameloop={visible ? 'always' : 'never'}
          camera={{ fov: 40, near: 0.05, far: 200, position: [2, 1.6, 4] }}
          gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.15, outputColorSpace: SRGBColorSpace, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.domElement.setAttribute('aria-label', '3D 랙 실장도')
            gl.domElement.setAttribute('tabindex', '0')
            gl.domElement.addEventListener('webglcontextlost', () => setGlError(true), { once: true })
          }}
          fallback={<Rack3dUnsupported reason="error" onBackTo2d={onBackTo2d} />}
        >
          <Suspense fallback={null}>
            <Rack3dScene
              scene={scene}
              tier={quality.tier}
              focusedRackId={focusedRackId}
              selectedUnitId={selected.kind === 'device' ? selected.unitId : null}
              resetToken={resetToken}
              stateByRackId={layouts.stateByRackId}
              errorMessageByRackId={errorMessageByRackId}
              onRetry={layouts.retry}
              onFocusRack={onSelectRack}
              onSelectDevice={onSelectDevice}
              onPerformanceFallback={quality.fallback}
            />
          </Suspense>
        </Canvas>
        <AssetLoadingOverlay />
        <Rack3dSelectionOverlay selected={selected} rack={selectedRack} device={selectedDevice} onStepUp={onStepUp} />
      </div>
      <Rack3dHelpModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  )
}

/** 자산 로딩 중 캔버스 위 진행 표시 — 로딩이 끝나면 사라진다 */
function AssetLoadingOverlay() {
  return (
    <Suspense fallback={null}>
      <ProgressBadge />
    </Suspense>
  )
}

function ProgressBadge() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <div className="pointer-events-none absolute left-3 top-3 rounded-[4px] bg-white/90 px-2 py-1 text-[12px] font-medium text-gray-700 shadow-sm" aria-live="polite">
      3D 자산을 불러오는 중 {Math.round(progress)}%
    </div>
  )
}
