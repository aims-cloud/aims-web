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

/** SUBNET-API-UI-DIFF-010: `PUT /network/subnets/{id}` description "게이트웨이/설명 수정 (CIDR·구역은 불변)" */
const IMMUTABLE_HINT = '생성 후 변경할 수 없습니다.'

interface SubnetFormModalProps {
  mode: 'create' | 'edit'
  /** SUBNET-API-UI-DIFF-005: 네트워크 구역 선택지 — 페이지가 `GET /network/zones` 결과로 생성해 주입한다(research R-02). */
  zoneOptions: ZoneOption[]
  zonesLoading?: boolean
  zonesError?: boolean
  /** edit 모드에서 현재(최신 조회) 값을 미리 채운다(FR-027). */
  initialValue?: SubnetFormValue
  /** 요청 중 — 저장 버튼 로딩·닫기 차단(중복 제출 방지) */
  isSubmitting: boolean
  onSubmit: (value: SubnetFormValue) => void
  onClose: () => void
}

/**
 * 서브넷 생성·수정 모달 (생성: Figma 1:45537.
 * 수정 모달은 Figma 미정의로 생성 모달 구조를 재사용한다 — clarification Q2).
 *
 * SUBNET-API-UI-DIFF-009·013: 필수 3항목(구역·CIDR·게이트웨이)의 **존재 여부만** 판정한다(FR-017 유지). CIDR/IP 형식·prefix·
 *   중복·겹침·게이트웨이 범위는 Swagger에 정책이 없어 서버 판정에 맡기고, 서버 4xx message는 025 공통 토스트가 안내한다.
 *   실패 시 모달·입력값은 유지된다. 게이트웨이 필수 표시는 Figma 기준(required 계약 미기재).
 * SUBNET-API-UI-DIFF-010: 수정 모드에서 구역·CIDR은 비활성(읽기 전용) + 안내(Clarify 2026-09-09 Q1=A). 요청에는 현재값이 그대로 담긴다.
 * 열 때마다 조건부 마운트되므로 입력 상태는 닫힘과 함께 폐기된다(FR-018).
 */
export default function SubnetFormModal({
  mode,
  zoneOptions,
  zonesLoading = false,
  zonesError = false,
  initialValue,
  isSubmitting,
  onSubmit,
  onClose,
}: SubnetFormModalProps) {
  const isEdit = mode === 'edit'
  const [zoneOption, setZoneOption] = useState<ZoneOption | null>(
    zoneOptions.find((option) => option.value === initialValue?.zoneId) ??
      // 편집 대상의 구역이 옵션 목록에 없어도(구역 목록 오류 등) 현재 값을 잃지 않도록 표시용 옵션을 보강한다
      (initialValue?.zoneId ? { value: initialValue.zoneId, label: initialValue.zoneId } : null),
  )
  const [cidr, setCidr] = useState(initialValue?.cidr ?? '')
  const [gateway, setGateway] = useState(initialValue?.gateway ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')

  const isIncomplete = zoneOption === null || cidr.trim() === '' || gateway.trim() === ''

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  return (
    <Modal
      isOpen
      title={isEdit ? '서브넷 편집' : '서브넷 생성'}
      size={{ width: 480 }}
      onRequestClose={handleClose}
      action={() => {
        if (isSubmitting || isIncomplete || zoneOption === null) return
        onSubmit({ zoneId: zoneOption.value, cidr, gateway, description })
      }}
      buttonTitle={isEdit ? '확인' : '생성'}
      buttonDisabled={isIncomplete || isSubmitting}
      isButtonLoading={isSubmitting}
      subButton={
        <Button color="secondary" onClick={handleClose} disabled={isSubmitting}>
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
            placeholder={zonesError ? '네트워크 구역을 불러오지 못했습니다.' : '선택해주세요.'}
            isLoading={zonesLoading}
            isError={zonesError}
            isDisabled={isEdit || zonesError}
            description={isEdit ? IMMUTABLE_HINT : undefined}
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>서브넷 (CIDR)</FieldLabel>
          <Input
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            placeholder="192.168.0.0/24"
            description={isEdit ? IMMUTABLE_HINT : '서브넷의 주소 범위를 지정하는 CIDR을 입력합니다.'}
            disabled={isEdit}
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
