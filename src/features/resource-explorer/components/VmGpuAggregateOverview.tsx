import { useMemo, useState } from 'react'
import { Badge, Select, Table, type ColDef, type PaginationState, type Sorting, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { GpuMetric } from '../../gpu-dashboard/api/gpuDashboardApi'
import { VM_GPU_AGGREGATE_METRICS, vmGpuMetricUnit, type VmGpuScope } from '../api/vmGpuAggregateApi'
import { explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useVmGpuAggregateQuery, useVmGpuRankingsQuery, useVmGpuTrendQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber, formatPercent } from '../model/explorerFormat'
import { TREND_PRESET_OPTIONS, rangeSpanSeconds, toTrendRange, type TrendPreset } from '../model/period'
import iconGpu from '../assets/tree-gpu.svg'
import iconVram from '../assets/card-vram.svg'
import iconUtil from '../assets/card-utilization.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import SeriesChart from './SeriesChart'
import { CardRow } from './CategoryPrimitives'
import { cardIcon, cardValue } from './categoryCardParts'
import { StaleBadge, WidgetError, WidgetMessage } from './WidgetStateNotice'

/** MB 단위 표기 — 노드 GPU의 GB와 섞지 않는다(대시보드 응답은 `*Mb`) */
const formatMb = (value: number | null | undefined): string =>
  typeof value === 'number' && Number.isFinite(value) ? `${displayNumber(value, 1)} MB` : EMPTY_VALUE

/**
 * 출처·한계 안내 — RESOURCE-EXPLORER-API-UI-DIFF-061 / DESIGN-032.
 *
 * 이 화면은 `vm/gpu/*`(미구현)가 아니라 **GPU 대시보드 집계 API**로 채워진다.
 * 두 가지를 반드시 밝힌다:
 *   ① 집계 지표다 — 인스턴스별 목록·할당 정보가 아니다.
 *   ② 대시보드 `vmId`가 트리 `vmId`와 같은 식별 체계인지 **미검증**(A-14)이다.
 *      값이 다르면 GPU가 있어도 0으로 보이므로, 사용자가 "GPU 없음"과 구별할 수 있어야 한다.
 */
function SourceNotice() {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-gray-75 bg-gray-25 px-4 py-3">
      <div className="flex items-center gap-2">
        <Badge color="neutral">집계 지표</Badge>
        <span className="text-[13px] font-medium text-gray-900">GPU 대시보드 집계 API로 표시합니다.</span>
      </div>
      <p className="text-xs text-gray-600">
        가상머신 전용 GPU 조회 API는 아직 제공되지 않아, GPU 대시보드의 가상머신 필터 집계를 사용합니다. 인스턴스별 상세(타입·할당 정보)는 포함되지
        않습니다. 값이 모두 0이면 GPU가 없는 경우이거나 집계 식별자가 일치하지 않는 경우일 수 있어 확인이 필요합니다.
      </p>
    </div>
  )
}

/** GPU 할당 단위 행 — 003 `GpuRankingDto`에서 008 목록에 필요한 것만 추린다 */
interface GpuAllocationRow {
  id: string
  name: string
  value: number | null
  unit: string | null
  gpuType: string | null
  allocationType: string | null
}

