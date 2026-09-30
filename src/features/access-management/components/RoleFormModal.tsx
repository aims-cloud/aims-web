import { useState } from 'react'
import { Button, Input, Modal, Textarea } from '@innogrid/ui'
import FieldLabel from './FieldLabel'
import type { RoleFormValue } from '../types/access'

interface RoleFormModalProps {
  mode: 'create' | 'edit'
  initialValue?: RoleFormValue
  isSubmitting: boolean
  onSubmit: (value: RoleFormValue) => void
  onClose: () => void
}

/**
 * 역할 생성·수정 Modal (specs/027 ui-contract §5).
 * ACCESS-API-UI-DIFF-016: 수정은 PUT 전체 교체 — 폼이 name·description 을 모두 보유해 유실 없음. 이름 필수(trim)만 검사.
 */
export default function RoleFormModal({ mode, initialValue, isSubmitting, onSubmit, onClose }: RoleFormModalProps) {
  const [name, setName] = useState(initialValue?.name ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '역할 생성' : '역할 수정'}
      size={{ width: 480 }}
      onRequestClose={handleClose}
      action={() => {
        if (!isSubmitting && name.trim() !== '') onSubmit({ name, description })
      }}
      buttonTitle={mode === 'create' ? '생성' : '확인'}
      buttonDisabled={name.trim() === '' || isSubmitting}
      isButtonLoading={isSubmitting}
      subButton={
        <Button color="secondary" onClick={handleClose} disabled={isSubmitting}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>이름</FieldLabel>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="역할명을 입력해주세요." customSize={{ width: '100%' }} />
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
