import { useState } from 'react'
import { Button, Input, Modal } from '@innogrid/ui'
import type { AlarmHistoryItemViewModel } from '../types/alarm'
import { LEVEL_LABELS } from '../model/labels'

interface AlarmAckModalProps {
  item: AlarmHistoryItemViewModel
  onClose: () => void
}

/**
 * 알람 확인 Modal (Figma 10:24848, 480px).
 * 확인 내용 미입력 시 확인 버튼 비활성. 확인해도 fixture는 변하지 않고
 * Modal만 닫힌다(Clarifications — 순수 UI 데모, research R-06).
 */
export default function AlarmAckModal({ item, onClose }: AlarmAckModalProps) {
  const [note, setNote] = useState('')

  const summaryRows: { label: string; value: string }[] = [
    { label: '발생 일시:', value: item.occurredAtText },
    { label: '알람 레벨:', value: LEVEL_LABELS[item.level] },
    { label: '대상 자원 유형:', value: item.resourceType },
    { label: '대상 자원:', value: item.resourceName },
    { label: '기준:', value: item.criterion },
    { label: '관측값:', value: item.observedValue },
  ]

  return (
    <Modal
      isOpen
      title="알람 확인"
      size={{ width: 480 }}
      onRequestClose={onClose}
      action={onClose}
      buttonTitle="확인"
      buttonDisabled={note.trim() === ''}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5 rounded bg-gray-25 px-5 pt-4 pb-5">
          {summaryRows.map((row) => (
            <div key={row.label} className="flex items-center gap-1 text-[13px] font-medium">
              <span className="text-gray-300">{row.label}</span>
              <span className="text-gray-600">{row.value}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-start gap-0.5">
            <span className="text-[13px] font-semibold text-gray-900">확인 내용</span>
            <span className="text-[13px] font-semibold text-red-500">*</span>
          </div>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="확인 내용을 입력해주세요."
            description="확인 내용 입력 시 확인자와 확인 시각이 저장됩니다."
            customSize={{ width: '100%' }}
          />
        </div>
      </div>
    </Modal>
  )
}
