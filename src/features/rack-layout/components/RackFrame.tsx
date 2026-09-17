import { Button, Loading } from '@innogrid/ui'
import { rackLayoutErrorMessage } from '../api/rackLayoutQueries'
import type { RackLayoutState } from '../hooks/useRackLayoutQueries'
import { RACK_WIDTH, RAIL_WIDTH, UNIT_GAP, UNIT_HEIGHT } from '../model/rackLayoutGeometry'
import type { RackDevice, RackLayout, RackSummary } from '../types/rackLayout'
import RackDeviceBlock from './RackDeviceBlock'
import RackUnitGrid from './RackUnitGrid'

/** 좌우 레일 — U마다 나사홀 사각형(Figma 13:148416). 클릭 대상이 아니다. */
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

interface RackFrameProps {
  rack: RackSummary
  layout: RackLayout | undefined
  state: RackLayoutState
  error: unknown
  /** 화면 값이 과거 응답이고 마지막 재조회가 실패했는지(FR-025 — 조용한 stale 금지) */
  stale: boolean
  onRetry: () => void
  onSelectDevice: (device: RackDevice) => void
}

/**
 * 랙 프레임 (Figma 13:148416 — specs/019 US4/US5).
 * 헤더(이름 중앙) + 좌우 레일 + 슬롯 열 + 푸터. 폭 220px 고정 — 화면 폭에 따라 축소하지 않는다(FR-008).
 *
 * RACK-LAYOUT-API-UI-DIFF-002: 헤더 이름은 서버 `name` 그대로다.
 * RACK-LAYOUT-API-UI-DIFF-004: 슬롯 수는 서버 totalUnits(42 하드코딩 없음).
 * RACK-LAYOUT-API-UI-DIFF-020/025: layout 은 랙마다 별도 요청이라 로딩·오류·재시도를 랙 단위로
 *   표시한다 — 한 랙의 실패가 목록이나 다른 랙을 막지 않는다.
 * RACK-LAYOUT-API-UI-DIFF-023: 검증에서 제외된 이상 슬롯이 있으면 경고를 남긴다(조용한 제외 금지).
 */
export default function RackFrame({
  rack,
  layout,
  state,
  error,
  stale,
  onRetry,
  onSelectDevice,
}: RackFrameProps) {
  // 조회 전/중에도 서버가 알려준 랙 높이로 프레임을 그려 레이아웃이 흔들리지 않게 한다.
  const totalUnits = layout?.totalUnits ?? rack.totalUnits

  return (
    <div className="flex shrink-0 flex-col" style={{ width: RACK_WIDTH }}>
      <div className="flex h-9 items-center justify-center border border-[#cfcfcf] bg-[#f9f9f9] px-2">
        <span className="truncate text-[13px] font-semibold text-gray-600">{rack.name}</span>
      </div>
      {layout !== undefined && layout.excludedUnitCount > 0 && (
        <p
          role="status"
          className="border border-t-0 border-[#cfcfcf] bg-gray-10 px-2 py-1 text-center text-[12px] font-medium text-red-500"
        >
          표시할 수 없는 슬롯 {layout.excludedUnitCount}개
        </p>
      )}
      {stale && (
        <div className="flex items-center justify-between gap-1 border border-t-0 border-[#cfcfcf] bg-gray-10 px-2 py-1">
          <p role="alert" className="truncate text-[12px] font-medium text-red-500">
            최신 정보를 가져오지 못했습니다.
          </p>
          <Button color="secondary" size="small" onClick={onRetry}>
            다시 시도
          </Button>
        </div>
      )}
      <div className="flex border border-t-0 border-[#cfcfcf] bg-white py-1.5">
        <RackRail totalUnits={totalUnits} />
        <div className="min-w-0 flex-1 px-1">
          {state === 'ready' && layout !== undefined ? (
            <RackUnitGrid
              totalUnits={layout.totalUnits}
              devices={layout.devices}
              renderDevice={(device) => (
                <RackDeviceBlock device={device} onSelect={onSelectDevice} />
              )}
            />
          ) : (
            <div
              className="flex flex-col items-center justify-center gap-2 px-1 text-center"
              style={{ height: totalUnits * (UNIT_HEIGHT + UNIT_GAP) }}
            >
              {state === 'error' ? (
                <>
                  <p role="alert" className="text-[12px] font-medium text-red-500">
                    {rackLayoutErrorMessage(error)}
                  </p>
                  <Button color="secondary" size="small" onClick={onRetry}>
                    다시 시도
                  </Button>
                </>
              ) : (
                <>
                  <Loading size="small" />
                  <p className="text-[12px] font-medium text-gray-300">
                    {state === 'pending' ? '슬롯 정보를 불러오는 중입니다.' : '조회 대기 중입니다.'}
                  </p>
                </>
              )}
            </div>
          )}
        </div>
        <RackRail totalUnits={totalUnits} />
      </div>
      <div className="h-5 border border-t-0 border-[#cfcfcf] bg-[#f2f2f2]" />
    </div>
  )
}
