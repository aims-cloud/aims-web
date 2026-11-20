import { Suspense, useRef, useState } from 'react'
import type { RackLayoutsResult } from '../../hooks/useRackLayoutQueries'
import { useWebGLSupport } from '../../hooks/useWebGLSupport'
import type { RackDevice, RackSummary } from '../../types/rackLayout'
import type { SelectedTarget } from '../../types/rackOperations'
import RackOperationsPanel from '../operations/RackOperationsPanel'
import Rack3dLoading from './Rack3dLoading'
import Rack3dUnsupported from './Rack3dUnsupported'
import Rack3dWorkspace from './Rack3dWorkspace'
import { useAvailableHeight } from './useAvailableHeight'

export interface Rack3dPanelProps {
  racks: RackSummary[]
  layouts: RackLayoutsResult
  selected: SelectedTarget
  onSelectRack: (rackId: number) => void
  /** 3D 장비 클릭 → 패널 장비 단계(FR-052a). Modal 은 `onOpenHardware` 로만 연다. */
  onSelectDevice: (rack: RackSummary, device: RackDevice) => void
  onStepUp: () => void
  onOpenHardware: (rack: RackSummary, device: RackDevice) => void
  onRefreshOperations: () => void
  onBackTo2d: () => void
  /** 탭이 2D 일 때 false — 렌더 루프를 멈추고 카메라·자산은 유지한다 */
  visible: boolean
  /** 하드웨어 상세 Modal 열림 — Esc 단계 상승을 멈춘다 */
  modalOpen: boolean
}

/**
 * 3D 탭 패널 (specs/019 US9·US10, plan N-6).
 *
 * - 3D 워크스페이스(캔버스)와 운영 정보 패널(DOM)을 가로로 배치한다. 높이는 뷰포트 하단까지 남은 공간(FR-049)을
 *   **행 전체**에 적용하고 패널은 같은 높이에서 내부 스크롤한다(SC-034).
 * - 데이터는 props(2D 와 같은 `filteredRacks`·`layouts`) + 패널이 선택 대상에 한정해 조회하는 운영 정보뿐이다
 *   (FR-029 개정·FR-062). three/fiber/drei import 는 `three/**` 안에서만(FR-038).
 * - `visible=false` 면 `frameloop="never"` 로 GPU 작업을 멈추되 언마운트하지 않아 카메라·패널 조회 결과를 보존한다.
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

function Rack3dPanelReady(props: Rack3dPanelProps) {
  const rowRef = useRef<HTMLDivElement>(null)
  const rowHeight = useAvailableHeight(rowRef)
  const [panelOpen, setPanelOpen] = useState(true)

  return (
    // 높이는 런타임 계산값(뷰포트 하단까지) — 고정 큰 높이로 페이지를 밀어내지 않는다(FR-049). 동적 값이라 style 사용
    <div ref={rowRef} className="flex min-h-0 w-full gap-3" style={{ height: rowHeight ?? 420 }}>
      <Rack3dWorkspace
        racks={props.racks}
        layouts={props.layouts}
        selected={props.selected}
        onSelectRack={props.onSelectRack}
        onSelectDevice={props.onSelectDevice}
        onStepUp={props.onStepUp}
        onBackTo2d={props.onBackTo2d}
        visible={props.visible}
        modalOpen={props.modalOpen}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((open) => !open)}
      />
      {panelOpen && (
        <RackOperationsPanel
          racks={props.racks}
          layouts={props.layouts}
          selected={props.selected}
          onStepUp={props.onStepUp}
          onOpenHardware={props.onOpenHardware}
          onRefresh={props.onRefreshOperations}
        />
      )}
    </div>
  )
}
