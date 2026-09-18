import { useMemo, useState } from 'react'
import { Badge, SearchInput, Select, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { CategoryScope } from '../api/resourceExplorerApi'
import { SERVICE_STATUS_TREND_METRICS, SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useServiceStatusSummaryQuery, useServiceUnitsQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber } from '../model/explorerFormat'
import type { ServiceUnitViewModel } from '../types/explorer'
import iconService from '../assets/tree-process-status.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import MonitoringTab from './MonitoringTab'
import SectionCard from './SectionCard'
import { CardRow, CollectorMissingNotice } from './CategoryPrimitives'
import { cardIcon, cardValue } from './categoryCardParts'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/** 계약 enum 5종 — 값을 추가하거나 번역하지 않는다(systemd 표준 용어) */
const STATE_OPTIONS = [
  { value: '', label: '전체' },
  { value: 'ACTIVE', label: 'ACTIVE' },
  { value: 'INACTIVE', label: 'INACTIVE' },
  { value: 'FAILED', label: 'FAILED' },
  { value: 'ACTIVATING', label: 'ACTIVATING' },
  { value: 'DEACTIVATING', label: 'DEACTIVATING' },
]

/**
 * Service Status 개요 탭 — RESOURCE-EXPLORER-UI-DESIGN-025. 카드 6 + systemd 유닛 목록.
 *
 * 목록은 기존 `NodeListSection` 패턴대로 **서버 필터·검색·정렬·페이징**을 쓴다(DIFF-012 승계).
 * `--collector.systemd`가 없으면 계약상 **전 필드 `null`** → 배지 + `-`. 0으로 표시하지 않는다(FR-066).
 */
function OverviewTab({ scope }: { scope: CategoryScope }) {
  const listState = useListQueryState(SORT_FIELDS.serviceUnits)
  const [state, setState] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const summary = useWidgetQuery(useServiceStatusSummaryQuery(scope, true), explorerErrorMessage)
  const units = useWidgetQuery(useServiceUnitsQuery(scope, listState.list, state === '' ? null : state, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data
  const failed = s?.failedCount ?? 0

  const columns = useMemo<ColDef<ServiceUnitViewModel>[]>(
    () => [
      { id: 'name', header: '유닛명', accessorKey: 'name' },
      { id: 'type', header: '유형', accessorFn: (row: ServiceUnitViewModel) => (row.type === '' ? EMPTY_VALUE : row.type), size: 140 },
      {
        id: 'state',
        header: '상태',
        accessorFn: (row: ServiceUnitViewModel) => row.state,
        // systemd 표준 용어 원값 — 한글로 바꾸지 않는다
        cell: ({ row }: { row: TableRow<ServiceUnitViewModel> }) =>
          row.original.state === '' ? (
            <span className="text-gray-300">{EMPTY_VALUE}</span>
          ) : (
            <Badge color={row.original.state === 'FAILED' ? 'error' : row.original.state === 'ACTIVE' ? 'normal' : 'neutral'}>{row.original.state}</Badge>
          ),
        size: 150,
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
      {s?.systemdMissing === true && (
        <CollectorMissingNotice>
          <code>--collector.systemd</code> 미탑재 — systemd 유닛 지표가 수집되지 않습니다.
        </CollectorMissingNotice>
      )}
      <CardRow>
        <MetricCard icon={cardIcon(iconService)} label="전체 유닛" value={cardValue(displayNumber(s?.totalCount), pending)} />
        <MetricCard icon={cardIcon(iconService)} label="Active" value={cardValue(displayNumber(s?.activeCount), pending)} />
        <MetricCard icon={cardIcon(iconService)} label="Inactive" value={cardValue(displayNumber(s?.inactiveCount), pending)} />
        <MetricCard
          icon={cardIcon(iconService)}
          label="Failed"
          value={cardValue(displayNumber(s?.failedCount), pending)}
          caption={failed > 0 ? '실패 유닛 있음' : undefined}
        />
        <MetricCard icon={cardIcon(iconService)} label="Activating" value={cardValue(displayNumber(s?.activatingCount), pending)} />
        <MetricCard icon={cardIcon(iconService)} label="Deactivating" value={cardValue(displayNumber(s?.deactivatingCount), pending)} />
      </CardRow>
      <SectionCard title="systemd 유닛 목록" headerRight={<StaleBadge status={units.status} />}>
        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-end gap-2">
            <Select
              label="상태"
              options={STATE_OPTIONS}
              value={STATE_OPTIONS.find((option) => option.value === state) ?? STATE_OPTIONS[0]}
              onChange={(next) => {
                // 필터 변경 시 첫 페이지로 — useListQueryState.applyFilter가 pageIndex를 0으로 되돌린다
                if (next !== null) {
                  setState(next.value)
                  listState.applyFilter({})
                }
              }}
              placeholder="선택해주세요."
              customSize={{ width: 180 }}
            />
            {/* 서버 keyword 검색(유닛명 부분일치·대소문자 무시) — 기존 AreaListSection과 같은 SearchInput 패턴 */}
            <SearchInput
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
              onSearch={(next) => listState.applyFilter({ keyword: next })}
              placeholder="유닛명으로 검색"
              customSize={{ width: 240 }}
            />
          </div>
          {units.status.isError && !units.status.hasData ? (
            <WidgetError status={units.status} fill />
          ) : (
            <div className="grid h-[520px]">
              <Table
                columns={columns}
                data={units.data?.items ?? []}
                totalCount={units.data?.totalElements ?? 0}
                getRowId={(row) => row.id}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={units.status.isPending}
                emptyMessage="systemd 유닛 정보가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface ServiceStatusOverviewProps {
  scope: CategoryScope
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
}

/** Service Status 카테고리 화면 — RESOURCE-EXPLORER-API-UI-DIFF-051·052 / DESIGN-025 (노드·VM 공용) */
export default function ServiceStatusOverview({ scope, tab, onChangeTab, autoRefresh, onChangeAutoRefresh, refreshTick }: ServiceStatusOverviewProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab scope={scope} />
        ) : (
          <MonitoringTab
            mode={{ type: 'interval', scope, category: 'service-status' }}
            metrics={SERVICE_STATUS_TREND_METRICS}
            autoRefresh={autoRefresh}
            onChangeAutoRefresh={onChangeAutoRefresh}
            refreshTick={refreshTick}
          />
        )
      }
    />
  )
}
