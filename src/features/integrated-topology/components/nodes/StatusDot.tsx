import { TONE_DOT_CLASS, TONE_TEXT_CLASS } from '../../model/statusPresentation'
import type { DisplayStatus } from '../../types/topology'

interface StatusDotProps {
  status: DisplayStatus
  /** 카드 헤더(11px) / 행(11px) 공통. */
  className?: string
}

/**
 * 상태 점 + 텍스트 병기 (FR-014·SC-007). 색만으로 구분하지 않는다.
 * innogrid-ui Badge는 카드 헤더 밀도에 맞지 않아 점 표기는 직접 구현(CollectStatusPanel 선례).
 */
export default function StatusDot({ status, className = '' }: StatusDotProps) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-[11px] ${TONE_TEXT_CLASS[status.tone]} ${className}`}>
      <span aria-hidden="true" className={`size-2 rounded-full ${TONE_DOT_CLASS[status.tone]}`} />
      <span className="truncate" title={status.text}>
        {status.text}
      </span>
    </span>
  )
}
