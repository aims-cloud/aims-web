import { useMemo, useState } from 'react'
import { Select, Table, type ColDef } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { CategoryScope } from '../api/resourceExplorerApi'
import { DISK_IO_TREND_METRICS, SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useDiskIoDevicesQuery, useDiskIoSummaryQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerTab } from '../model/explorerSelection'
import { displayNumber, formatBytesPerSec, formatMs, formatPercent } from '../model/explorerFormat'
import type { DiskIoDeviceViewModel } from '../types/explorer'
import iconDisk from '../assets/tree-disk-io.svg'
import iconUtil from '../assets/card-utilization.svg'
import ExplorerTabs from './ExplorerTabs'
import GaugeCell from './GaugeCell'
import MetricCard from './MetricCard'
import MonitoringTab from './MonitoringTab'
import SectionCard from './SectionCard'
import { CardRow } from './CategoryPrimitives'
import { cardIcon, cardValue } from './categoryCardParts'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/** 전체 합산 옵션 — 계약: `device` 생략 시 장치 전체 합산(지연은 IOPS 가중, 사용률은 평균) */
const ALL_DEVICES = '__all__'

/**
 * Disk I/O 개요 탭 — RESOURCE-EXPLORER-UI-DESIGN-021.
 *
 * 카드 8 + 블록 장치 목록. 기존 `CpuOverview`(카드 + 서버 정렬·페이징 목록) 레이아웃을 그대로 이식했다.
 * RESOURCE-EXPLORER-API-UI-DIFF-051·052: 노드·VM 모두 지원되며 응답 schema가 같아 한 컴포넌트를 공유한다(DIFF-055).
 */
