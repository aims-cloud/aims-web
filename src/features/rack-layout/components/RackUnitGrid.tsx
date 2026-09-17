import { useMemo } from 'react'
import { buildRackSegments, UNIT_GAP, UNIT_HEIGHT } from '../model/rackLayoutGeometry'
import type { RackDevice } from '../types/rackLayout'

interface RackUnitGridProps {
  totalUnits: number
  /** mapper 가 검증(sanitize)까지 마친 장비 목록 */
  devices: RackDevice[]
  /** 장비 블록 렌더 — RackFrame이 RackDeviceBlock을 주입한다 */
  renderDevice: (device: RackDevice) => React.ReactNode
}

/**
 * U 슬롯 열 (Figma 13:148416 — specs/019 US5).
 * buildRackSegments가 상단(totalUnits)→하단(1) 세그먼트를 만든다 —
 * 장비 점유 범위에는 빈 슬롯을 렌더링하지 않는다(FR-011).
 *
 * RACK-LAYOUT-API-UI-DIFF-024: totalUnits·U 번호는 서버 layout 값이며
 * U1 = 랙 최하단(화면 상단 = totalUnits) 규칙을 전 랙에 동일 적용한다.
 * RACK-LAYOUT-API-UI-DIFF-023: 범위 이탈·중첩 장비 제외는 mapper 가 수행하고
 * 제외 사실은 RackFrame 이 경고로 표시한다 — 여기서 위치를 보정하지 않는다.
 * 빈 슬롯은 클릭·포커스 대상이 아니다(DIFF-013).
 */
export default function RackUnitGrid({ totalUnits, devices, renderDevice }: RackUnitGridProps) {
  const segments = useMemo(() => buildRackSegments(totalUnits, devices), [totalUnits, devices])

  return (
    <div className="flex min-w-0 flex-1 flex-col" style={{ rowGap: UNIT_GAP }}>
      {segments.map((segment) =>
        segment.kind === 'device' ? (
          <div key={`device-${segment.device.unitId}-${segment.device.startUnit}`}>
            {renderDevice(segment.device)}
          </div>
        ) : (
          <div
            key={`empty-${segment.unit}`}
            className="w-full rounded-[2px] border border-[#cfcfcf] bg-[#f2f2f2]"
            style={{ height: UNIT_HEIGHT }}
          />
        ),
      )}
    </div>
  )
}
