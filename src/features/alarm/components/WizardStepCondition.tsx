import { useState } from 'react'
import { Input, RadioGroupButton, Select } from '@innogrid/ui'
import { alarmErrorMessage, useMetricCatalog } from '../api/alarmQueries'
import { OPERATOR_OPTIONS, PREVIEW_INTERVAL_OPTIONS, THRESHOLD_OPTIONS } from '../model/options'
import type { AlarmLevel, OptionItem, PolicyDraft } from '../types/alarm'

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

const LEVEL_CHOICES = [
  { label: '정보', value: 'info' },
  { label: '주의', value: 'warning' },
  { label: '심각', value: 'critical' },
]

interface WizardStepConditionProps {
  draft: PolicyDraft
  onPatch: (patch: Partial<PolicyDraft>) => void
  showErrors: boolean
  /** 상위 선택(자원 유형) 변경으로 조건이 초기화됐음을 알리는 문구 */
  notice: string | null
}

/**
 * 마법사 2단계 — 조건 설정 (Figma 24:74178·24:74245).
 *
 * ALARM-API-UI-DIFF-020 / ALARM-API-UI-DIFF-021 / ALARM-API-UI-DIFF-022 / ALARM-API-UI-DIFF-036 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 유형·메트릭 Select(fixture), 임계값·연산자 Select, 미리보기 차트(고정 시계열, 기간 최근 5분/1시간), 알람 레벨
 * Swagger: getMetricCatalog(resourceType) → metricType/metrics{metric,displayName,unit}. Condition 은 단일(AND/OR 없음),
 *          operator GT|GTE|LT|LTE|EQ, threshold double. 미리보기는 자원 탐색기 trend API(특정 자원 id 필수, interval LAST_10M|LAST_1H…)이며
 *          카탈로그 metricType ↔ trend metric enum 대응 미기재
 * 처리: 옵션은 카탈로그 query(로딩 disabled·오류 표시), 메트릭 라벨 displayName(unit)·단위를 임계값 옆에 표시, 연산자 4종만.
 *       미리보기는 대응 확인 전 호출하지 않고 안내 문구(기간 옵션은 LAST_10M/LAST_1H 로 교체). 편집이면 기존 criterion 을 참고로 표시
 * 제한: DIFF-022 확인 후 trend 호출 연결. 조건 재입력은 편집 필수(DIFF-025)
 */
