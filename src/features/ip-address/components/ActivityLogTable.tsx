import { useMemo } from 'react'
import { Table, useTablePagination, useTableSort, type ColDef } from '@innogrid/ui'
import type { ActivityLogViewModel } from '../types/ipAddress'

interface ActivityLogTableProps {
  /** 검색이 적용된 목록 — 필터링은 상세 페이지가 수행한다(research R-04). */
  logs: ActivityLogViewModel[]
  /** 검색 조건 존재 여부. 데이터 없음과 결과 없음 문구 구분에만 쓴다. */
  searchApplied: boolean
  /** IP-ADDRESS-API-UI-DIFF-018: 조회 상태 */
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * IP 주소 상세의 행위 이력 테이블 (Figma 3:58517 헤더·3:58526 행).
 * 결과 컬럼은 일반 텍스트로 표시한다 — 칩 아님(FR-021, Figma 기준).
 */
export default function ActivityLogTable({
  logs,
  searchApplied,
  isLoading = false,
  isError = false,
  errorMessage,
}: ActivityLogTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<ActivityLogViewModel>[]>(
    () => [
      { id: 'user', header: '사용자', accessorKey: 'user' },
      {
        id: 'accessIp',
        header: '접속 IP',
        accessorFn: (row: ActivityLogViewModel) => row.accessIp ?? '-',
      },
      { id: 'action', header: '작업', accessorKey: 'action' },
      {
        id: 'content',
        header: '내용',
        accessorFn: (row: ActivityLogViewModel) => row.content ?? '-',
      },
      {
        id: 'result',
        header: '결과',
        accessorFn: (row: ActivityLogViewModel) => row.result ?? '-',
      },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: ActivityLogViewModel) => row.description ?? '-',
      },
      { id: 'startedAt', header: '시작 일시', accessorKey: 'startedAt' },
      { id: 'finishedAt', header: '완료 일시', accessorKey: 'finishedAt' },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={logs}
      totalCount={logs.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '행위 이력이 없습니다.'}
    />
  )
}
