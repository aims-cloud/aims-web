import { useMemo, useState } from 'react'
import { DateField, DropdownMenu, IconButton, Select, Switch, type DateValue } from '@innogrid/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { CategoryKey, CategoryScope } from '../api/resourceExplorerApi'
import { explorerErrorMessage, isUnsupportedError, type TrendMetricDef } from '../api/resourceExplorerQueries'
import { useCategoryTrendQuery, useMountTrendQuery, useTrendQuery, type TrendTarget } from '../hooks/useResourceExplorerQueries'
import {
  DEFAULT_INTERVAL,
  INTERVAL_OPTIONS,
  TREND_PRESET_OPTIONS,
  intervalSpanSeconds,
  rangeSpanSeconds,
  toTrendRange,
  type IntervalPreset,
  type TrendPreset,
  type TrendRange,
} from '../model/period'
import SeriesChart from './SeriesChart'
import { WidgetError, WidgetMessage } from './WidgetStateNotice'

/**
 * 모니터링 탭 대상 — 기간 모드 두 가지를 서로 대체하지 않는다(FR-033·047·059·060).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-050: 2026-09-17 계약에서 노드 CPU·Memory·Network·File system까지 `interval`로 바뀜다.
 *   - `range`   : `from/to/step` — **노드 GPU(그룹·장치) 2종뿐**. 프리셋 + DateField 직접 지정
 *   - `interval`: 노드·VM 전 카테고리. 프리셋 Select만 — **DateField를 렌더하지 않는다**(동작하지 않는 UI 금지)
 *   - `mount`   : 마운트 trend(노드·VM 공용, DESIGN-026) — `interval`
 */
export type MonitoringMode =
  | { type: 'range'; target: TrendTarget }
  | { type: 'interval'; scope: CategoryScope; category: CategoryKey; device?: string | null }
  | { type: 'mount'; scope: CategoryScope; mountPath: string }

interface CardFrameProps {
  label: string
  children: React.ReactNode
  menu: React.ReactNode
}

function CardFrame({ label, children, menu }: CardFrameProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-md border border-gray-75 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-gray-900">{label}</p>
        {menu}
      </div>
      <div className="flex h-[220px] flex-col">{children}</div>
    </div>
  )
}

/** 우상단 ⋮ 메뉴 "이 메트릭으로 알람 정책 생성"·"차트 확대 보기"는 Phase 1 그대로(항목 클릭 무동작 — FR-022·025) */
function cardMenu(label: string) {
  return (
    <DropdownMenu menus={[{ label: '이 메트릭으로 알람 정책 생성' }, { label: '차트 확대 보기' }]}>
      <button type="button" aria-label={`${label} 메뉴`} className="cursor-pointer px-1 text-[16px] font-bold leading-none text-gray-500">
        ⋮
      </button>
    </DropdownMenu>
  )
}

/** from/to 카드 — 카드별 독립 쿼리(1 metric = 1 요청, 부분 실패는 카드 안). RESOURCE-EXPLORER-API-UI-DIFF-019 */
function RangeChartCard({ target, metric, range }: { target: TrendTarget; metric: TrendMetricDef; range: TrendRange | null }) {
  const query = useTrendQuery(target, metric.code, metric.label, range, true)
  const { data, status } = useWidgetQuery(query, explorerErrorMessage)
  const menu = cardMenu(metric.label)
  if (data === undefined) {
    return (
      <CardFrame label={metric.label} menu={menu}>
        {status.isPending ? <WidgetMessage>불러오는 중</WidgetMessage> : <WidgetError status={status} fill retryable={!isUnsupportedError(query.error)} />}
      </CardFrame>
    )
  }
  return <SeriesChart series={data} spanSeconds={range === null ? 0 : rangeSpanSeconds(range)} headerRight={menu} />
}

/** interval 카드 — 노드·VM 공용(DESIGN-020). `device`는 Disk I/O 전용이며 query key에 포함된다 */
function IntervalChartCard({
  scope,
  category,
  metric,
  interval,
  device,
}: {
  scope: CategoryScope
  category: CategoryKey
  metric: TrendMetricDef
  interval: IntervalPreset
  device: string | null
}) {
  const query = useCategoryTrendQuery(scope, category, metric.code, metric.label, interval, true, device)
  const { data, status } = useWidgetQuery(query, explorerErrorMessage)
  const menu = cardMenu(metric.label)
  if (data === undefined) {
    return (
      <CardFrame label={metric.label} menu={menu}>
        {status.isPending ? <WidgetMessage>불러오는 중</WidgetMessage> : <WidgetError status={status} fill retryable={!isUnsupportedError(query.error)} />}
      </CardFrame>
    )
  }
  return <SeriesChart series={data} spanSeconds={intervalSpanSeconds(interval)} headerRight={menu} />
}

/** 마운트 interval 카드 — RESOURCE-EXPLORER-UI-DESIGN-026(노드·VM 공용) */
function MountChartCard({ scope, mountPath, metric, interval }: { scope: CategoryScope; mountPath: string; metric: TrendMetricDef; interval: IntervalPreset }) {
  const query = useMountTrendQuery(scope, mountPath, metric.code, metric.label, interval, true)
  const { data, status } = useWidgetQuery(query, explorerErrorMessage)
  const menu = cardMenu(metric.label)
  if (data === undefined) {
    return (
      <CardFrame label={metric.label} menu={menu}>
        {status.isPending ? <WidgetMessage>불러오는 중</WidgetMessage> : <WidgetError status={status} fill retryable={!isUnsupportedError(query.error)} />}
      </CardFrame>
    )
  }
  return <SeriesChart series={data} spanSeconds={intervalSpanSeconds(interval)} headerRight={menu} />
}

