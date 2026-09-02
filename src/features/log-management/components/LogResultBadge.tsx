import { Badge } from '@innogrid/ui'
import type { LogResult } from '../types/log'
import { LOG_RESULT_COLORS, LOG_RESULT_LABELS } from '../model/logPresentation'

interface LogResultBadgeProps {
  result: LogResult
}

/** 결과 상태 칩 — 텍스트 포함으로 색상 단독 구분을 피한다(FR-004) */
export default function LogResultBadge({ result }: LogResultBadgeProps) {
  return <Badge color={LOG_RESULT_COLORS[result]}>{LOG_RESULT_LABELS[result]}</Badge>
}
