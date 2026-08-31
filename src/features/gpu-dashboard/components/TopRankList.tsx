import type { TopRankItem } from '../types/dashboard'
import TypeChip from './TypeChip'

/**
 * Top5 순위 리스트 (Figma 1:18090·1:18093 "관측_대시보드_GPU사용_top5_units").
 * 항목이 5개 미만이면 남는 자리를 "미수집" 행으로 채운다(FR-013).
 */
const RANK_SLOT_COUNT = 5

interface TopRankListProps {
  items: TopRankItem[]
}

export default function TopRankList({ items }: TopRankListProps) {
  const emptySlotCount = Math.max(0, RANK_SLOT_COUNT - items.length)

  return (
    <div className="flex flex-col gap-2 p-5">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between rounded-md border border-gray-75 px-4 py-3.5"
        >
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center gap-2">
              <p className="text-[14px] font-semibold text-gray-900">{item.name}</p>
              {item.type !== undefined && <TypeChip type={item.type} />}
            </div>
            <div className="flex items-center gap-2.5">
              <span className="whitespace-nowrap text-[13px] font-medium text-gray-300">
                역할: {item.role}
              </span>
              <span className="h-3.5 w-px bg-gray-75" />
              <span className="whitespace-nowrap text-[13px] font-medium text-gray-300">
                배포영역: {item.deployZone}
              </span>
              <span className="h-3.5 w-px bg-gray-75" />
              <span className="whitespace-nowrap text-[13px] font-medium text-gray-300">
                가상머신: {item.vmName}
              </span>
            </div>
          </div>
          <p className="shrink-0 text-[24px] font-semibold text-gray-900">
            {item.value} {item.unit}
          </p>
        </div>
      ))}
      {Array.from({ length: emptySlotCount }, (_, index) => (
        <div
          key={`empty-${index}`}
          className="flex h-[74px] items-center justify-center rounded-md border border-gray-25 bg-gray-10"
        >
          <p className="text-[14px] font-medium text-gray-200">미수집</p>
        </div>
      ))}
    </div>
  )
}
