import type { ReactNode } from 'react'
import { IconButton, Skeleton } from '@innogrid/ui'
import cardIconGpu from '../assets/card-icon-gpu.svg'

/**
 * 요약 지표 카드 골격 (Figma 1:18005~1:18009 "자원 탐색기_카드").
 * 디자인 시스템에 카드 컴포넌트가 없어 직접 구현한다(research R-005).
 * 아이콘은 Figma에서 내려받아 커밋한 asset을 쓴다(만료 URL 잔류 금지, R-001).
 *
 * GPU-DASHBOARD-API-UI-DIFF-019: 최초 로딩은 값 영역 Skeleton. 오류·갱신 실패 표기는 행(SummaryCardRow)이 담당.
 */
interface SummaryCardProps {
  title: string
  value: string
  /** 보조 설명. 없으면 자리만 비운다(카드1·카드5, DIFF-007·010). */
  caption?: string
  isLoading?: boolean
  /** 있으면 헤더 우측에 임계값 설정 아이콘을 노출한다(카드 2·3, FR-007 개정). */
  onOpenSettings?: () => void
  /** 설정 아이콘 비활성(임계치 로딩·오류 중) */
  settingsDisabled?: boolean
  /** 열려 있는 임계값 팝업. 카드 기준으로 앵커된다. */
  popup?: ReactNode
}

export default function SummaryCard({
  title,
  value,
  caption,
  isLoading = false,
  onOpenSettings,
  settingsDisabled = false,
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
          <IconButton
            icon="filter_sm"
            tooltip="임계값 설정"
            onClick={onOpenSettings}
            disabled={settingsDisabled}
          />
        )}
      </div>
      <div className="flex flex-col items-end gap-1.5 px-5 pb-5 pt-7">
        {isLoading ? (
          <>
            <Skeleton width={96} height={39} borderRadius={4} />
            <Skeleton width={140} height={18} borderRadius={4} />
          </>
        ) : (
          <>
            <p className="text-[28px] font-bold leading-[1.4] text-gray-900">{value}</p>
            <p className="min-h-[18px] text-[13px] font-medium text-gray-300">{caption ?? ''}</p>
          </>
        )}
      </div>
      {popup}
    </div>
  )
}