function OverviewTab({ scope, onDevicesLoaded }: { scope: CategoryScope; onDevicesLoaded: (devices: string[]) => void }) {
  const listState = useListQueryState(SORT_FIELDS.diskIoDevices)
  const summary = useWidgetQuery(useDiskIoSummaryQuery(scope, true), explorerErrorMessage)
  const devices = useWidgetQuery(useDiskIoDevicesQuery(scope, listState.list, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  const deviceNames = devices.data?.items.map((item) => item.device).filter((name) => name !== '') ?? []
  const deviceKey = deviceNames.join('|')
  useMemo(() => {
    onDevicesLoaded(deviceNames)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 목록 내용이 바뀔 때만 상위에 전달
  }, [deviceKey])

  const columns = useMemo<ColDef<DiskIoDeviceViewModel>[]>(
    () => [
      { id: 'device', header: '장치', accessorKey: 'device' },
      { id: 'readBytesPerSec', header: '읽기', accessorFn: (row: DiskIoDeviceViewModel) => formatBytesPerSec(row.readBytesPerSec), size: 120 },
      { id: 'writeBytesPerSec', header: '쓰기', accessorFn: (row: DiskIoDeviceViewModel) => formatBytesPerSec(row.writeBytesPerSec), size: 120 },
      { id: 'readIops', header: '읽기 IOPS', accessorFn: (row: DiskIoDeviceViewModel) => displayNumber(row.readIops, 1), size: 110 },
      { id: 'writeIops', header: '쓰기 IOPS', accessorFn: (row: DiskIoDeviceViewModel) => displayNumber(row.writeIops, 1), size: 110 },
      // 구간에 I/O가 없는 장치의 지연은 null — `-`로 두고 0으로 표기하지 않는다(의미가 다르다)
      { id: 'readLatencyMs', header: '읽기 지연', accessorFn: (row: DiskIoDeviceViewModel) => formatMs(row.readLatencyMs), size: 110 },
      { id: 'writeLatencyMs', header: '쓰기 지연', accessorFn: (row: DiskIoDeviceViewModel) => formatMs(row.writeLatencyMs), size: 110 },
      {
        id: 'utilizationPercent',
        header: '사용률',
        accessorFn: (row: DiskIoDeviceViewModel) => row.utilizationPercent ?? -1,
        cell: ({ row }: { row: { original: DiskIoDeviceViewModel } }) => <GaugeCell percent={row.original.utilizationPercent} />,
        size: 160,
        meta: { enableTooltip: false },
      },
    ],
    [],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <CardRow>
        <MetricCard icon={cardIcon(iconDisk)} label="장치 수" value={cardValue(displayNumber(s?.deviceCount), pending)} />
        <MetricCard icon={cardIcon(iconDisk)} label="읽기" value={cardValue(formatBytesPerSec(s?.readBytesPerSec), pending)} />
        <MetricCard icon={cardIcon(iconDisk)} label="쓰기" value={cardValue(formatBytesPerSec(s?.writeBytesPerSec), pending)} />
        <MetricCard icon={cardIcon(iconDisk)} label="읽기 IOPS" value={cardValue(displayNumber(s?.readIops, 1), pending)} />
        <MetricCard icon={cardIcon(iconDisk)} label="쓰기 IOPS" value={cardValue(displayNumber(s?.writeIops, 1), pending)} />
        <MetricCard icon={cardIcon(iconDisk)} label="읽기 지연" value={cardValue(formatMs(s?.readLatencyMs), pending)} />
        <MetricCard icon={cardIcon(iconDisk)} label="쓰기 지연" value={cardValue(formatMs(s?.writeLatencyMs), pending)} />
        <MetricCard icon={cardIcon(iconUtil)} label="평균 사용률" value={cardValue(formatPercent(s?.utilizationPercent), pending)} />
      </CardRow>
      <SectionCard title="블록 장치 목록" headerRight={<StaleBadge status={devices.status} />}>
        <div className="p-5">
          {devices.status.isError && !devices.status.hasData ? (
            <WidgetError status={devices.status} fill />
          ) : (
            <div className="grid h-[520px]">
              <Table
                columns={columns}
                data={devices.data?.items ?? []}
                totalCount={devices.data?.totalElements ?? 0}
                getRowId={(row) => row.id}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={devices.status.isPending}
                emptyMessage="수집된 블록 장치가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface DiskIoOverviewProps {
  scope: CategoryScope
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
}

/**
 * Disk I/O 카테고리 화면 — RESOURCE-EXPLORER-API-UI-DIFF-051(노드)·052(VM) / DESIGN-021.
 *
 * Figma 정의가 없어 기존 자원 탐색기 패턴(카드 그리드 + 서버 정렬 목록 + metric 표 구동 모니터링)을 이식했다.
 * 모니터링 탭에는 계약의 `device` 필터를 노출하며, 기본값 "전체 합산"은 파라미터를 보내지 않는 상태다.
 */
export default function DiskIoOverview({ scope, tab, onChangeTab, autoRefresh, onChangeAutoRefresh, refreshTick }: DiskIoOverviewProps) {
  const [deviceOptions, setDeviceOptions] = useState<string[]>([])
  const [device, setDevice] = useState<string>(ALL_DEVICES)

  const options = useMemo(
    () => [{ value: ALL_DEVICES, label: '전체 합산' }, ...deviceOptions.map((name) => ({ value: name, label: name }))],
    [deviceOptions],
  )
  const selected = options.find((option) => option.value === device) ?? options[0]

  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab scope={scope} onDevicesLoaded={setDeviceOptions} />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-end gap-2">
              <Select
                label="장치"
                options={options}
                value={selected}
                onChange={(next) => {
                  if (next !== null) setDevice(next.value)
                }}
                placeholder="선택해주세요."
                customSize={{ width: 200 }}
              />
              {/* 계약 설명 그대로 노출 — 합산 방식을 오해하지 않도록 */}
              <span className="pb-2 text-xs text-gray-500">
                {device === ALL_DEVICES ? '장치 전체 합산 (지연은 IOPS 가중, 사용률은 평균)' : `장치 ${device} 단독`}
              </span>
            </div>
            <MonitoringTab
              mode={{ type: 'interval', scope, category: 'disk-io', device: device === ALL_DEVICES ? null : device }}
              metrics={DISK_IO_TREND_METRICS}
              autoRefresh={autoRefresh}
              onChangeAutoRefresh={onChangeAutoRefresh}
              refreshTick={refreshTick}
            />
          </div>
        )
      }
    />
  )
}

