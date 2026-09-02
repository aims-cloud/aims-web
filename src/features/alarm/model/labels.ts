import type { AlarmLevel } from '../types/alarm'

/** 알람 레벨 표시 라벨 — 칩·Modal·요약이 공유 (컴포넌트 파일 밖: react-refresh 규칙) */
export const LEVEL_LABELS: Record<AlarmLevel, string> = {
  critical: '심각',
  warning: '주의',
  info: '정보',
}
