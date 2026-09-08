import { useMemo, useState } from 'react'
import { SearchInput, Table, type ColDef, type PaginationState, type TableRow } from '@innogrid/ui'
import { alarmErrorMessage, useAlarmPolicyResources } from '../api/alarmQueries'
import { initialResourceQuery, type AppliedResourceQuery } from '../model/alarmQuery'
import type { PolicyTargetViewModel } from '../types/alarm'

interface PolicyTargetTableProps {
  policyId: string
  /** 상세 페이지 카드에서는 Figma(10:35625)대로 검색 필터를 함께 보인다 */
  withSearch?: boolean
}

/**
 * 정책 대상 자원 표 (Figma 10:35625 — 이름 링크 시각/별칭/ID).
 *
 * ALARM-API-UI-DIFF-015 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 정책에 내장된 targets[] 를 클라이언트 페이징(Phase 1)
 * Swagger: GET /policies/{id}/resources — keyword·page·size≤100·sort 기본 name,asc(허용 필드 미기재)
 * 처리: 탭 마운트 시 서버 페이징 query. 검색은 keyword 파라미터. 정렬은 서버 기본(name) 고정으로 헤더 정렬 비활성
 * 제한: 정렬 허용 필드 실측 후 활성화
 */
export default function PolicyTargetTable({ policyId, withSearch = false }: PolicyTargetTableProps) {
  const [applied, setApplied] = useState<AppliedResourceQuery>(initialResourceQuery)
  const [keyword, setKeyword] = useState('')
  const resources = useAlarmPolicyResources(policyId, applied)

  const columns = useMemo<ColDef<PolicyTargetViewModel>[]>(
    () => [
      {
        id: 'name',
        header: '이름',
        accessorKey: 'name',
        enableSorting: false,
        cell: ({ row }: { row: TableRow<PolicyTargetViewModel> }) => (
          <span className="truncate text-[13px] font-medium text-status-positive">{row.original.name}</span>
        ),
      },
      { id: 'alias', header: '별칭', accessorKey: 'alias', enableSorting: false },
      { id: 'resourceId', header: 'ID', accessorKey: 'resourceId', enableSorting: false },
    ],
    [],
  )

  const handlePaginationChange: React.Dispatch<React.SetStateAction<PaginationState>> = (updater) => {
    const current = { pageIndex: applied.page - 1, pageSize: applied.size }
    const next = typeof updater === 'function' ? updater(current) : updater
    setApplied((prev) => ({ ...prev, page: next.pageIndex + 1 }))
  }

  return (
    <div className="flex flex-col gap-3">
      {withSearch && (
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={(next) => setApplied((prev) => ({ ...prev, keyword: next, page: 1 }))}
          placeholder="검색어를 입력해주세요."
          customSize={{ width: 240 }}
        />
      )}
      {/* 가상 스크롤 Table 높이 — 페이지 크기 기준 고정(10행 + 헤더 + 페이징) */}
      <div className="grid h-[514px]">
        <Table
          columns={columns}
          data={resources.data?.items ?? []}
          totalCount={resources.data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          pagination={{ pageIndex: applied.page - 1, pageSize: applied.size }}
          setPagination={handlePaginationChange}
          isLoading={resources.isPending}
          isError={resources.isError}
          errorMessage={alarmErrorMessage(resources.error)}
          emptyMessage="대상 자원이 없습니다."
        />
      </div>
    </div>
  )
}
