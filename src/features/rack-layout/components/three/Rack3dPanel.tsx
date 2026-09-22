import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { rackLayoutErrorMessage } from '../../api/rackLayoutQueries'
import type { RackLayoutsResult } from '../../hooks/useRackLayoutQueries'
import { useWebGLSupport } from '../../hooks/useWebGLSupport'
import { buildRack3dScene } from '../../model/rack3dScene'
import type { RackDevice, RackSummary } from '../../types/rackLayout'
import Rack3dHelpModal from './Rack3dHelpModal'
import Rack3dLoading from './Rack3dLoading'
import Rack3dScene from './Rack3dScene'
import Rack3dUnsupported from './Rack3dUnsupported'
import { SCENE_BACKGROUND } from './SceneEnvironment'
import { useAvailableHeight } from './useAvailableHeight'
import { useQualityTier } from './useQualityTier'

export interface Rack3dPanelProps {
  racks: RackSummary[]
  layouts: RackLayoutsResult
  onSelectDevice: (rack: RackSummary, device: RackDevice) => void
  onBackTo2d: () => void
  /** 탭이 2D 일 때 false — 렌더 루프를 멈추고 카메라·자산은 유지한다 */
  visible: boolean
}

/**
 * 3D 탭 패널 (specs/019 US9, plan M-5, contracts/3d-view-contract.md).
 *
 * - 데이터는 props 만(2D `RackViewport` 와 같은 `filteredRacks`·`layouts`) — API·store 미접근(FR-029).
 * - three/fiber/drei import 는 이 디렉터리 안에서만(FR-038). 페이지는 이 모듈을 `React.lazy` 로 연다.
 * - `visible=false` 면 `frameloop="never"` 로 GPU 작업을 멈추되 언마운트하지 않아 카메라·텍스처를 보존한다.
 * - 2026-09-22 2차: 상시 범례 → 툴바 한 줄 + 도움말 Modal(FR-034 개정), 씬 배경 차콜(FR-030 개정),
 *   캔버스 높이 = 뷰포트 하단까지 남은 공간(FR-049).
 * - RACK-LAYOUT-API-UI-DIFF-026~030: 치수·배치·외형은 표현용 기본값·범용 형상이며 도움말에 표기한다.
 */
export default function Rack3dPanel(props: Rack3dPanelProps) {
  const support = useWebGLSupport()
  if (support === 'checking') return <Rack3dLoading chunk />
  if (support === 'unsupported') return <Rack3dUnsupported reason="unsupported" onBackTo2d={props.onBackTo2d} />
  return (
    <Suspense fallback={<Rack3dLoading chunk />}>
      <Rack3dPanelReady {...props} />
    </Suspense>
  )
}

function Rack3dPanelReady({ racks, layouts, onSelectDevice, onBackTo2d, visible }: Rack3dPanelProps) {
  const quality = useQualityTier()
  const [focusedRackId, setFocusedRackId] = useState<number | null>(null)
  const [resetToken] = useState(0)
  const [glError, setGlError] = useState(false)
  const [glKey, setGlKey] = useState(0)
  const [helpOpen, setHelpOpen] = useState(false)
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const hostHeight = useAvailableHeight(canvasHostRef)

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

  // 포커스 랙이 필터 결과에서 사라지면 해제 — 파생값으로 처리(3d-view-contract §3)
  const effectiveFocusedRackId =
    focusedRackId !== null && racks.some((r) => r.id === focusedRackId) ? focusedRackId : null

  // Esc → 전체 보기 (패널이 보이고 도움말이 닫혀 있을 때 — Modal 의 Esc 는 Modal 이 소비)
  useEffect(() => {
    if (!visible || helpOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusedRackId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible, helpOpen])

  // R3F Canvas 는 컨테이너 최초 측정(react-use-measure)이 0 이면 렌더러를 만들지 않는다. lazy 마운트·탭 전환 직후
  // 초기 ResizeObserver 알림이 누락돼 300×150 캔버스로 남는 현상을 브라우저에서 실측했다 — window resize 이벤트를
  // 보내면 즉시 측정된다. 렌더러(data-engine)가 생길 때까지 짧게 폴링해 알린다(최대 10회, 100ms).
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
  //   setFocusedRackId(null)
  //   setResetToken((t) => t + 1)
  // }, [])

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
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* <Rack3dToolbar
        tier={quality.tier}
        detected={quality.detected}
        manual={quality.manual}
        onChangeTier={quality.setManual}
        focused={effectiveFocusedRackId !== null}
        onResetView={resetView}
        onClearFocus={() => setFocusedRackId(null)}
        onBackTo2d={onBackTo2d}
        onOpenHelp={() => setHelpOpen(true)}
        fallbackCount={fallbackCount}
        attributions={[]}
      /> */}
      {/* 높이는 런타임 계산값(뷰포트 하단까지) — 고정 큰 높이로 페이지를 밀어내지 않는다(FR-049). 동적 값이라 style 사용 */}
      <div
        ref={canvasHostRef}
        className="relative w-full overflow-hidden rounded-md border border-gray-75"
        style={{ height: hostHeight ?? 420, backgroundColor: SCENE_BACKGROUND }}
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
              focusedRackId={effectiveFocusedRackId}
              resetToken={resetToken}
              stateByRackId={layouts.stateByRackId}
              errorMessageByRackId={errorMessageByRackId}
              onRetry={layouts.retry}
              onFocusRack={setFocusedRackId}
              onSelectDevice={onSelectDevice}
              onPerformanceFallback={quality.fallback}
            />
          </Suspense>
        </Canvas>
        <AssetLoadingOverlay />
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
