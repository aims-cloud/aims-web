import { useState } from 'react'
import { Button, FileInput, Modal, NumberField, Select, Textarea } from '@innogrid/ui'
import {
  isAdjustmentDraftSubmittable,
  isValidAdjustmentAmount,
} from '../model/billingAdjustmentValidation'
import type {
  AdjustmentDirection,
  BillingAdjustment,
  BillingAdjustmentDraft,
} from '../types/billingCharge'

// 입력 필드 라벨 — innogrid-ui Label은 MCP에 문서화되지 않아 사용하지 않는다
// (constitution I, 005/014 선례). Figma 입력 필드_타이틀(13px SemiBold + red/500 필수 마크) 재현.
function FieldLabel({ children, required = false }: { children: string; required?: boolean }) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

interface DirectionOption {
  value: AdjustmentDirection
  label: string
}

/** 증감 방향 — 음수를 직접 입력하지 않고 방향과 절댓값을 분리한다(FR-029). */
const DIRECTION_OPTIONS: DirectionOption[] = [
  { value: 'increase', label: '+' },
  { value: 'decrease', label: '-' },
]

type BillingAdjustmentFormModalProps = (
  | { mode: 'create' }
  | { mode: 'edit'; target: BillingAdjustment }
) & {
  onClose: () => void
  /** isAdjustmentDraftSubmittable 통과 시에만 호출된다 — repository 반영은 패널 책임. */
  onSubmit: (draft: BillingAdjustmentDraft) => void
}

/**
 * 금액 보정 생성·편집 모달 (생성: Figma 26:80104 — width 720, 방향 56 + 금액 140 + '원'.
 * 편집 모달은 Figma 미정의로 생성 모달 구조를 재사용한다 — FR-032, 005/014 선례).
 *
 * 금액은 0보다 큰 정수만 유효(0원 불허 — Clarifications), 사유 필수, 첨부 선택(FR-029/030).
 * 실제 업로드 없이 선택한 File을 세션에서만 유지한다(FR-034).
 * 열 때마다 조건부 마운트되므로 입력 상태는 닫힘과 함께 폐기된다.
 */
export default function BillingAdjustmentFormModal(props: BillingAdjustmentFormModalProps) {
  const { mode, onClose, onSubmit } = props
  const target = mode === 'edit' ? props.target : undefined

  const [direction, setDirection] = useState<DirectionOption>(
    DIRECTION_OPTIONS.find((option) => option.value === target?.direction) ?? DIRECTION_OPTIONS[0],
  )
  const [amount, setAmount] = useState<number>(target?.amount ?? 0)
  const [reason, setReason] = useState(target?.reason ?? '')
  // edit 프리필: 기존 첨부 메타를 이름만 가진 placeholder File로 표시한다(FileInput은
  // File 배열을 요구 — R-2). 사용자가 첨부를 건드리지 않으면 기존 메타를 그대로 유지한다.
  const [files, setFiles] = useState<File[]>(() =>
    target?.attachment ? [new File([], target.attachment.name)] : [],
  )
  const [attachmentTouched, setAttachmentTouched] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  const buildDraft = (): BillingAdjustmentDraft => ({
    direction: direction.value,
    amount,
    reason,
    attachment: attachmentTouched ? (files[0] ?? null) : (target?.attachment ?? files[0] ?? null),
  })

  const amountValid = isValidAdjustmentAmount(amount)
  const draft = buildDraft()

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '금액 보정 생성' : '금액 보정 편집'}
      size={{ width: 720 }}
      onRequestClose={onClose}
      action={() => onSubmit(draft)}
      buttonTitle={mode === 'create' ? '생성' : '확인'}
      buttonDisabled={!isAdjustmentDraftSubmittable(draft)}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>금액</FieldLabel>
          <div className="flex items-center gap-1.5">
            <Select
              aria-label="증감 방향"
              options={DIRECTION_OPTIONS}
              value={direction}
              onChange={(next) => {
                if (next !== null) setDirection(next)
              }}
              customSize={{ width: 56 }}
            />
            <NumberField
              id="billing-adjustment-amount"
              aria-label="보정 금액(원)"
              value={amount}
              onChange={(_, next) => setAmount(next)}
              min={1}
              customSize={{ width: 140 }}
              unit="원"
              variant={amountValid ? 'default' : 'err'}
              aria-invalid={!amountValid}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>사유</FieldLabel>
          <Textarea
            aria-label="보정 사유"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="사유를 입력해주세요."
            customSize={{ width: '100%', height: 80 }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel>첨부 파일</FieldLabel>
          <FileInput
            files={files}
            onAddFile={(nextFiles) => {
              setFiles(nextFiles)
              setAttachmentTouched(true)
              setFileError(null)
            }}
            onDeleteFile={({ fileIndex }) => {
              setFiles((prev) => prev.filter((_, index) => index !== fileIndex))
              setAttachmentTouched(true)
            }}
            onError={({ errorMessage }) => setFileError(errorMessage)}
          />
          {fileError !== null && <p className="text-[13px] text-red-500">{fileError}</p>}
        </div>
      </div>
    </Modal>
  )
}
