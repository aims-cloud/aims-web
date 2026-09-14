import type { BadgeProps } from '@innogrid/ui'
import type { SchedulerRun, SchedulerStatus } from '../types/scheduler'

/**
 * 처리 상태 표시 규칙 단일 관리 — 목록·하단 패널·상세·실행 이력이 공유한다(FR-006).
 * 색 매핑은 Figma 시각 기준(research R-1f): Completed 배지가 초록이라 설치본에서
 * 초록으로 렌더되는 'important'를 쓴다(스펙 문구의 'normal 계열'은 토큰명 오기 판정).
 * SCHEDULER-API-UI-DIFF-004: 서버 enum 밖의 값은 Unknown(중립) + 원문 병기 — Completed로 위장하지 않는다.
 */
export const SCHEDULER_STATUS_COLORS: Record<SchedulerStatus, BadgeProps['color']> = {
  Completed: 'important', // 초록
  Running: 'normal', // 파랑
  Failed: 'error', // 빨강
  Pending: 'neutral', // 회색 — 실행 전(lastRunStatus null)
  Unknown: 'neutral',
}

/** 표시 문구는 영문 원문 그대로(Figma "Completed" pill — R-1a). */
export const SCHEDULER_STATUS_LABELS: Record<SchedulerStatus, string> = {
  Completed: 'Completed',
  Running: 'Running',
  Failed: 'Failed',
  Pending: 'Pending',
  Unknown: 'Unknown',
}

/** 자동 실행·사용 여부 읽기 표기 — 내부 boolean, 화면 예/아니오(FR-029). */
export function formatBoolean(value: boolean): string {
  return value ? '예' : '아니오'
}

/** 값 없음(null·빈 문자열)은 '-'로 표시한다(011~016 표기 규칙). */
export function displayValue(value: string | null): string {
  if (value === null) return '-'
  const trimmed = value.trim()
  return trimmed === '' ? '-' : trimmed
}

/**
 * SCHEDULER-API-UI-DIFF-019: 실행 이력 검색 — 서버에 keyword 파라미터가 없어 **현재 페이지 응답** 안에서만 클라이언트 필터한다
 *   (Clarify 2026-09-14 Q3, placeholder "현재 페이지에서 검색"). 전체 검색처럼 표시하지 않는다.
 */
export function filterRuns(items: SchedulerRun[], keyword: string): SchedulerRun[] {
  const query = keyword.trim().toLowerCase()
  if (query === '') return items
  return items.filter((item) =>
    [item.scheduleKey, item.startedAt, item.endedAt ?? '', item.status, item.message ?? ''].some((field) =>
      field.toLowerCase().includes(query),
    ),
  )
}
