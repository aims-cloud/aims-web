import { Modal } from '@innogrid/ui'
import type { AlarmHistoryItemViewModel } from '../types/alarm'
import AlarmLevelBadge from './AlarmLevelBadge'
import KeyValueTable from './KeyValueTable'

interface AlarmAckHistoryModalProps {
  /** ack.status === 'acked'인 항목에서 열린다 (unacked면 확인 정보를 '-'로 표시) */
  item: AlarmHistoryItemViewModel
  onClose: () => void
}

/** 알람 확인 내역 Modal (Figma 10:24910, 720px) — 확인된 알람의 확인 정보 조회 */
export default function AlarmAckHistoryModal({ item, onClose }: AlarmAckHistoryModalProps) {
  const acked = item.ack.status === 'acked' ? item.ack : null

  return (
    <Modal isOpen title="알람 확인 내역" size={{ width: 720 }} onRequestClose={onClose}>
      <KeyValueTable
        labelWidth={120}
        rows={[
          [
            { label: '발생 일시', value: item.occurredAtText },
            { label: '알람 레벨', value: <AlarmLevelBadge level={item.level} /> },
          ],
          [
            { label: '대상 자원 유형', value: item.resourceType },
            { label: '대상 자원', value: item.resourceName },
          ],
          [
            { label: '기준', value: item.criterion },
            { label: '관측값', value: item.observedValue },
          ],
          [
            { label: '확인 일시', value: acked?.ackedAtText ?? '-' },
            { label: '확인자', value: acked?.ackedBy ?? '-' },
          ],
          [{ label: '확인 내용', value: acked?.note ?? '-' }],
        ]}
      />
    </Modal>
  )
}
