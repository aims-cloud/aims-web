import { Modal } from '@innogrid/ui'
import { alarmErrorMessage, useAlarmAcknowledgement } from '../api/alarmQueries'
import AlarmLevelBadge from './AlarmLevelBadge'
import KeyValueTable from './KeyValueTable'

interface AlarmAckHistoryModalProps {
  alarmId: string
  onClose: () => void
}

/**
 * 알람 확인 내역 Modal (Figma 10:24910, 720px).
 *
 * ALARM-API-UI-DIFF-011 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 확인 정보가 행에 내장(Phase 1 fixture ack.acked)
 * Swagger: GET /histories/{alarmId}/acknowledgement — 발생 정보 + acknowledgedAt/By/content
 * 처리: Modal 열 때 지연 조회. 로딩·오류 상태 표시. KV 9항목은 응답 9필드와 1:1
 * 제한: 없음
 */
export default function AlarmAckHistoryModal({ alarmId, onClose }: AlarmAckHistoryModalProps) {
  const detail = useAlarmAcknowledgement(alarmId)

  return (
    <Modal isOpen title="알람 확인 내역" size={{ width: 720 }} onRequestClose={onClose}>
      {detail.isPending && <p className="text-[13px] font-medium text-gray-600">확인 내역을 불러오는 중입니다.</p>}
      {detail.isError && (
        <p role="alert" className="text-[13px] font-medium text-gray-600">
          {alarmErrorMessage(detail.error)}
        </p>
      )}
      {detail.isSuccess && (
        <KeyValueTable
          labelWidth={120}
          rows={[
            [
              { label: '발생 일시', value: detail.data.occurredAtText },
              { label: '알람 레벨', value: <AlarmLevelBadge level={detail.data.level} /> },
            ],
            [
              { label: '대상 자원 유형', value: detail.data.resourceType },
              { label: '대상 자원', value: detail.data.resourceName },
            ],
            [
              { label: '기준', value: detail.data.criterion },
              { label: '관측값', value: detail.data.observedValue },
            ],
            [
              { label: '확인 일시', value: detail.data.ackedAtText },
              { label: '확인자', value: detail.data.ackedBy },
            ],
            [{ label: '확인 내용', value: detail.data.note }],
          ]}
        />
      )}
    </Modal>
  )
}
