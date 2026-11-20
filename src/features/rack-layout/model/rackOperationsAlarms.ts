import type { AlarmHistoryItemViewModel, AlarmLevel } from '../../alarm/types/alarm'

/**
 * 활성 알람 판정 (specs/019 FR-060, clarify 2026-11-19 Q4, RACK-LAYOUT-API-UI-DIFF-038).
 * 활성 = 미해제(OPEN | ACKNOWLEDGED) 이면서 억제되지 않은 알람. RESOLVED·inhibited=true 는 제외.
 * status 가 없는 행은 활성으로 세지 않고 `unknownStatusCount` 로 분리한다(추정 금지).
 *
 * 조회·배지·라벨은 features/alarm 을 재사용하고(resource-explorer 선례 — 단방향 import), 판정 규칙만 여기 둔다.
 * 알람 ↔ 장비 연결 키(DIFF-033)가 확정되기 전에는 호출자가 이 함수에 데이터를 넘길 수 없다(T134 차단).
 */
export function isActiveAlarm(item: Pick<AlarmHistoryItemViewModel, 'status' | 'inhibited'>): boolean {
  if (item.status !== 'OPEN' && item.status !== 'ACKNOWLEDGED') return false
  return item.inhibited !== true
}

export interface ActiveAlarmSummary {
  items: AlarmHistoryItemViewModel[]
  byLevel: Record<AlarmLevel, number>
  /** status 누락으로 판정하지 못한 행 수 — "상태 미제공 n건" 으로 별도 표기 */
  unknownStatusCount: number
}

export function toActiveAlarmSummary(items: readonly AlarmHistoryItemViewModel[]): ActiveAlarmSummary {
  const active = items.filter(isActiveAlarm)
  const byLevel: Record<AlarmLevel, number> = { critical: 0, warning: 0, info: 0 }
  active.forEach((it) => { byLevel[it.level] += 1 })
  return {
    items: active,
    byLevel,
    unknownStatusCount: items.filter((it) => it.status === null).length,
  }
}