export default function WizardStepCondition({ draft, onPatch, showErrors, notice }: WizardStepConditionProps) {
  const isLog = draft.kind === 'log'
  const [previewInterval, setPreviewInterval] = useState<OptionItem | null>(PREVIEW_INTERVAL_OPTIONS[0])
  // 로그 알람은 메트릭 카탈로그가 필요 없다(DIFF-052)
  const catalog = useMetricCatalog(isLog ? null : draft.resourceType)

  const groups = catalog.data ?? []
  const typeOptions: OptionItem[] = groups.map((group) => ({ value: group.metricType, label: group.metricType }))
  const selectedGroup = groups.find((group) => group.metricType === draft.metricType) ?? null
  const metricOptions: OptionItem[] = selectedGroup?.metrics.map((metric) => ({ value: metric.value, label: metric.label })) ?? []
  const selectedMetric = selectedGroup?.metrics.find((metric) => metric.value === draft.metric) ?? null
  const unit = selectedMetric?.unit ?? null

  const catalogDisabled = catalog.isPending || catalog.isError || draft.resourceType === null
  const catalogMessage =
    draft.resourceType === null
      ? '1단계에서 대상 자원 유형을 먼저 선택해주세요.'
      : catalog.isError
        ? alarmErrorMessage(catalog.error)
        : null

  return (
    <div className="flex w-[560px] flex-col gap-5">
      {notice !== null && <p className="text-[13px] font-medium text-gray-600">{notice}</p>}
      {draft.sourceCriterion !== null && (
        <div className="flex flex-col gap-1 rounded-md bg-gray-25 px-5 py-4">
          <span className="text-[13px] font-semibold text-gray-900">기존 조건 (참고)</span>
          <span className="text-[13px] font-medium text-gray-600">{draft.sourceCriterion}</span>
          <span className="text-xs font-medium text-gray-300">
            저장 시 조건은 아래 입력 값으로 전체 교체됩니다. {isLog ? '로그 레벨·키워드를' : '메트릭·연산자·임계값을'} 다시 입력해주세요.
          </span>
        </div>
      )}

      {isLog && (
        /* ALARM-API-UI-DIFF-052: 로그 알람 조건 — Figma 화면 없음. 메트릭 단계 레이아웃(2열 필드)을 따라 최소 구성 */
        <div className="flex flex-col gap-2.5">
          <FieldLabel>로그 조건</FieldLabel>
          <div className="flex flex-col gap-4 rounded-md border border-gray-75 p-5">
            <div className="flex gap-2.5">
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <FieldLabel required>로그 레벨</FieldLabel>
                <Select
                  options={LEVEL_CHOICES}
                  value={findOption(LEVEL_CHOICES, draft.logLevel)}
                  onChange={(next) => onPatch({ logLevel: (next?.value as AlarmLevel | undefined) ?? null })}
                  placeholder="선택해주세요."
                  errMessage={showErrors && draft.logLevel === null ? '로그 레벨을 선택해주세요.' : undefined}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <FieldLabel required>키워드</FieldLabel>
                <Input
                  value={draft.logKeyword}
                  onChange={(e) => onPatch({ logKeyword: e.target.value })}
                  placeholder="키워드를 입력해주세요."
                  customSize={{ width: '100%' }}
                  variant={showErrors && draft.logKeyword.trim() === '' ? 'err' : 'default'}
                  errMessage={showErrors && draft.logKeyword.trim() === '' ? '키워드를 입력해주세요.' : undefined}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {!isLog && (
      <div className="flex flex-col gap-2.5">
        <FieldLabel>메트릭 선택</FieldLabel>
        <div className="flex flex-col gap-4 rounded-md border border-gray-75 p-5">
          <div className="flex gap-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <FieldLabel required>유형</FieldLabel>
              <Select
                options={typeOptions}
                value={findOption(typeOptions, draft.metricType)}
                onChange={(next) => onPatch({ metricType: next?.value ?? null, metric: null })}
                isDisabled={catalogDisabled}
                isError={catalog.isError}
                placeholder={catalog.isPending && draft.resourceType !== null ? '불러오는 중…' : '선택해주세요.'}
                errMessage={showErrors && draft.metricType === null ? '유형을 선택해주세요.' : undefined}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <FieldLabel required>메트릭</FieldLabel>
              <Select
                options={metricOptions}
                value={findOption(metricOptions, draft.metric)}
                onChange={(next) => onPatch({ metric: next?.value ?? null })}
                isDisabled={catalogDisabled || draft.metricType === null}
                placeholder="선택해주세요."
                errMessage={showErrors && draft.metric === null ? '메트릭을 선택해주세요.' : undefined}
              />
            </div>
          </div>
          {catalogMessage !== null && (
            <span role={catalog.isError ? 'alert' : undefined} className="text-xs font-medium text-gray-600">
              {catalogMessage}
            </span>
          )}
          <div className="flex flex-col gap-3 rounded-md border border-gray-75 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-900">{selectedMetric?.label ?? '미리보기'}</span>
              <Select
                options={PREVIEW_INTERVAL_OPTIONS}
                value={previewInterval}
                onChange={setPreviewInterval}
                isDisabled
                customSize={{ width: 180 }}
              />
            </div>
            <div className="flex h-[130px] items-center justify-center rounded-md bg-gray-10">
              <span className="px-4 text-center text-[13px] font-medium text-gray-300">
                미리보기는 메트릭과 모니터링 지표의 대응이 확인된 뒤 제공됩니다.
              </span>
            </div>
          </div>
        </div>
      </div>
      )}

      <div className="flex flex-col gap-2.5 mb-10">
        <FieldLabel>조건</FieldLabel>
        <div className="flex flex-col gap-4 rounded-md border border-gray-75 p-5">
          {!isLog && (
          <div className="flex gap-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <FieldLabel required>{unit === null ? '임계값' : `임계값 (${unit})`}</FieldLabel>
              <Select
                options={THRESHOLD_OPTIONS}
                value={findOption(THRESHOLD_OPTIONS, draft.threshold)}
                onChange={(next) => onPatch({ threshold: next?.value ?? null })}
                placeholder="선택해주세요."
                errMessage={showErrors && draft.threshold === null ? '임계값을 선택해주세요.' : undefined}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <FieldLabel required>연산자</FieldLabel>
              <Select
                options={OPERATOR_OPTIONS}
                value={findOption(OPERATOR_OPTIONS, draft.operator)}
                onChange={(next) => onPatch({ operator: next?.value ?? null })}
                placeholder="선택해주세요."
                errMessage={showErrors && draft.operator === null ? '연산자를 선택해주세요.' : undefined}
              />
            </div>
          </div>
          )}
          <div className="flex flex-col gap-2.5">
            <FieldLabel>알람 레벨</FieldLabel>
            <RadioGroupButton
              id="alarm-level"
              orientation="vertical"
              options={LEVEL_CHOICES}
              value={draft.level}
              onValueChange={(next: string) => onPatch({ level: next as AlarmLevel })}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
