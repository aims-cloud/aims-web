import { Input, RadioGroupButton, Select, Textarea } from '@innogrid/ui'
import { RESOURCE_TYPE_OPTIONS } from '../model/options'
import type { OptionItem, PolicyDraft } from '../types/alarm'

/** 입력 필드 라벨 (Figma 입력 필드_타이틀 — 004 FieldLabel 선례) */
function FieldLabel({ children, required = false }: { children: string; required?: boolean }) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

function findOption(options: OptionItem[], value: string | null): OptionItem | null {
  return options.find((option) => option.value === value) ?? null
}

interface AlarmKindCard {
  title: string
  description: string
  state: 'selected' | 'normal' | 'disabled'
}

/** 알람 종류 카드 3장 (Figma 24:74662~24:74690) — 메트릭 알람만 선택 가능(R-01f) */
const ALARM_KIND_CARDS: AlarmKindCard[] = [
  { title: '메트릭 알람', description: 'CPU · Memory · File System 등 수치 지표 임계값', state: 'selected' },
  { title: '로그 알람', description: '로그 레벨 · 키워드 조합', state: 'normal' },
  { title: '로그 알람', description: '로그 레벨 · 키워드 조합', state: 'disabled' },
]

const CARD_STYLES: Record<AlarmKindCard['state'], string> = {
  selected: 'border-status-positive bg-blue-10',
  normal: 'border-gray-75 bg-white',
  disabled: 'border-gray-100 bg-gray-10',
}

interface WizardStepTargetProps {
  draft: PolicyDraft
  onPatch: (patch: Partial<PolicyDraft>) => void
  showErrors: boolean
  /** 편집 프리필된 역할·배포영역 표시명(옵션 API 미확정 시 값 대신 표시) */
  roleLabel?: string
  deployZoneLabel?: string
}

/**
 * 마법사 1단계 — 대상 선택 (Figma 24:74640·24:74566).
 *
 * ALARM-API-UI-DIFF-019 / ALARM-API-UI-DIFF-035 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 역할·배포영역 Select, 대상 자원 유형 3종, 범위 전체/개별, 개별 시 대상 자원 다중 Select(fixture 옵션)
 * Swagger: AlarmPolicyRequest roleId·deploymentId(옵션 API 키 미확정 DIFF-005), resourceType 자유 문자열(값 체계 미기재),
 *          targetScope ALL|INDIVIDUAL — ALL = 선택한 역할·배포영역·유형 내 전체, INDIVIDUAL = targetResourceIds(id 체계·후보 API 미기재)
 * 처리: 역할·배포영역은 옵션 확인 전 비활성(편집 시 서버 값은 유지·표시). 자원 유형 라벨은 Figma 3종. 개별 대상 Select 는 비활성 + 안내,
 *       ALL 만 제출 가능. 자원 유형 변경 시 2단계 조건·대상을 초기화하고 안내(부모 notice)
 * 제한: DIFF-005·019 백엔드 확인 후 옵션 로딩·활성화. 확인 전에는 역할·배포영역 필수 조건으로 신규 생성이 제출되지 않는다
 */
export default function WizardStepTarget({ draft, onPatch, showErrors, roleLabel, deployZoneLabel }: WizardStepTargetProps) {
  const handleResourceTypeChange = (next: OptionItem | null) => {
    const value = next?.value ?? null
    if (value === draft.resourceType) return
    onPatch({ resourceType: value, metricType: null, metric: null, threshold: null, operator: null, targetIds: [] })
  }

  return (
    <div className="flex w-[560px] flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        <FieldLabel>알람 종류</FieldLabel>
        <div className="flex flex-col gap-2.5">
          {ALARM_KIND_CARDS.map((card, index) => (
            <div
              key={`${card.title}-${index}`}
              className={`flex flex-col gap-1.5 rounded-md border px-5 py-4 ${CARD_STYLES[card.state]}`}
            >
              <span className="text-sm font-semibold text-gray-900">{card.title}</span>
              <span className="text-[13px] font-medium text-gray-600">{card.description}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <FieldLabel required>정책명</FieldLabel>
        <Input
          value={draft.name}
          onChange={(e) => onPatch({ name: e.target.value })}
          placeholder="정책명을 입력해주세요."
          customSize={{ width: '100%' }}
          variant={showErrors && draft.name.trim() === '' ? 'err' : 'default'}
          errMessage={showErrors && draft.name.trim() === '' ? '정책명을 입력해주세요.' : undefined}
        />
      </div>

      <div className="flex flex-col gap-2.5">
        <FieldLabel>적용 범위</FieldLabel>
        <div className="flex gap-2.5 rounded-md border border-gray-75 p-5">
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <FieldLabel required>역할</FieldLabel>
            <Select
              options={[]}
              value={draft.role === null ? null : { value: draft.role, label: roleLabel ?? draft.role }}
              isError={draft.role === null}
              isDisabled
              placeholder="옵션을 불러올 수 없습니다"
              errMessage={showErrors && draft.role === null ? '역할을 선택해주세요.' : undefined}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <FieldLabel required>배포영역</FieldLabel>
            <Select
              options={[]}
              value={draft.deployZone === null ? null : { value: draft.deployZone, label: deployZoneLabel ?? draft.deployZone }}
              isError={draft.deployZone === null}
              isDisabled
              placeholder="옵션을 불러올 수 없습니다"
              errMessage={showErrors && draft.deployZone === null ? '배포영역을 선택해주세요.' : undefined}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <FieldLabel>대상 선택</FieldLabel>
        <div className="flex flex-col gap-5 rounded-md border border-gray-75 p-5">
          <div className="flex w-[255px] flex-col gap-2.5">
            <FieldLabel required>대상 자원 유형</FieldLabel>
            <Select
              options={RESOURCE_TYPE_OPTIONS}
              value={
                findOption(RESOURCE_TYPE_OPTIONS, draft.resourceType) ??
                (draft.resourceType === null ? null : { value: draft.resourceType, label: draft.resourceType })
              }
              onChange={handleResourceTypeChange}
              placeholder="선택해주세요."
              errMessage={showErrors && draft.resourceType === null ? '대상 자원 유형을 선택해주세요.' : undefined}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>대상 범위</FieldLabel>
            <RadioGroupButton
              id="target-scope"
              orientation="vertical"
              options={[
                { label: '전체', value: 'all' },
                { label: '개별', value: 'individual' },
              ]}
              value={draft.targetScope}
              onValueChange={(next: string) => onPatch({ targetScope: next as PolicyDraft['targetScope'] })}
            />
          </div>
          {draft.targetScope === 'individual' && (
            <div className="flex flex-col gap-2.5">
              <FieldLabel required>대상 자원</FieldLabel>
              <Select
                isMulti
                options={[]}
                value={draft.targetIds.map((id) => ({ value: id, label: id }))}
                isError
                isDisabled
                placeholder="대상 자원 목록을 불러올 수 없습니다"
                errMessage={showErrors && draft.targetIds.length === 0 ? '대상 자원을 선택해주세요.' : undefined}
              />
              <span className="text-xs font-medium text-gray-600">
                개별 대상 선택은 대상 자원 조회 API 확인 전까지 지원되지 않습니다. 범위를 &apos;전체&apos;로 선택해주세요.
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 mb-10">
        <FieldLabel>설명</FieldLabel>
        <Textarea
          value={draft.description}
          onChange={(e) => onPatch({ description: e.target.value })}
          placeholder="설명을 입력해주세요."
          customSize={{ width: '100%', height: 80 }}
        />
      </div>
    </div>
  )
}
