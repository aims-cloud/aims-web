import { Skeleton } from '@innogrid/ui'
import { EMPTY_VALUE, displayNumber } from '../model/gpuDashboardFormat'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import type { TopRankItem } from '../types/dashboard'
import TypeChip from './TypeChip'
import { WidgetError } from './WidgetStateNotice'

/**
 * Top5 순위 리스트 (Figma 1:18090·1:18093 "관측_대시보드_GPU사용_top5_units").
 *
 * GPU-DASHBOARD-API-UI-DIFF-017: 5개 미만이면 "미수집" 패딩 ↔ 서버가 대상만큼만 반환 →
 *   남는 자리는 "-" 빈 행(미수집 아님). Clarify 2026-09-15.
 * GPU-DASHBOARD-API-UI-DIFF-022: "미수집"은 항목이 있으나 `value === null`인 행에만 표시. 0은 "0".
 * GPU-DASHBOARD-API-UI-DIFF-013·014·015: 단위 = 서버 unit, 가상머신 = vmName ?? vmId, Badge = allocationType 원값.
 */
const RANK_SLOT_COUNT = 5

interface TopRankListProps {
  items: TopRankItem[] | undefined
  status: WidgetStatus
}

const meta = (label: string, value: string | null) => (
  <span className="whitespace-nowrap text-[13px] font-medium text-gray-300">
    {label}: {value ?? EMPTY_VALUE}
  </span>
)

export default function TopRankList({ items, status }: TopRankListProps) {
  if (status.isPending) {
    return (
      <div className="flex flex-col gap-2 p-5">
        {Array.from({ length: RANK_SLOT_COUNT }, (_, index) => (
          <Skeleton key={index} height={74} borderRadius={6} />
        ))}
      </div>
    )
  }

  if (items === undefined) {
    return (
      <div className="flex min-h-[410px] flex-col p-5">
        <WidgetError status={status} fill />
      </div>
    )
  }

  const emptySlotCount = Math.max(0, RANK_SLOT_COUNT - items.length)

  return (
    <div className="flex flex-col gap-2 p-5">
      {items.map((item) => {
        const uncollected = item.value === null
        return (
          <div
            key={item.id}
            className="flex items-center justify-between rounded-md border border-gray-75 px-4 py-3.5"
          >
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex items-center gap-2">
                <p className="text-[14px] font-semibold text-gray-900">{item.name ?? EMPTY_VALUE}</p>
                {item.allocationType !== null && <TypeChip type={item.allocationType} />}
              </div>
              <div className="flex items-center gap-2.5">
                {meta('역할', item.role)}
                <span className="h-3.5 w-px bg-gray-75" />
                {meta('배포영역', item.deployZone)}
                <span className="h-3.5 w-px bg-gray-75" />
                {meta('가상머신', item.vmName ?? item.vmId)}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <p className="text-[24px] font-semibold text-gray-900">
                {displayNumber(item.value)} {item.unit ?? ''}
              </p>
              {uncollected && <p className="text-[12px] font-medium text-gray-200">미수집</p>}
            </div>
          </div>
        )
      })}
      {Array.from({ length: emptySlotCount }, (_, index) => (
        <div
          key={`empty-${index}`}
          className="flex h-[74px] items-center justify-center rounded-md border border-gray-25 bg-gray-10"
        >
          <p className="text-[14px] font-medium text-gray-200">{EMPTY_VALUE}</p>
        </div>
      ))}
    </div>
  )
}
