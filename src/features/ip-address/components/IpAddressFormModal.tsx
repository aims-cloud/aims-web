import { useState } from 'react'
import { Button, Modal, RadioGroupButton, Select, Textarea } from '@innogrid/ui'
import type { IpAddressFormValue } from '../types/ipAddress'
import type { FilterOption } from './IpAddressToolbar'
import IpOctetInput, { type IpOctets } from './IpOctetInput'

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

const METHOD_OPTIONS = [
  { label: '단일', value: 'single' },
  { label: '범위', value: 'range' },
]

interface IpAddressFormModalProps {
  mode: 'create' | 'edit'
  /** 네트워크 구역 선택지 — 페이지가 주입한다(research R-02). */
  zoneOptions: FilterOption[]
  /** 구역별 서브넷 선택지 — 페이지가 계산 함수를 주입한다. */
  getSubnetOptions: (zoneId: string) => FilterOption[]
  /** edit 모드에서 현재 값을 미리 채운다(FR-023). */
  initialValue?: IpAddressFormValue
  onClose: () => void
}

/**
 * IP 주소 생성·수정 모달 (생성: Figma 3:57269.
 * 수정 모달은 Figma 미정의로 생성 모달 구조를 재사용한다 — 확립된 방식).
 *
 * - 생성 방식 라디오는 단일/범위 전환만 동작한다(범위 전용 UI는 Figma 미정의 — Q3).
 * - 서브넷 선택은 구역 종속 — 구역 선택 전 비활성(isDisabled — plan Complexity
 *   Tracking에 정당화된 예외), 구역 변경 시 초기화(FR-015).
 * - IP 주소 필드 하단의 Figma 안내문(게이트웨이 문구)은 오기로 판단해 표시하지
 *   않는다(spec Assumptions).
 * - 필수 판정 외 IP 형식 검증은 하지 않는다(FR-016·018). 확정해도 목록은 불변(Q1).
 */
export default function IpAddressFormModal({
  mode,
  zoneOptions,
  getSubnetOptions,
  initialValue,
  onClose,
}: IpAddressFormModalProps) {
  const [method, setMethod] = useState<IpAddressFormValue['method']>(
    initialValue?.method ?? 'single',
  )
  const [zoneOption, setZoneOption] = useState<FilterOption | null>(
    zoneOptions.find((option) => option.value === initialValue?.zoneId) ?? null,
  )
  const [subnetOption, setSubnetOption] = useState<FilterOption | null>(() => {
    if (initialValue?.zoneId == null) return null
    return (
      getSubnetOptions(initialValue.zoneId).find(
        (option) => option.value === initialValue.subnetId,
      ) ?? null
    )
  })
  const [octets, setOctets] = useState<IpOctets>(initialValue?.octets ?? ['', '', '', ''])
  const [description, setDescription] = useState(initialValue?.description ?? '')

  const subnetOptions = zoneOption === null ? null : getSubnetOptions(zoneOption.value)
  const isIncomplete =
    zoneOption === null || subnetOption === null || octets.some((octet) => octet === '')

  return (
    <Modal
      isOpen
      title={mode === 'create' ? 'IP 주소 생성' : 'IP 주소 편집'}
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
        {/* 안내 배너 — 대응 컴포넌트 부재로 직접 구현(research R-07), Figma I3:57274 */}
        <div className="rounded bg-gray-25 px-3.5 py-2.5 text-[13px] font-medium text-gray-400">
          IP 주소를 생성하면 예약 상태로 관리되며, 자원에 즉시 할당되지 않습니다.
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>생성 방식</FieldLabel>
          <RadioGroupButton
            id="ip-form-method"
            orientation="vertical"
            options={METHOD_OPTIONS}
            value={method}
            // 파라미터 타입 명시 — 설치본 RadioGroupButton의 콜백 시그니처가 추론되지 않는다.
            onValueChange={(next: string) => setMethod(next === 'range' ? 'range' : 'single')}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>네트워크 구역</FieldLabel>
          <Select
            options={zoneOptions}
            value={zoneOption}
            onChange={(next) => {
              setZoneOption(next)
              // 구역 변경 시 종속 서브넷 선택은 초기화한다(FR-015, US4-2).
              setSubnetOption(null)
            }}
            placeholder="선택해주세요."
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>서브넷 (CIDR)</FieldLabel>
          {/* 구역 선택 전 비활성(Figma I3:57279) — isDisabled 예외는 plan에 정당화됨. */}
          <Select
            options={subnetOptions ?? []}
            value={subnetOption}
            onChange={(next) => setSubnetOption(next)}
            isDisabled={subnetOptions === null}
            placeholder={subnetOptions === null ? '데이터가 존재하지 않습니다.' : '선택해주세요.'}
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>IP 주소</FieldLabel>
          <IpOctetInput value={octets} onChange={setOctets} />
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
