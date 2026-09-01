import { useState } from 'react'
import { Button, Input, Modal, Select, Textarea } from '@innogrid/ui'
import type { SubnetFormValue } from '../types/subnet'
import type { ZoneOption } from './SubnetToolbar'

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

interface SubnetFormModalProps {
  mode: 'create' | 'edit'
  /** 네트워크 구역 선택지 — 페이지가 구역 fixture로 생성해 주입한다(research R-02). */
  zoneOptions: ZoneOption[]
  /** edit 모드에서 현재 값을 미리 채운다(FR-027). */
  initialValue?: SubnetFormValue
  onClose: () => void
}

/**
 * 서브넷 생성·수정 모달 (생성: Figma 1:45537.
 * 수정 모달은 Figma 미정의로 생성 모달 구조를 재사용한다 — clarification Q2).
 *
 * 필수 3항목(구역·CIDR·게이트웨이)의 입력 여부만 판정한다 —
 * CIDR·IP 형식 검증은 Figma에 오류 표현이 없어 구현하지 않는다(FR-017).
 * 확정해도 목록 데이터는 변하지 않는다(FR-019, clarification Q1).
 */
export default function SubnetFormModal({
  mode,
  zoneOptions,
  initialValue,
  onClose,
}: SubnetFormModalProps) {
  const [zoneOption, setZoneOption] = useState<ZoneOption | null>(
    zoneOptions.find((option) => option.value === initialValue?.zoneId) ?? null,
  )
  const [cidr, setCidr] = useState(initialValue?.cidr ?? '')
  const [gateway, setGateway] = useState(initialValue?.gateway ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')

  const isIncomplete = zoneOption === null || cidr.trim() === '' || gateway.trim() === ''

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '서브넷 생성' : '서브넷 편집'}
      size={{ width: 480 }}
      onRequestClose={onClose}
      action={onClose}
      buttonTitle={mode === 'create' ? '생성' : '확인'}
      buttonDisabled={isIncomplete}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>네트워크 구역</FieldLabel>
          <Select
            options={zoneOptions}
            value={zoneOption}
            onChange={(next) => setZoneOption(next)}
            placeholder="선택해주세요."
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>서브넷 (CIDR)</FieldLabel>
          <Input
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            placeholder="192.168.0.0/24"
            description="서브넷의 주소 범위를 지정하는 CIDR을 입력합니다."
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>기본 게이트웨이</FieldLabel>
          <Input
            value={gateway}
            onChange={(e) => setGateway(e.target.value)}
            placeholder="192.168.0.1"
            description="서브넷 내 트래픽이 외부와 통신할 때 사용할 기본 게이트웨이를 입력합니다."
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