/** 개요 탭 — 집계 카드 6 + GPU 할당 단위 Top N */
function OverviewTab({ scope }: { scope: VmGpuScope }) {
  const [preset, setPreset] = useState<TrendPreset>('today')
  const range = useMemo(() => toTrendRange(new Date(), preset), [preset])
  const iso = range === null ? { from: '', to: '' } : { from: range.from, to: range.to }
  const enabled = range !== null
  // 대시보드 `rankings/gpus`는 서버 페이징·정렬이 없다(`limit`만) → Table 제어 상태를 지역으로 둔다.
  //   innogrid Table 은 `pagination`/`sorting` 제어 props 없이 렌더하면 런타임에서 깨진다(2026-09-18 확인).
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<Sorting>([])

  const aggregate = useWidgetQuery(useVmGpuAggregateQuery(scope, iso, enabled), explorerErrorMessage)
  const rankings = useWidgetQuery(useVmGpuRankingsQuery(scope, iso, 'GPU_UTILIZATION', enabled), explorerErrorMessage)
  const pending = aggregate.status.isPending
  const s = aggregate.data?.summary

  const columns = useMemo<ColDef<GpuAllocationRow>[]>(
    () => [
      { id: 'name', header: 'GPU', accessorFn: (row: GpuAllocationRow) => row.name },
      { id: 'gpuType', header: '유형', accessorFn: (row: GpuAllocationRow) => row.gpuType ?? EMPTY_VALUE, size: 160 },
      {
        id: 'allocationType',
        header: '할당 방식',
        accessorFn: (row: GpuAllocationRow) => row.allocationType ?? '',
        // 서버 원값(PassThrough|MIG|vGPU 등) — 한글로 바꾸지 않는다
        cell: ({ row }: { row: TableRow<GpuAllocationRow> }) =>
          row.original.allocationType === null ? <span className="text-gray-300">{EMPTY_VALUE}</span> : <Badge color="neutral">{row.original.allocationType}</Badge>,
        size: 150,
        meta: { enableTooltip: false },
      },
      {
        id: 'value',
        header: 'GPU Utilization',
        accessorFn: (row: GpuAllocationRow) => row.value ?? -1,
        cell: ({ row }: { row: TableRow<GpuAllocationRow> }) => (
          <span>{row.original.value === null ? EMPTY_VALUE : `${displayNumber(row.original.value, 1)}${row.original.unit ?? '%'}`}</span>
        ),
        size: 160,
      },
    ],
    [],
  )

  const rows: GpuAllocationRow[] = (rankings.data ?? []).map((dto, index) => ({
    id: dto.id ?? `gpu-${index}`,
    name: dto.name ?? dto.id ?? `GPU ${index + 1}`,
    value: typeof dto.value === 'number' ? dto.value : null,
    unit: dto.unit ?? null,
    gpuType: dto.gpuType ?? null,
    allocationType: dto.allocationType ?? null,
  }))

  return (
    <div className="flex flex-col gap-4">
      <SourceNotice />
      <div className="flex items-end justify-between">
        <Select
          label="기간"
          options={TREND_PRESET_OPTIONS.filter((option) => option.value !== 'custom')}
          value={TREND_PRESET_OPTIONS.find((option) => option.value === preset) ?? null}
          onChange={(next) => {
            if (next !== null) setPreset(next.value)
          }}
          placeholder="선택해주세요."
          customSize={{ width: 180 }}
        />
        <StaleBadge status={aggregate.status} />
      </div>
      <WidgetError status={aggregate.status} />
      <CardRow>
        <MetricCard icon={cardIcon(iconGpu)} label="할당 GPU" value={cardValue(displayNumber(s?.allocatedGpuCount), pending)} />
        <MetricCard icon={cardIcon(iconGpu)} label="유휴 GPU" value={cardValue(displayNumber(s?.idleGpuCount), pending)} />
        <MetricCard icon={cardIcon(iconUtil)} label="고활용 GPU" value={cardValue(displayNumber(s?.highUtilizationGpuCount), pending)} />
        <MetricCard icon={cardIcon(iconUtil)} label="VRAM Utilization" value={cardValue(formatPercent(s?.vramUtilization), pending)} />
        <MetricCard
          icon={cardIcon(iconVram)}
          label="VRAM Used / Total"
          value={cardValue(`${formatMb(s?.vramUsedMb)} / ${formatMb(s?.vramTotalMb)}`, pending)}
        />
        <MetricCard icon={cardIcon(iconVram)} label="Peak VRAM" value={cardValue(formatMb(s?.peakVramMb), pending)} />
      </CardRow>
      <SectionCard title="GPU 할당 단위 (GPU Utilization 상위)" headerRight={<StaleBadge status={rankings.status} />}>
        <div className="p-5">
          {rankings.status.isError && !rankings.status.hasData ? (
            <WidgetError status={rankings.status} fill />
          ) : (
            <div className="grid h-[420px]">
              <Table
                columns={columns}
                data={rows}
                totalCount={rows.length}
                getRowId={(row) => row.id}
                sorting={sorting}
                setSorting={setSorting}
                pagination={pagination}
                setPagination={setPagination}
                isLoading={rankings.status.isPending}
                emptyMessage="이 가상머신에 할당된 GPU가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}

/** 모니터링 탭 — metric 4종 GPU별 계열. 대시보드 계약은 `from/to`(ISO)만 받고 `step`이 없다 */
function MonitoringTab({ scope }: { scope: VmGpuScope }) {
  const [preset, setPreset] = useState<TrendPreset>('today')
  const range = useMemo(() => toTrendRange(new Date(), preset), [preset])

  return (
    <div className="flex flex-col gap-4">
      <SourceNotice />
      <Select
        label="기간"
        options={TREND_PRESET_OPTIONS.filter((option) => option.value !== 'custom')}
        value={TREND_PRESET_OPTIONS.find((option) => option.value === preset) ?? null}
        onChange={(next) => {
          if (next !== null) setPreset(next.value)
        }}
        placeholder="선택해주세요."
        customSize={{ width: 180 }}
      />
      {range === null ? (
        <WidgetMessage>기간을 선택해주세요</WidgetMessage>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {VM_GPU_AGGREGATE_METRICS.map((metric) => (
            <TrendCard key={metric.code} scope={scope} range={{ from: range.from, to: range.to }} spanSeconds={rangeSpanSeconds(range)} metric={metric} />
          ))}
        </div>
      )}
    </div>
  )
}

function TrendCard({
  scope,
  range,
  spanSeconds,
  metric,
}: {
  scope: VmGpuScope
  range: { from: string; to: string }
  spanSeconds: number
  metric: { code: GpuMetric; label: string }
}) {
  const query = useWidgetQuery(useVmGpuTrendQuery(scope, range, metric.code, metric.label, true), explorerErrorMessage)
  if (query.data === undefined) {
    return (
      <div className="flex min-w-0 flex-col gap-2 rounded-md border border-gray-75 bg-white p-4">
        <p className="text-[13px] font-semibold text-gray-900">
          {metric.label} ({vmGpuMetricUnit(metric.code)})
        </p>
        <div className="flex h-[220px] flex-col">
          {query.status.isPending ? <WidgetMessage>불러오는 중</WidgetMessage> : <WidgetError status={query.status} fill />}
        </div>
      </div>
    )
  }
  return <SeriesChart series={query.data} spanSeconds={spanSeconds} />
}

interface VmGpuAggregateOverviewProps {
  scope: VmGpuScope
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
}

/**
 * VM GPU 그룹 화면 — RESOURCE-EXPLORER-API-UI-DIFF-061 / RESOURCE-EXPLORER-UI-DESIGN-032.
 *
 * `vm/gpu/**`가 미매핑(403, A-13)이라 **GPU 대시보드 집계 API를 차용**해 화면을 연다(사용자 결정 Q-14 = 옵션 1).
 * Figma 정의가 없어 기존 카테고리 화면 패턴(출처 안내 + 카드 그리드 + 목록 + 차트 그리드)을 이식했다.
 *
 * `vm/gpu/*`가 실제로 열리면 이 화면은 **대체된다** — 그때는 인스턴스별 목록·할당 정보를 주는 계약이므로
 * 집계 차용을 유지할 이유가 없다. 그래서 query key를 `gpu-aggregate`로 분리해 두었다.
 */
export default function VmGpuAggregateOverview({ scope, tab, onChangeTab }: VmGpuAggregateOverviewProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) => (active === 'overview' ? <OverviewTab scope={scope} /> : <MonitoringTab scope={scope} />)}
    />
  )
}
