import { useState } from 'react'
import { Button, Input, Modal, Textarea } from '@innogrid/ui'
import type { NetworkZoneFormValue } from '../types/networkZone'

interface FieldLabelProps {
  children: string
  required?: boolean
}

// 입력 필드 라벨 — innogrid-ui Label은 MCP에 문서화되지 않아 사용하지 않는다
// (constitution I). Figma 입력 필드_타이틀(13px SemiBold + red/500 필수 마크) 재현.
function FieldLabel({ children, required = false }: FieldLabelProps) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

interface NetworkZoneFormModalProps {
  mode: 'create' | 'edit'
  /** edit 모드에서 현재 값을 미리 채운다(FR-024). */
  initialValue?: NetworkZoneFormValue
  onClose: () => void
}

/**
 * 네트워크 구역 생성·편집 모달 (생성: Figma 1:41004 — 3:56096.
 * 편집 모달은 Figma 미정의로 생성 모달 구조를 재사용한다 — clarification Q3).
 *
 * 확정해도 목록 데이터는 변하지 않으며(UI 흐름만 — clarification Q1),
 * 서버 저장 성공을 가장하는 메시지를 표시하지 않는다(FR-018).
 * 열 때마다 조건부 마운트되므로 입력 상태는 닫힘과 함께 폐기된다(FR-017).
 */
export default function NetworkZoneFormModal({
  mode,
  initialValue,
  onClose,
}: NetworkZoneFormModalProps) {
  const [name, setName] = useState(initialValue?.name ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '네트워크 구역 생성' : '네트워크 구역 편집'}
      size={{ width: 480 }}
      onRequestClose={onClose}
      action={onClose}
      buttonTitle={mode === 'create' ? '생성' : '확인'}
      buttonDisabled={name.trim() === ''}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>이름</FieldLabel>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="네트워크 구역 이름을 입력해주세요."
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel>설명</FieldLabel>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="설명을 입력해주세요."
            customSize={{ width: '100%', height: 80 }}
          />
        </div>
      </div>
    </Modal>
  )
}
