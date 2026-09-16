import { useMemo, useState } from 'react'
import { Select, Table, type ColDef, type PaginationState } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useNodeUsageQuery } from '../hooks/useResourceExplorerQueries'
import { displayNumber, formatPercent } from '../model/explorerFormat'
import { INTERVAL_OPTIONS, type IntervalPreset } from '../model/period'
import type { DailyUsageViewModel } from '../types/explorer'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/** 계약 기본값 LAST_30D (일 단위 표) */
const DEFAULT_USAGE_INTERVAL: IntervalPreset = 'LAST_30D'

/**
 * 노드 "자원 사용 현황" 탭 (RESOURCE-EXPLORER-UI-DESIGN-007 — Figma 미정의, 사용량 표 패턴).
 * `node/{id}/usage?interval&page&size&sort=date,desc` — 일자별 일간 최대 CPU/Memory/File system 사용률·최대 가상머신 수.
 * 정렬은 계약에 기재된 `date`만 서버 필드 매핑(그 외 컬럼 정렬 비활성). null = 해당 일자 미수집 → "-".
 */
export default function NodeUsageTab({ nodeId }: { nodeId: string }) {
  const [interval, setInterval] = useState<IntervalPreset>(DEFAULT_USAGE_INTERVAL)
  const listState = useListQueryState(SORT_FIELDS.usage)
  const usage = useWidgetQuery(useNodeUsageQuery(nodeId, interval, listState.list, true), explorerErrorMessage)
  const intervalOption = INTERVAL_OPTIONS.find((option) => option.value === interval) ?? null

  const columns = useMemo<ColDef<DailyUsageViewModel>[]>(
    () => [
      { id: 'date', header: '일자', accessorKey: 'date', size: 140 },
      { id: 'maxCpu', header: '최대 CPU (%)', accessorFn: (row: DailyUsageViewModel) => formatPercent(row.maxCpuPercent), enableSorting: false },
      { id: 'maxMemory', header: '최대 Memory (%)', accessorFn: (row: DailyUsageViewModel) => formatPercent(row.maxMemoryPercent), enableSorting: false },
      { id: 'maxFs', header: '최대 File system (%)', accessorFn: (row: DailyUsageViewModel) => formatPercent(row.maxFsPercent), enableSorting: false },
      { id: 'maxVmCount', header: '최대 가상머신 수', accessorFn: (row: DailyUsageViewModel) => displayNumber(row.maxVmCount), enableSorting: false },
    ],
    [],
  )

  return (
    <div className="p-5">
      <SectionCard title="일자별 자원 사용 현황" headerRight={<StaleBadge status={usage.status} />}>
        <div className="flex flex-col gap-4 p-5">
          <Select
            label="조회 기간"
            options={INTERVAL_OPTIONS}
            value={intervalOption}
            onChange={(next) => {
              if (next === null) return
              setInterval(next.value)
              // 기간 변경 → 첫 페이지(DIFF-012 규칙과 동일)
              listState.setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
            }}
            placeholder="선택해주세요."
            customSize={{ width: 180 }}
          />
          {usage.status.isError && !usage.status.hasData ? (
            <WidgetError status={usage.status} fill />
          ) : (
            <div className="grid h-[604px]">
              <Table
                columns={columns}
                data={usage.data?.items ?? []}
                totalCount={usage.data?.totalElements ?? 0}
                getRowId={(row) => row.date}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={usage.status.isPending}
                emptyMessage="선택한 기간에 집계된 일자가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
