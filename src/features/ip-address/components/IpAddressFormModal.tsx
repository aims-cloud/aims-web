import { useState } from 'react'
import { Button, Modal, RadioGroupButton, Select, Textarea } from '@innogrid/ui'
import type { IpAddressFormValue, IpOctets } from '../types/ipAddress'
import type { FilterOption } from './IpAddressToolbar'
import IpOctetInput from './IpOctetInput'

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

/** IP-ADDRESS-API-UI-DIFF-011: `PUT /network/ip-addresses/{id}` summary "IP 주소 편집 (설명)" — 설명 외 필드는 요청 스키마에 없다 */
const IMMUTABLE_HINT = '생성 후 변경할 수 없습니다.'

const EMPTY_OCTETS: IpOctets = ['', '', '', '']

interface IpAddressFormModalProps {
  mode: 'create' | 'edit'
  /** IP-ADDRESS-API-UI-DIFF-008: 네트워크 구역 선택지 — 페이지가 `GET /network/zones` 결과로 주입한다(research R-02). */
  zoneOptions: FilterOption[]
  zonesLoading?: boolean
  zonesError?: boolean
  /** 모달에서 선택한 구역의 서브넷 선택지(`GET /network/subnets?zoneId=`) — 페이지가 `onChangeZone`으로 구역을 받아 계산·주입. null = 구역 미선택 */
  subnetOptions: FilterOption[] | null
  subnetsLoading?: boolean
  subnetsError?: boolean
  onChangeZone: (zoneId: string | null) => void
  /** edit 모드에서 현재(최신 조회) 값을 미리 채운다(FR-023). */
  initialValue?: IpAddressFormValue
  /** 요청 중 — 확정 버튼 로딩·닫기 차단(중복 제출 방지, FR-018) */
  isSubmitting: boolean
  onSubmit: (value: IpAddressFormValue) => void
  onClose: () => void
}

/**
 * IP 주소 생성·편집 모달 (생성: Figma 3:57269. 편집 모달은 Figma 미정의로 생성 모달 구조를 재사용한다 — 확립된 방식).
 *
 * IP-ADDRESS-API-UI-DIFF-009: 생성 = `POST /network/ip-addresses`(reserve, 예약 등록). 구역은 종속 선택용이며 요청에 포함되지 않는다.
 *   클라이언트 검증은 존재 검증만(구역·서브넷·옥텟 비어 있지 않음). 서버 4xx message는 025 토스트가 안내하고 모달·입력은 유지된다.
 * IP-ADDRESS-API-UI-DIFF-010: 라디오 "범위" 선택 시 시작·끝 주소 2개 입력(계약 "단일 또는 범위(ipStart~ipEnd)"). Figma에 범위 입력 정의가
 *   없어 표준형(같은 IpOctetInput 2개 + "~")으로 두고 디자인 확보 시 시각만 조정. 순서·상한·포함 여부 검사 없음(Clarify Q5=A).
 * IP-ADDRESS-API-UI-DIFF-011: 편집은 설명만 — 라디오 비표시, 구역·서브넷·IP 주소 비활성 + 안내. ALLOCATED 행도 시도 허용(Clarify Q1=A).
 * IP-ADDRESS-API-UI-DIFF-014: IPv4 4옥텟만 입력(Figma). 0~255·중복·서브넷 포함·IPv6 검증 코드 없음 — 서버 판정.
 * 서브넷 선택은 구역 종속 — 구역 선택 전 비활성(isDisabled — plan Complexity Tracking에 정당화된 예외), 구역 변경 시 초기화(FR-015).
 * IP 주소 필드 하단의 Figma 안내문(게이트웨이 문구)은 오기로 판단해 표시하지 않는다(spec Assumptions).
 */
