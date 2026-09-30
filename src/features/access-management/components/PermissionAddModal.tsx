import { useState } from 'react'
import { Button, Input, Modal, Textarea } from '@innogrid/ui'
import FieldLabel from './FieldLabel'
import type { PermissionFormValue } from '../types/access'

interface PermissionAddModalProps {
  roleName: string
  isSubmitting: boolean
  onSubmit: (value: PermissionFormValue) => void
  onClose: () => void
}

/**
 * 권한 추가 Modal (specs/027 ui-contract §6).
 * ACCESS-API-UI-DIFF-012: CreatePermissionRequest{resource*, action*, description} — 후보 목록 API 없음 → 자유 입력, 필수값만 검사.
 * 중복·허용값은 서버 응답(409·4xx message → 공통 토스트, Modal 유지).
 */
export default function PermissionAddModal({ roleName, isSubmitting, onSubmit, onClose }: PermissionAddModalProps) {
  const [resource, setResource] = useState('')
  const [action, setAction] = useState('')
  const [description, setDescription] = useState('')

  const missingRequired = resource.trim() === '' || action.trim() === ''

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  return (
    <Modal
      isOpen
      title={`권한 추가 — ${roleName}`}
      size={{ width: 480 }}
      onRequestClose={handleClose}
      action={() => {
        if (!isSubmitting && !missingRequired) onSubmit({ resource, action, description })
      }}
      buttonTitle="추가"
      buttonDisabled={missingRequired || isSubmitting}
      isButtonLoading={isSubmitting}
      subButton={
        <Button color="secondary" onClick={handleClose} disabled={isSubmitting}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>리소스</FieldLabel>
          <Input value={resource} onChange={(e) => setResource(e.target.value)} placeholder="예: vm" customSize={{ width: '100%' }} />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>액션</FieldLabel>
          <Input value={action} onChange={(e) => setAction(e.target.value)} placeholder="예: create" customSize={{ width: '100%' }} />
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
