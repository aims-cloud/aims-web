import type { UnavailableReason } from '../../types/rackOperations'
import OpsSectionFrame from './OpsSectionFrame'

/**
 * 활성 알람 섹션 (specs/019 FR-060).
 * RACK-LAYOUT-API-UI-DIFF-033/038: 알람 이력은 node resourceId 기준이며 장비와의 연결 키가 없어 비활성.
 * 이름 문자열 유사도 매칭으로 대체하지 않는다. 연결 키 제공 시 features/alarm `fetchHistories` 를 재사용한다(T134).
 */
export default function ActiveAlarmList({ reason }: { reason: UnavailableReason }) {
  return <OpsSectionFrame id="ops-alarms" title="활성 알람" status="unavailable" unavailableReason={reason} />
}