interface MonitoringTabProps {
  mode: MonitoringMode
  /** API별 metric 표 — 표에 없는 응답 metric은 카드를 만들지 않는다(RESOURCE-EXPLORER-API-UI-DIFF-033) */
  metrics: TrendMetricDef[]
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  /** 페이지 60초 타이머·수동 새로고침 tick — 상대 프리셋의 from/to를 재계산한다 */
  refreshTick: number
}

/**
 * 모니터링 탭 (Figma 10:45975) — CPU 외 화면으로 일반화(RESOURCE-EXPLORER-UI-DESIGN-008·009, 그룹·마운트·GPU·VM).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-019: 기간 필터(표시만)·차트 9종 ↔ `metrics/trend` 계약 enum·`from/to/step` →
 *   프리셋(today 기본 = API 기본) + DateField 직접 지정(custom), step은 기간별 고정표. 시작 ≥ 종료면 요청하지 않고 문구.
 * RESOURCE-EXPLORER-API-UI-DIFF-020: 자동 갱신 60초(Clarify) — 토글은 페이지 타이머와 연결.
 * interval 모드(VM)는 프리셋 Select만 — 직접 지정 미지원을 동작하는 것처럼 보이지 않게 DateField를 렌더하지 않는다.
 */
export default function MonitoringTab({ mode, metrics, autoRefresh, onChangeAutoRefresh, refreshTick }: MonitoringTabProps) {
  const queryClient = useQueryClient()
  const [preset, setPreset] = useState<TrendPreset>('today')
  const [interval, setInterval] = useState<IntervalPreset>(DEFAULT_INTERVAL)
  const [customStart, setCustomStart] = useState<DateValue>(null)
  const [customEnd, setCustomEnd] = useState<DateValue>(null)
  const [localTick, setLocalTick] = useState(0)

  // 프리셋·직접 지정·tick(새로고침/자동 갱신) 변화 시 range 재계산 — 상대 프리셋만 이동, custom은 고정 입력값
  const range: TrendRange | null = useMemo(() => {
    const custom = customStart !== null && customEnd !== null ? { from: customStart, to: customEnd } : undefined
    return toTrendRange(new Date(), preset, custom)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshTick·localTick은 "지금" 기준 재계산 트리거
  }, [preset, customStart, customEnd, refreshTick, localTick])

  const presetOption = TREND_PRESET_OPTIONS.find((option) => option.value === preset) ?? null
  const intervalOption = INTERVAL_OPTIONS.find((option) => option.value === interval) ?? null
  // RESOURCE-EXPLORER-API-UI-DIFF-050 / FR-060: 기간 직접 지정은 `range` 모드(노드 GPU)에서만 의미가 있다
  const isRangeMode = mode.type === 'range'
  const invalidCustom = isRangeMode && preset === 'custom' && customStart !== null && customEnd !== null && range === null

  const handleRefresh = () => {
    setLocalTick((tick) => tick + 1)
    // custom 기간·interval 모드는 key가 같아 재계산만으로 재조회되지 않으므로 명시 invalidate(활성 카드만)
    // 현재 모드의 스코프 prefix만 무효화한다(활성 카드 한정 — plan R1)
    const prefix = isRangeMode
      ? ['resource-explorer', 'node', mode.target.nodeId]
      : mode.scope.kind === 'node'
        ? ['resource-explorer', 'node', mode.scope.nodeId]
        : ['resource-explorer', 'ns', mode.scope.nsId, 'infra', mode.scope.infraId, 'vm', mode.scope.vmId]
    void queryClient.invalidateQueries({ queryKey: prefix, refetchType: 'active' })
  }

  const showEmptyRange = isRangeMode && range === null && !invalidCustom

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-1.5">
          {isRangeMode ? (
            <>
              <Select
                label="기간"
                options={TREND_PRESET_OPTIONS}
                value={presetOption}
                onChange={(next) => {
                  if (next !== null) setPreset(next.value)
                }}
                placeholder="선택해주세요."
                customSize={{ width: 180 }}
              />
              <div className="flex flex-col gap-1">
                <DateField
                  isRange
                  type="datetime"
                  variant={invalidCustom ? 'err' : 'default'}
                  startDate={customStart}
                  endDate={customEnd}
                  onChange={([nextStart, nextEnd]) => {
                    setCustomStart(nextStart)
                    setCustomEnd(nextEnd)
                    setPreset('custom')
                  }}
                />
                {invalidCustom && <span className="text-xs font-medium text-red-500">시작 시각은 종료 시각보다 늦을 수 없습니다.</span>}
              </div>
            </>
          ) : (
            <Select
              label="기간"
              options={INTERVAL_OPTIONS}
              value={intervalOption}
              onChange={(next) => {
                if (next !== null) setInterval(next.value)
              }}
              placeholder="선택해주세요."
              customSize={{ width: 180 }}
            />
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-medium text-gray-600">자동 갱신</span>
            <Switch checked={autoRefresh} onCheckedChange={onChangeAutoRefresh} />
          </div>
          <IconButton icon="refresh" tooltip="새로고침" onClick={handleRefresh} />
        </div>
      </div>
      {showEmptyRange ? (
        <WidgetMessage>기간을 선택해주세요</WidgetMessage>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {metrics.map((metric) => {
            if (mode.type === 'range') return <RangeChartCard key={metric.code} target={mode.target} metric={metric} range={range} />
            if (mode.type === 'mount')
              return <MountChartCard key={`${metric.code}:${refreshTick}`} scope={mode.scope} mountPath={mode.mountPath} metric={metric} interval={interval} />
            return (
              <IntervalChartCard
                key={`${metric.code}:${refreshTick}`}
                scope={mode.scope}
                category={mode.category}
                metric={metric}
                interval={interval}
                device={mode.device ?? null}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
