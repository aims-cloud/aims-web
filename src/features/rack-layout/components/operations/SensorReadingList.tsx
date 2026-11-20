import type { UnavailableReason } from '../../types/rackOperations'
import OpsSectionFrame from './OpsSectionFrame'

/**
 * 센서 섹션 (specs/019 FR-057·058).
 * RACK-LAYOUT-API-UI-DIFF-035: 랙/장비 단위 센서 목록 endpoint 가 없다(팬 속도는 GPU 장치 전용).
 * RACK-LAYOUT-API-UI-DIFF-033/034: 노드 온도는 연결 키 제공 전 비활성. 고정 센서 목록을 두고 빈 항목을 채우지 않는다.
 */
export default function SensorReadingList({ reason }: { reason: UnavailableReason }) {
  return <OpsSectionFrame id="ops-sensor" title="센서 최근값" status="unavailable" unavailableReason={reason} />
}
