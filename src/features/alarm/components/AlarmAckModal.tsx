import { useState } from 'react'
import { Button, Input, Modal } from '@innogrid/ui'
import { mutationErrorMessage, useAcknowledgeAlarm } from '../api/alarmQueries'
import { LEVEL_LABELS } from '../model/labels'
import type { AlarmHistoryItemViewModel } from '../types/alarm'

interface AlarmAckModalProps {
  item: AlarmHistoryItemViewModel
  onClose: () => void
}

/**
 * 알람 확인 Modal (Figma 10:24848, 480px).
 *
 * ALARM-API-UI-DIFF-010 / ALARM-API-UI-DIFF-032 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 확인 = Modal 닫힘만(Phase 1 순수 UI 데모). "확인"이 해제/종료인지 불명
 * Swagger: POST /histories/{alarmId}/acknowledge { content } — "미확인 알람을 확인 처리", 확인자·시각은 서버 기록.
 *          해제·종료·해결 endpoint 는 화면 태그에 없음(legacy status API 미사용)
 * 처리: 확인 = acknowledge 1종·단방향. 요청 중 버튼 비활성(중복 제출 방지), 성공 시 닫힘 + 목록 갱신(훅), 실패 시 Modal 유지·서버 message 표시
 * 제한: 이미 확인된 알람에 대한 서버 동작 미기재 — unacked 행에서만 열린다
 */
export default function AlarmAckModal({ item, onClose }: AlarmAckModalProps) {
  const [note, setNote] = useState('')
  const acknowledge = useAcknowledgeAlarm()

  const summaryRows: { label: string; value: string }[] = [
    { label: '발생 일시:', value: item.occurredAtText },
    { label: '알람 레벨:', value: LEVEL_LABELS[item.level] },
    { label: '대상 자원 유형:', value: item.resourceType },
    { label: '대상 자원:', value: item.resourceName },
    { label: '기준:', value: item.criterion },
    { label: '관측값:', value: item.observedValue },
  ]

  const handleConfirm = () => {
    if (acknowledge.isPending || note.trim() === '') return
    acknowledge.mutate({ alarmId: item.id, body: { content: note.trim() } }, { onSuccess: onClose })
  }

  return (
    <Modal
      isOpen
      title="알람 확인"
      size={{ width: 480 }}
      onRequestClose={onClose}
      action={handleConfirm}
      buttonTitle="확인"
      buttonDisabled={note.trim() === '' || acknowledge.isPending}
      isButtonLoading={acknowledge.isPending}
      subButton={
        <Button color="secondary" onClick={onClose} disabled={acknowledge.isPending}>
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
            disabled={acknowledge.isPending}
          />
          {acknowledge.isError && (
            <span role="alert" className="text-xs font-medium text-red-500">
              {mutationErrorMessage(acknowledge.error, '알람 확인에 실패했습니다.')}
            </span>
          )}
        </div>
      </div>
    </Modal>
  )
}
