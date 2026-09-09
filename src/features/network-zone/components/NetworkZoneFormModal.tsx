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
  /** edit 모드에서 현재 값을 미리 채운다(FR-024). 최신 조회값을 넘긴다 */
  initialValue?: NetworkZoneFormValue
  /** 요청 중 — 저장 버튼 로딩·닫기 차단(중복 제출 방지) */
  isSubmitting: boolean
  onSubmit: (value: NetworkZoneFormValue) => void
  onClose: () => void
}

/**
 * 네트워크 구역 생성·편집 모달 (생성: Figma 1:41004 — 3:56096.
 * 편집 모달은 Figma 미정의로 생성 모달 구조를 재사용한다 — clarification Q3).
 *
 * NETWORK-ZONE-API-UI-DIFF-002: ZoneRequest{name,description}에 required·길이 제한이 없어 클라이언트 검증은
 *   이름 필수(trim)만 유지한다(FR-016). 서버 거부(4xx message)는 025 공통 토스트가 안내하고 모달·입력값은 유지된다.
 * 열 때마다 조건부 마운트되므로 입력 상태는 닫힘과 함께 폐기된다(FR-017).
 */
export default function NetworkZoneFormModal({
  mode,
  initialValue,
  isSubmitting,
  onSubmit,
  onClose,
}: NetworkZoneFormModalProps) {
  const [name, setName] = useState(initialValue?.name ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '네트워크 구역 생성' : '네트워크 구역 편집'}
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
