import type { BadgeProps } from '@innogrid/ui'
import type { Scheduler, SchedulerRun, SchedulerStatus } from '../types/scheduler'

/**
 * 처리 상태 표시 규칙 단일 관리 — 목록·하단 패널·상세·실행 이력이 공유한다(FR-006).
 * 색 매핑은 Figma 시각 기준(research R-1f): Completed 배지가 초록이라 설치본에서
 * 초록으로 렌더되는 'important'를 쓴다(스펙 문구의 'normal 계열'은 토큰명 오기 판정).
 */
export const SCHEDULER_STATUS_COLORS: Record<SchedulerStatus, BadgeProps['color']> = {
  Completed: 'important', // 초록
  Running: 'normal', // 파랑
  Failed: 'error', // 빨강
  Pending: 'neutral', // 회색
}

/** 표시 문구는 fixture 원문 영문 그대로(Figma "Completed" pill — R-1a). */
export const SCHEDULER_STATUS_LABELS: Record<SchedulerStatus, string> = {
  Completed: 'Completed',
  Running: 'Running',
  Failed: 'Failed',
  Pending: 'Pending',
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

/** 'YYYY-MM-DD HH:mm:ss' — 즉시 실행 생성분 시각 포맷(015 선례). */
export function toFullText(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`
}

/** 정렬용 timestamp — 값 없음은 -1로 최하위(013 선례). */
export function toTimestamp(value: string | null): number {
  if (value === null) return -1
  const time = new Date(value.replace(' ', 'T')).getTime()
  return Number.isNaN(time) ? -1 : time
}

/** 목록 검색 — 스케줄 ID·스케줄명·리소스 종류·설명 부분 일치, 대소문자 무시(FR-004). */
export function filterSchedulers(items: Scheduler[], keyword: string): Scheduler[] {
  const query = keyword.trim().toLowerCase()
  if (query === '') return items
  return items.filter((item) =>
    [item.id, item.name, item.resourceType, item.description].some((field) =>
      field.toLowerCase().includes(query),
    ),
  )
}

/** 실행 이력 검색 — 텍스트 컬럼(스케줄 ID·시각·상태·메시지) 부분 일치. */
export function filterRuns(items: SchedulerRun[], keyword: string): SchedulerRun[] {
  const query = keyword.trim().toLowerCase()
  if (query === '') return items
  return items.filter((item) =>
    [item.schedulerId, item.startedAt, item.endedAt ?? '', item.status, item.message ?? ''].some(
      (field) => field.toLowerCase().includes(query),
    ),
  )
}
