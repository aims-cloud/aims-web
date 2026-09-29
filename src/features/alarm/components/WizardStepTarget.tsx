import { Input, RadioGroupButton, Select, Textarea } from '@innogrid/ui'
import { findOptionByValue } from '../api/alarmMapper'
import { toOptionSelectState, useAreaOptions, useRoleOptions } from '../api/alarmQueries'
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
  /** 편집 프리필 값이 옵션에 없을 때(권한 변경 등) 값 대신 표시할 라벨 — 상세 응답 표시 문자열 */
  roleLabel?: string
  deployZoneLabel?: string
  /** 역할 옵션 조회 실패·옵션에 없는 역할 등 1단계 진행 불가 사유(부모가 판정 — AlarmPolicyWizardPage) */
  notice: string | null
}

export const ROLE_OPTIONS_UNAVAILABLE_NOTICE = '역할 옵션을 불러오지 못해 정책을 생성할 수 없습니다.'
export const ROLE_NOT_IN_TOKEN_NOTICE = '현재 계정 권한에 없는 역할입니다. 역할을 다시 선택해주세요.'

/**
 * 마법사 1단계 — 대상 선택 (Figma 24:74640·24:74566).
 *
 * ALARM-API-UI-DIFF-019 / ALARM-API-UI-DIFF-035 / ALARM-API-UI-DIFF-050 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 역할·배포영역 Select, 대상 자원 유형 3종, 범위 전체/개별, 개별 시 대상 자원 다중 Select(fixture 옵션)
 * Swagger(2026-09-29): AlarmPolicyRequest roleName·areaId(옵션 role-candidates·area-candidates), resourceType node|vm|gpu(확정),
 *          targetScope ALL|INDIVIDUAL — ALL = 선택한 역할·배포영역·유형 내 전체(서버 해석), INDIVIDUAL = targetResourceIds(후보 조회 API 여전히 없음)
 * 처리: 역할 옵션은 useRoleOptions, 배포영역은 useAreaOptions(draft.role) — 역할 선택 전 비활성, 역할 변경 시 배포영역·대상 자원 선택을 비운다.
 *       역할·배포영역은 대상 자원 조회 요청에 쓰이지 않는다(후보 API 부재 — 서버 ALL 해석에만 영향). 개별 대상 Select 는 비활성 + 안내, ALL 만 제출.
 *       자원 유형 변경 시 2단계 조건·대상을 초기화하고 안내(부모 notice). 편집 프리필 값이 옵션에 없으면 값을 그대로 표시(배포영역은 보존 전송,
 *       역할은 부모가 notice 로 저장 차단 — DIFF-049·계약 §8.2)
 * 제한: 배포영역 '전체' 옵션은 DIFF-045 사용자 결정 전 두지 않는다(Figma 필수)
 */
export default function WizardStepTarget({ draft, onPatch, showErrors, roleLabel, deployZoneLabel, notice }: WizardStepTargetProps) {
  const roleOptions = useRoleOptions()
  const areaOptions = useAreaOptions(draft.role, draft.role !== null)
  const roleState = toOptionSelectState(roleOptions, 'wizard')
  const areaState = toOptionSelectState(areaOptions, 'wizard')

  const handleResourceTypeChange = (next: OptionItem | null) => {
    const value = next?.value ?? null
    if (value === draft.resourceType) return
    onPatch({ resourceType: value, metricType: null, metric: null, threshold: null, operator: null, targetIds: [] })
  }

  /** 편집 보존 대상(preserve.targetResourceIds)도 함께 비운다 — 바뀐 역할·영역 범위 밖 id 를 PUT 에 실으면 서버가 400 으로 거부할 수 있다(T103) */
  const clearedPreserve = draft.preserve === null ? null : { ...draft.preserve, targetResourceIds: [] }

  /** 역할 변경 → 배포영역·개별 대상 초기화(하위 선택은 새 역할 범위에서 다시 고른다) */
  const handleRoleChange = (next: OptionItem | null) => {
    const value = next?.value ?? null
    if (value === draft.role) return
    onPatch({ role: value, deployZone: null, targetIds: [], preserve: clearedPreserve })
  }

  /** 배포영역 변경 → 개별 대상 초기화 */
  const handleAreaChange = (next: OptionItem | null) => {
    const value = next?.value ?? null
    if (value === draft.deployZone) return
    onPatch({ deployZone: value, targetIds: [], preserve: clearedPreserve })
  }

  // 옵션에서 찾되(undefined 금지 → null), 편집 프리필 값이 옵션에 없으면 값 그대로 표시
  const roleValue =
    findOptionByValue(roleOptions.data ?? [], draft.role) ??
    (draft.role === null ? null : { value: draft.role, label: roleLabel ?? draft.role })
  const areaValue =
    findOptionByValue(areaOptions.data ?? [], draft.deployZone) ??
    (draft.deployZone === null ? null : { value: draft.deployZone, label: deployZoneLabel ?? draft.deployZone })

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
        {notice !== null && (
          <p role="alert" className="text-[13px] font-medium text-red-500">
            {notice}
          </p>
        )}
        <div className="flex gap-2.5 rounded-md border border-gray-75 p-5">
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <FieldLabel required>역할</FieldLabel>
            <Select
              options={roleOptions.data ?? []}
              value={roleValue}
              onChange={handleRoleChange}
              {...roleState}
              variant={showErrors && draft.role === null ? 'err' : undefined}
              errMessage={showErrors && draft.role === null ? '역할을 선택해주세요.' : undefined}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <FieldLabel required>배포영역</FieldLabel>
            <Select
              options={areaOptions.data ?? []}
              value={areaValue}
              onChange={handleAreaChange}
              {...(draft.role === null ? { isLoading: false, isError: false } : areaState)}
              isDisabled={draft.role === null}
              placeholder={draft.role === null ? '역할을 먼저 선택해주세요.' : areaState.placeholder}
              variant={showErrors && draft.deployZone === null ? 'err' : undefined}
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
                개별 대상 선택은 대상 자원 후보 조회 API 가 없어 지원되지 않습니다(DIFF-019). 범위를 &apos;전체&apos;로 선택해주세요.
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
