import { RadioGroupButton, Select, Textarea, Input } from '@innogrid/ui'
import type { OptionItem, PolicyDraft } from '../types/alarm'
import {
  RESOURCE_TYPE_OPTIONS,
  TARGET_OPTIONS,
  WIZARD_ROLE_OPTIONS,
  WIZARD_ZONE_OPTIONS,
} from '../model/fixtures'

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
}

/** 마법사 1단계 — 대상 선택 (Figma 24:74640·24:74566) */
export default function WizardStepTarget({ draft, onPatch, showErrors }: WizardStepTargetProps) {
  const selectedTargets = TARGET_OPTIONS.filter((option) => draft.targetIds.includes(option.value))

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
              options={WIZARD_ROLE_OPTIONS}
              value={findOption(WIZARD_ROLE_OPTIONS, draft.role)}
              onChange={(next) => onPatch({ role: next?.value ?? null })}
              placeholder="선택해주세요."
              errMessage={showErrors && draft.role === null ? '역할을 선택해주세요.' : undefined}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <FieldLabel required>배포영역</FieldLabel>
            <Select
              options={WIZARD_ZONE_OPTIONS}
              value={findOption(WIZARD_ZONE_OPTIONS, draft.deployZone)}
              onChange={(next) => onPatch({ deployZone: next?.value ?? null })}
              placeholder="선택해주세요."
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
              value={findOption(RESOURCE_TYPE_OPTIONS, draft.resourceType)}
              onChange={(next) => onPatch({ resourceType: next?.value ?? null })}
              placeholder="선택해주세요."
              errMessage={
                showErrors && draft.resourceType === null ? '대상 자원 유형을 선택해주세요.' : undefined
              }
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
                options={TARGET_OPTIONS}
                value={selectedTargets}
                onChange={(next) => onPatch({ targetIds: next.map((option) => option.value) })}
                placeholder="선택해주세요."
                errMessage={
                  showErrors && draft.targetIds.length === 0 ? '대상 자원을 선택해주세요.' : undefined
                }
              />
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
