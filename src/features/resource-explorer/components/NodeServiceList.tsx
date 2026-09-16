import { useMemo, useRef, useState } from 'react'
import { Badge, Button, CellCheckbox, IconButton, SearchInput, Table, useTableSelection, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useDeleteCollectService } from '../hooks/useCollectServiceMutations'
import { useListQueryState } from '../hooks/useListQueryState'
import { useNodeServicesQuery } from '../hooks/useResourceExplorerQueries'
import { EMPTY_VALUE, displayNumber } from '../model/explorerFormat'
import type { ServiceItemViewModel } from '../types/explorer'
import CollectServiceDeleteDialog from './CollectServiceDeleteDialog'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

interface NodeServiceListProps {
  nodeId: string
  /** 트리 노드 id — 위저드 복귀 URL(`?node=…&tab=logs`) */
  treeId: string
  onNavigate: (path: string) => void
}

/** `logStatus` 라벨 — 설정 저장과 실제 수집을 구분해 표기(계약 enum RECENT_LOGS|NO_RECENT_LOGS|UNKNOWN|UNCONFIGURED) */
const LOG_STATUS_LABELS: Record<string, string> = {
  RECENT_LOGS: '최근 로그 수집됨',
  NO_RECENT_LOGS: '최근 로그 없음',
  UNKNOWN: '수집 상태 미확인',
  UNCONFIGURED: '수집 미설정',
}

/**
 * 로그/트레이스 탭 — 수집 서비스 목록 + 추가·편집·삭제 (Figma 10:47480 · RESOURCE-EXPLORER-UI-DESIGN-013, FR-039 개정).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-018: 로그/트레이스 서브탭·상세·서비스명 링크는 별도 feature(Clarify Q-6 B) → 렌더하지 않는다.
 * RESOURCE-EXPLORER-API-UI-DIFF-034: `status`(수집 상태)·`logStatus`(로그 유무)는 서버 원값 — "설정 저장 ≠ 실제 수집".
 * 행 단일 선택(010 정책 목록 선례) → 편집·삭제 활성. 추가/편집은 별도 라우트 위저드, 삭제는 AlertDialog → `DELETE`.
 */
export default function NodeServiceList({ nodeId, treeId, onNavigate }: NodeServiceListProps) {
  const listState = useListQueryState(SORT_FIELDS.services)
  const [keyword, setKeyword] = useState('')
  const services = useWidgetQuery(useNodeServicesQuery(nodeId, listState.list, true), explorerErrorMessage)
  const { rowSelection, setRowSelection } = useTableSelection()
  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id])
  const selected = selectedIds.length === 1 ? (services.data?.items.find((item) => item.serviceId === selectedIds[0]) ?? null) : null
  const [deleteTarget, setDeleteTarget] = useState<ServiceItemViewModel | null>(null)
  const remove = useDeleteCollectService(nodeId)
  // FR-051: 같은 tick의 중복 클릭은 isPending이 아직 false라 ref로 차단(브라우저 검증에서 DELETE 2회 발생 → 수정)
  const deleting = useRef(false)

  const wizardBase = `/observability/resource-explorer/node/${encodeURIComponent(nodeId)}/services`
  const returnQuery = `?node=${encodeURIComponent(treeId)}`

  const columns = useMemo<ColDef<ServiceItemViewModel>[]>(
    () => [
      // 단일 선택 체크 컬럼(Figma 10:47480 행 선택 → 편집·삭제 활성). 헤더 전체 선택은 두지 않는다(1건 작업만).
      {
        id: 'select',
        header: '',
        size: 40,
        enableSorting: false,
        cell: ({ row }: { row: TableRow<ServiceItemViewModel> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'serviceName', header: '서비스명', accessorFn: (row: ServiceItemViewModel) => row.serviceName ?? EMPTY_VALUE },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: ServiceItemViewModel) => row.status ?? '',
        cell: ({ row }: { row: TableRow<ServiceItemViewModel> }) => {
          const { status, logStatus } = row.original
          if (status === null) return <span className="text-gray-300">{EMPTY_VALUE}</span>
          return (
            <span className="flex items-center gap-1.5" title={logStatus === null ? undefined : (LOG_STATUS_LABELS[logStatus] ?? logStatus)}>
              <Badge color="neutral">{status}</Badge>
              {logStatus !== null && <span className="text-[12px] text-gray-300">{LOG_STATUS_LABELS[logStatus] ?? logStatus}</span>}
            </span>
          )
        },
        meta: { enableTooltip: false },
      },
      { id: 'port', header: '포트', accessorFn: (row: ServiceItemViewModel) => displayNumber(row.port), size: 100 },
      { id: 'pid', header: 'PID', accessorFn: (row: ServiceItemViewModel) => displayNumber(row.pid), size: 100 },
      { id: 'description', header: '설명', accessorFn: (row: ServiceItemViewModel) => row.description ?? EMPTY_VALUE, enableSorting: false },
    ],
    [],
  )

  return (
    <div className="p-5">
      <SectionCard title="수집 서비스" headerRight={<StaleBadge status={services.status} />}>
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Button color="primary" onClick={() => onNavigate(`${wizardBase}/create${returnQuery}`)}>
                서비스 추가
              </Button>
              <Button color="secondary" disabled={selected === null} onClick={() => selected !== null && onNavigate(`${wizardBase}/${encodeURIComponent(selected.serviceId)}/edit${returnQuery}`)}>
                편집
              </Button>
              <Button color="secondary" disabled={selected === null || remove.isPending} onClick={() => setDeleteTarget(selected)}>
                삭제
              </Button>
              <div className="mx-1.5 h-7 w-px bg-gray-50" />
              <SearchInput
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onSearch={(next) => listState.applyFilter({ keyword: next })}
                placeholder="검색어를 입력해주세요."
                customSize={{ width: 240 }}
              />
            </div>
            <IconButton icon="refresh" tooltip="새로고침" onClick={services.status.retry} disabled={services.status.isFetching} />
          </div>
          {services.status.isError && !services.status.hasData ? (
            <WidgetError status={services.status} fill />
          ) : (
            <div className="grid h-[420px]">
              <Table
                columns={columns}
                data={services.data?.items ?? []}
                totalCount={services.data?.totalElements ?? 0}
                getRowId={(row) => row.serviceId}
                rowSelection={rowSelection}
                setRowSelection={setRowSelection}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={services.status.isPending}
                emptyMessage="수집 서비스가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
      <CollectServiceDeleteDialog
        target={deleteTarget}
        isPending={remove.isPending}
        onConfirm={() => {
          if (deleteTarget === null || remove.isPending || deleting.current) return
          deleting.current = true
          remove.mutate(deleteTarget.serviceId, {
            onSuccess: () => {
              setDeleteTarget(null)
              setRowSelection({})
            },
            onSettled: () => {
              deleting.current = false
            },
          })
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
