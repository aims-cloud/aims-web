import { useState } from 'react'
import { Button, Input, Modal, Password } from '@innogrid/ui'
import FieldLabel from './FieldLabel'
import type { UserCreateFormValue, UserEditFormValue } from '../types/access'

type UserFormModalProps =
  | {
      mode: 'create'
      isSubmitting: boolean
      onSubmit: (value: UserCreateFormValue) => void
      onClose: () => void
    }
  | {
      mode: 'edit'
      /** 편집 대상 — 이메일은 읽기 전용 표시(DIFF-007) */
      email: string
      initialValue: UserEditFormValue
      isSubmitting: boolean
      onSubmit: (value: UserEditFormValue) => void
      onClose: () => void
    }

/**
 * 사용자 생성·수정 Modal (specs/027 ui-contract §4).
 * - ACCESS-API-UI-DIFF-008: 비밀번호 클라이언트 규칙 없음(빈 값만 검사). 값은 이 컴포넌트의 state 에만 있고 닫힘과 함께 폐기된다(조건부 마운트).
 * - ACCESS-API-UI-DIFF-007: 편집은 이름·소속 기관만. 비밀번호 필드 없음.
 * 실패 시 Modal·입력값 유지(025 공통 토스트가 사유 안내), 성공 콜백에서만 닫는다.
 */
export default function UserFormModal(props: UserFormModalProps) {
  const { mode, isSubmitting, onClose } = props
  const initial = mode === 'edit' ? props.initialValue : { name: '', organization: '' }
  const [email, setEmail] = useState(mode === 'edit' ? props.email : '')
  const [password, setPassword] = useState('')
  const [name, setName] = useState(initial.name)
  const [organization, setOrganization] = useState(initial.organization)

  const missingRequired = name.trim() === '' || (mode === 'create' && (email.trim() === '' || password === ''))

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  const submit = () => {
    if (isSubmitting || missingRequired) return
    if (props.mode === 'create') props.onSubmit({ email, password, name, organization })
    else props.onSubmit({ name, organization })
  }

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '사용자 생성' : '사용자 수정'}
      size={{ width: 480 }}
      onRequestClose={handleClose}
      action={submit}
      buttonTitle={mode === 'create' ? '생성' : '확인'}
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
          <FieldLabel required={mode === 'create'}>이메일</FieldLabel>
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="이메일을 입력해주세요."
            disabled={mode === 'edit'}
            autoComplete="off"
            customSize={{ width: '100%' }}
          />
        </div>
        {mode === 'create' && (
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>초기 비밀번호</FieldLabel>
            <Password
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="초기 비밀번호를 입력해주세요."
              autoComplete="new-password"
              customSize={{ width: '100%' }}
            />
          </div>
        )}
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>이름</FieldLabel>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름을 입력해주세요." customSize={{ width: '100%' }} />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel>소속 기관</FieldLabel>
          <Input
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="소속 기관을 입력해주세요."
            customSize={{ width: '100%' }}
          />
        </div>
      </div>
    </Modal>
  )
}
