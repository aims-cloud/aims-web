import { RACK_WIDTH, RAIL_WIDTH, UNIT_GAP, UNIT_HEIGHT } from '../model/rackLayoutGeometry'
import type { RackLayout } from '../types/rackLayout'
import RackDeviceBlock from './RackDeviceBlock'
import RackUnitGrid from './RackUnitGrid'

/** 좌우 레일 — U마다 나사홀 사각형(Figma 13:148416). */
function RackRail({ totalUnits }: { totalUnits: number }) {
  return (
    <div
      className="flex shrink-0 flex-col items-center bg-[#f2f2f2] px-[3px]"
      style={{ width: RAIL_WIDTH, rowGap: UNIT_GAP }}
    >
      {Array.from({ length: totalUnits }, (_, index) => (
        <div
          key={index}
          className="flex w-full items-center justify-center"
          style={{ height: UNIT_HEIGHT }}
        >
          <div className="h-[5px] w-[6px] rounded-[1px] border border-[#b8b8b8] bg-[#dedede]" />
        </div>
      ))}
    </div>
  )
}

/**
 * 랙 프레임 (Figma 13:148416 — specs/019 US4/US5).
 * 헤더(이름 중앙) + 좌우 레일 + 42U 슬롯 열 + 푸터. 폭 220px 고정 —
 * 화면 폭에 따라 축소하지 않는다(FR-008). 클릭/선택 상태 없음(Clarifications 13).
 */
export default function RackFrame({ rack }: { rack: RackLayout }) {
  return (
    <div className="flex shrink-0 flex-col" style={{ width: RACK_WIDTH }}>
      <div className="flex h-9 items-center justify-center border border-[#cfcfcf] bg-[#f9f9f9] px-2">
        <span className="truncate text-[13px] font-semibold text-gray-600">{rack.name}</span>
      </div>
      <div className="flex border border-t-0 border-[#cfcfcf] bg-white py-1.5">
        <RackRail totalUnits={rack.totalUnits} />
        <div className="min-w-0 flex-1 px-1">
          <RackUnitGrid
            totalUnits={rack.totalUnits}
            devices={rack.devices}
            renderDevice={(device) => <RackDeviceBlock device={device} />}
          />
        </div>
        <RackRail totalUnits={rack.totalUnits} />
      </div>
      <div className="h-5 border border-t-0 border-[#cfcfcf] bg-[#f2f2f2]" />
    </div>
  )
}
