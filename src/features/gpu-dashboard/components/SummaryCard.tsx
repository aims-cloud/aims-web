import type { ReactNode } from 'react'
import { IconButton } from '@innogrid/ui'
import cardIconGpu from '../assets/card-icon-gpu.svg'

/**
 * 요약 지표 카드 골격 (Figma 1:18005~1:18009 "자원 탐색기_카드").
 * 디자인 시스템에 카드 컴포넌트가 없어 직접 구현한다(research R-005).
 * 아이콘은 Figma에서 내려받아 커밋한 asset을 쓴다(만료 URL 잔류 금지, R-001).
 */
interface SummaryCardProps {
  title: string
  value: string
  caption: string
  /** 있으면 헤더 우측에 임계값 설정 아이콘을 노출한다(카드 1~3, FR-007). */
  onOpenSettings?: () => void
  /** 열려 있는 임계값 팝업. 카드 기준으로 앵커된다. */
  popup?: ReactNode
}

export default function SummaryCard({
  title,
  value,
  caption,
  onOpenSettings,
  popup,
}: SummaryCardProps) {
  return (
    <div className="relative flex min-w-0 flex-1 flex-col rounded-md border border-gray-75 bg-white">
      <div className="flex items-center gap-1.5 px-3.5 pt-3.5">
        <span className="flex size-5 shrink-0 items-center justify-center">
          <img src={cardIconGpu} alt="" className="size-4" />
        </span>
        <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-gray-900">{title}</p>
        {onOpenSettings !== undefined && (
          <IconButton icon="filter_sm" tooltip="임계값 설정" onClick={onOpenSettings} />
        )}
      </div>
      <div className="flex flex-col items-end gap-1.5 px-5 pb-5 pt-7">
        <p className="text-[28px] font-bold leading-[1.4] text-gray-900">{value}</p>
        <p className="text-[13px] font-medium text-gray-300">{caption}</p>
      </div>
      {popup}
    </div>
  )
}
