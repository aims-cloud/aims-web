import type { BadgeProps } from '@innogrid/ui'
import type { LogEntry, LogResult } from '../types/log'

/** 결과 라벨 — Badge는 텍스트를 포함해 색상 단독 구분을 피한다(FR-004) */
export const LOG_RESULT_LABELS: Record<LogResult, string> = {
  success: '성공',
  failure: '실패',
  inProgress: '진행중',
}

/** Badge 색 — important=초록·error=빨강·normal=파랑 (008·010 렌더 확정 매핑) */
export const LOG_RESULT_COLORS: Record<LogResult, BadgeProps['color']> = {
  success: 'important',
  failure: 'error',
  inProgress: 'normal',
}

/** 값 없는 필드는 "-" (FR-003) */
export function displayValue(value: string | null): string {
  return value === null || value === '' ? '-' : value
}

/** 하단 패널·상세의 사용자 표기 — '관리자 (superadmin)' (Figma 10:40760) */
export function formatUser(entry: LogEntry): string {
  return `${entry.userDisplayName} (${entry.userId})`
}
