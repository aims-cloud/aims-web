import { useMemo } from 'react'
import { buildRackSegments, UNIT_GAP, UNIT_HEIGHT } from '../model/rackLayoutGeometry'
import { sanitizeRackDevices } from '../model/rackLayoutValidation'
import type { RackDevice } from '../types/rackLayout'

interface RackUnitGridProps {
  totalUnits: number
  devices: RackDevice[]
  /** 장비 블록 렌더 — RackFrame이 RackDeviceBlock을 주입한다 */
  renderDevice: (device: RackDevice) => React.ReactNode
}

/**
 * U 슬롯 열 (Figma 13:148416 — specs/019 US5).
 * sanitize(범위·겹침 방어) 후 buildRackSegments가 상단(totalUnits)→하단(1)
 * 세그먼트를 만든다 — 장비 점유 범위에는 빈 슬롯을 렌더링하지 않는다(FR-011/012).
 */
export default function RackUnitGrid({ totalUnits, devices, renderDevice }: RackUnitGridProps) {
  const segments = useMemo(
    () => buildRackSegments(totalUnits, sanitizeRackDevices(totalUnits, devices)),
    [totalUnits, devices],
  )

  return (
    <div className="flex min-w-0 flex-1 flex-col" style={{ rowGap: UNIT_GAP }}>
      {segments.map((segment) =>
        segment.kind === 'device' ? (
          <div key={`device-${segment.device.id}`}>{renderDevice(segment.device)}</div>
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