export default function IpAddressFormModal({
  mode,
  zoneOptions,
  zonesLoading = false,
  zonesError = false,
  subnetOptions,
  subnetsLoading = false,
  subnetsError = false,
  onChangeZone,
  initialValue,
  isSubmitting,
  onSubmit,
  onClose,
}: IpAddressFormModalProps) {
  const isEdit = mode === 'edit'
  const [method, setMethod] = useState<IpAddressFormValue['method']>(initialValue?.method ?? 'single')
  const [zoneOption, setZoneOption] = useState<FilterOption | null>(
    zoneOptions.find((option) => option.value === initialValue?.zoneId) ??
      // 편집 대상의 구역이 옵션 목록에 없어도(구역 목록 오류 등) 현재 값을 잃지 않도록 표시용 옵션을 보강한다
      (initialValue?.zoneId ? { value: initialValue.zoneId, label: initialValue.zoneId } : null),
  )
  const [subnetOption, setSubnetOption] = useState<FilterOption | null>(() => {
    if (initialValue?.subnetId == null) return null
    return (
      subnetOptions?.find((option) => option.value === initialValue.subnetId) ?? {
        value: initialValue.subnetId,
        label: initialValue.subnetId,
      }
    )
  })
  const [octets, setOctets] = useState<IpOctets>(initialValue?.octets ?? EMPTY_OCTETS)
  const [endOctets, setEndOctets] = useState<IpOctets>(initialValue?.endOctets ?? EMPTY_OCTETS)
  const [description, setDescription] = useState(initialValue?.description ?? '')

  const isRange = !isEdit && method === 'range'
  const isIncomplete = isEdit
    ? false
    : zoneOption === null ||
      subnetOption === null ||
      octets.some((octet) => octet === '') ||
      (isRange && endOctets.some((octet) => octet === ''))

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  const handleSubmit = () => {
    if (isSubmitting || isIncomplete) return
    onSubmit({
      method: isRange ? 'range' : 'single',
      zoneId: zoneOption?.value ?? null,
      subnetId: subnetOption?.value ?? null,
      octets,
      endOctets,
      description,
    })
  }

  // 편집은 서브넷 옵션 조회가 필요 없다(잠금) — 현재 값만 표시
  const subnetSelectOptions = isEdit ? (subnetOption ? [subnetOption] : []) : (subnetOptions ?? [])
  const isSubnetDisabled = isEdit || subnetOptions === null || subnetsError

  return (
    <Modal
      isOpen
      title={isEdit ? 'IP 주소 편집' : 'IP 주소 생성'}
      size={{ width: 480 }}
      onRequestClose={handleClose}
      action={handleSubmit}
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
        {/* 안내 배너 — 대응 컴포넌트 부재로 직접 구현(research R-07), Figma I3:57274. 계약 description과 일치(DIFF-009).
            편집은 설명만 바꾸므로 생성 안내를 표시하지 않는다(DIFF-011) */}
        {!isEdit && (
          <div className="rounded bg-gray-25 px-3.5 py-2.5 text-[13px] font-medium text-gray-400">
            IP 주소를 생성하면 예약 상태로 관리되며, 자원에 즉시 할당되지 않습니다.
          </div>
        )}
        {!isEdit && (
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
        )}
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>네트워크 구역</FieldLabel>
          <Select
            options={zoneOptions}
            value={zoneOption}
            onChange={(next) => {
              setZoneOption(next)
              // 구역 변경 시 종속 서브넷 선택은 초기화한다(FR-015, US4-2). 옵션은 페이지가 구역별 query로 다시 계산(DIFF-008)
              setSubnetOption(null)
              onChangeZone(next?.value ?? null)
            }}
            placeholder={zonesError ? '네트워크 구역을 불러오지 못했습니다.' : '선택해주세요.'}
            isLoading={!isEdit && zonesLoading}
            isError={zonesError}
            isDisabled={isEdit || zonesError}
            description={isEdit ? IMMUTABLE_HINT : undefined}
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>서브넷 (CIDR)</FieldLabel>
          {/* 구역 선택 전 비활성(Figma I3:57279) — isDisabled 예외는 plan에 정당화됨. */}
          <Select
            options={subnetSelectOptions}
            value={subnetOption}
            onChange={(next) => setSubnetOption(next)}
            isLoading={!isEdit && subnetsLoading}
            isError={subnetsError}
            isDisabled={isSubnetDisabled}
            placeholder={
              subnetsError
                ? '서브넷을 불러오지 못했습니다.'
                : subnetOptions === null || subnetSelectOptions.length === 0
                  ? '데이터가 존재하지 않습니다.'
                  : '선택해주세요.'
            }
            description={isEdit ? IMMUTABLE_HINT : undefined}
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>{isRange ? 'IP 주소 범위' : 'IP 주소'}</FieldLabel>
          <div className="flex items-center gap-2.5">
            <IpOctetInput
              value={octets}
              onChange={setOctets}
              disabled={isEdit}
              ariaPrefix={isRange ? '시작 IP 주소' : 'IP 주소'}
              fullWidth={isRange}
            />
            {isRange && (
              <>
                <span className="shrink-0 text-[13px] text-gray-600">~</span>
                <IpOctetInput value={endOctets} onChange={setEndOctets} ariaPrefix="끝 IP 주소" fullWidth />
              </>
            )}
          </div>
          {isEdit && <p className="text-[13px] text-gray-400">{IMMUTABLE_HINT}</p>}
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
