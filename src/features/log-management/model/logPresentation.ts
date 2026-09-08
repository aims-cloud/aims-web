import type { BadgeProps } from '@innogrid/ui'
import type { LogEntry, LogResult } from '../types/log'

/** 결과 라벨 — Badge는 텍스트를 포함해 색상 단독 구분을 피한다(FR-004). 2종(DIFF-001) */
export const LOG_RESULT_LABELS: Record<LogResult, string> = {
  success: '성공',
  failure: '실패',
}

/** Badge 색 — important=초록·error=빨강 (008·010 렌더 확정 매핑) */
export const LOG_RESULT_COLORS: Record<LogResult, BadgeProps['color']> = {
  success: 'important',
  failure: 'error',
}

/** 상세 조회 오류 문구 — 하단 패널·상세 페이지 공용 (FR-032·035, LOG-API-UI-DIFF-011) */
export const DETAIL_ERROR_MESSAGES = {
  'not-found': '존재하지 않는 로그입니다. 로그 관리 목록에서 다시 선택해주세요.',
  forbidden: '로그를 조회할 권한이 없습니다.',
  server: '로그를 불러오지 못했습니다.',
} as const

/** 값 없는 필드는 "-" (FR-003). null·'' 모두 "-" (LOG-API-UI-DIFF-010 — nullable 미선언 대응) */
export function displayValue(value: string | null): string {
  return value === null || value === '' ? '-' : value
}

/**
 * 하단 패널·상세의 사용자 표기 — '관리자 (superadmin)' (Figma 10:40760).
 * 목록 응답에는 userId 가 없어 이름만 표시된다(LOG-API-UI-DIFF-002) — 패널·상세는 상세 응답을 쓰므로 id 포함.
 */
export function formatUser(entry: LogEntry): string {
  return entry.userId === null ? entry.userDisplayName : `${entry.userDisplayName} (${entry.userId})`
}
