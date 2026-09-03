import type { ColDef, TableRow } from '@innogrid/ui'
import {
  metricSortValue,
  type PeriodUsageItem,
  type ResourceUsageItem,
  type ResourceUsageKind,
  type UsageMetric,
} from '../types/resourceUsage'
import { KIND_NAME_LABELS } from './resourceUsagePresentation'
import ResourceTypeCell from '../components/ResourceTypeCell'
import UsageMetricCell from '../components/UsageMetricCell'

/**
 * kind별 column factory (specs/013 T013 — 탭별 Table 3중 복제 대신 제한된 범용화).
 * 사용률 컬럼은 accessorFn이 백분율 수치를 반환해 표시 문자열이 아닌 숫자로 정렬된다
 * (FR-016, null은 -1로 최하위). 파드는 Disk/GPU 컬럼을 만들지 않는다(FR-006).
 */

type MetricField<T> = { id: string; header: string; pick: (row: T) => UsageMetric | null }

function metricColumn<T>(field: MetricField<T>): ColDef<T> {
  return {
    id: field.id,
    header: field.header,
    accessorFn: (row: T) => metricSortValue(field.pick(row)),
    cell: ({ row }: { row: TableRow<T> }) => <UsageMetricCell metric={field.pick(row.original)} />,
    size: 160,
    meta: { enableTooltip: false },
  }
}

/** kind별 지표 필드 집합 — 파드는 CPU/Memory만(FR-006) */
function metricFieldsFor<T extends ResourceUsageItem | PeriodUsageItem>(
  kind: ResourceUsageKind,
): MetricField<T>[] {
  const fields: MetricField<T>[] = [
    { id: 'cpuMax', header: 'CPU(최대)', pick: (row) => row.cpuMax },
    { id: 'cpuAvg', header: 'CPU(평균)', pick: (row) => row.cpuAvg },
    { id: 'cpuMin', header: 'CPU(최소)', pick: (row) => row.cpuMin },
    { id: 'memMax', header: 'Memory(최대)', pick: (row) => row.memMax },
    { id: 'memAvg', header: 'Memory(평균)', pick: (row) => row.memAvg },
    { id: 'memMin', header: 'Memory(최소)', pick: (row) => row.memMin },
  ]
  if (kind !== 'pod') {
    fields.push(
      { id: 'diskMax', header: 'Disk(최대)', pick: (row) => row.diskMax },
      { id: 'diskAvg', header: 'Disk(평균)', pick: (row) => row.diskAvg },
      { id: 'diskMin', header: 'Disk(최소)', pick: (row) => row.diskMin },
      { id: 'gpuMax', header: 'GPU 사용률 (최대)', pick: (row) => row.gpuMax },
    )
  }
  return fields
}

export function usageListColumns(kind: ResourceUsageKind): ColDef<ResourceUsageItem>[] {
  return [
    {
      id: 'resourceType',
      header: '리소스 종류',
      accessorKey: 'resourceType',
      cell: ({ row }: { row: TableRow<ResourceUsageItem> }) => (
        <ResourceTypeCell resourceType={row.original.resourceType} />
      ),
      size: 150,
      meta: { enableTooltip: false },
    },
    { id: 'displayName', header: KIND_NAME_LABELS[kind], accessorKey: 'displayName', size: 160 },
    ...metricFieldsFor<ResourceUsageItem>(kind).map(metricColumn),
  ]
}

export function periodUsageColumns(kind: ResourceUsageKind): ColDef<PeriodUsageItem>[] {
  return [
    { id: 'targetName', header: KIND_NAME_LABELS[kind], accessorKey: 'targetName', size: 160 },
    { id: 'period', header: '기간', accessorKey: 'period', size: 140 },
    ...metricFieldsFor<PeriodUsageItem>(kind).map(metricColumn),
  ]
}
