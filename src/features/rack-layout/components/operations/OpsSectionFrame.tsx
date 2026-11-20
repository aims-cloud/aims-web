import type { ReactNode } from 'react'
import { Badge, Button, Skeleton } from '@innogrid/ui'
import { UNAVAILABLE_REASON_LABELS } from '../../model/rackOperationsPresentation'
import type { SectionStatus, UnavailableReason } from '../../types/rackOperations'

interface OpsSectionFrameProps {
  id: string
  title: string
  status: SectionStatus
  /** 헤더 우측 요약(건수·배지) */
  summary?: ReactNode
  errorMessage?: string | null
  unavailableReason?: UnavailableReason | null
  /** error 상태에서 이전 값이 있으면 본문을 유지하고 경고 줄만 얹는다 */
  hasPreviousData?: boolean
  onRetry?: () => void
  children?: ReactNode
}

/**
 * 패널 섹션 프레임 (specs/019 FR-061, ui-contract §12.3).
 * 섹션마다 독립 상태 — loading(Skeleton) / error(이전 값 유지 + alert + 재시도) / unavailable(사유 한 줄, 값 없음).
 * 설치 innogrid MultiAccordion 은 항목 value 계약이 문서화되지 않아(navigation R-010 동일 판정) 항상 펼친 semantic section 으로 구성한다.
 */
export default function OpsSectionFrame({
  id, title, status, summary, errorMessage, unavailableReason, hasPreviousData = false, onRetry, children,
}: OpsSectionFrameProps) {
  const headingId = `${id}-heading`
  return (
    <section aria-labelledby={headingId} aria-busy={status === 'loading'} className="flex flex-col gap-2 border-b border-gray-50 py-3 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <h3 id={headingId} className="text-[13px] font-semibold text-gray-900">{title}</h3>
        {summary !== undefined && <div className="flex items-center gap-1 text-[12px] text-gray-600">{summary}</div>}
      </div>

      {status === 'loading' && (
        <Skeleton variant="pulse" active aria-label={`${title} 불러오는 중`}>
          <div className="h-[42px] w-full" />
        </Skeleton>
      )}

      {status === 'error' && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-[4px] bg-red-50 px-2 py-1">
          <span className="text-[12px] font-medium text-red-500">{errorMessage ?? UNAVAILABLE_REASON_LABELS['fetch-failed']}</span>
          {onRetry !== undefined && (
            <Button size="small" color="secondary" onClick={onRetry}>재시도</Button>
          )}
        </div>
      )}

      {status === 'unavailable' && (
        <p className="text-[12px] font-medium text-gray-400">
          <Badge color="neutral">미제공</Badge>
          <span className="ml-1.5">{unavailableReason === null || unavailableReason === undefined ? '' : UNAVAILABLE_REASON_LABELS[unavailableReason]}</span>
        </p>
      )}

      {(status === 'success' || status === 'idle' || (status === 'error' && hasPreviousData) || status === 'unavailable') && children}
    </section>
  )
}
