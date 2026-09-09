import { useMemo } from 'react'
import {
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import { ipUsagePercent } from '../model/ipUsage'
import type { SubnetViewModel } from '../types/subnet'
import IpUsageIndicator from './IpUsageIndicator'

interface SubnetTableProps {
  /** 검색·필터가 적용된 목록 — 필터링은 페이지가 수행한다(research R-04). */
  subnets: SubnetViewModel[]
  /** 검색·필터 조건 존재 여부. 데이터 없음과 결과 없음 문구 구분에만 쓴다(FR-010). */
  searchApplied: boolean
  /** true면 네트워크 구역 링크 컬럼을 포함한 8컬럼(서브넷 목록), 아니면 7컬럼(구역 상세 탭). */
  showZoneColumn?: boolean
  /** 구역 링크 셀 클릭(FR-005). showZoneColumn일 때만 사용된다. */
  onClickZone?: (zoneId: string) => void
  /** 단일 선택 상태(서브넷 목록 전용 — 구역 상세 탭은 선택 없음). */
  rowSelection?: RowSelection
  setRowSelection?: React.Dispatch<React.SetStateAction<RowSelection>>
  /** 서버 조회 상태(005 Phase 2 구역 상세 탭). 006 화면은 기본값 */
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * 서브넷 테이블 (목록: Figma 1:45478·1:45484 / 구역 상세 탭: 1:48062).
 * IP 주소 이용 셀은 라벨과 Progress 막대를 조합한다(005 검증 구성).
 * SUBNET-API-UI-DIFF-006: 정렬·클라이언트 페이지네이션·검색 결과 없음 문구는 Table 내장(서버 파라미터 없음).
 * 구역 링크 셀은 data-skip-row-click(TBL-SYS-GUARD)으로 행 선택과 분리한다.
 */
export default function SubnetTable({
  subnets,
  searchApplied,
  showZoneColumn = false,
  onClickZone,
  rowSelection,
  setRowSelection,
  isLoading = false,
  isError = false,
  errorMessage,
}: SubnetTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<SubnetViewModel>[]>(() => {
    const zoneColumn: ColDef<SubnetViewModel>[] = showZoneColumn
      ? [
          {
            id: 'zoneName',
            header: '네트워크 구역',
            accessorKey: 'zoneName',
            // 링크 스타일 텍스트 셀 — innogrid-ui에 텍스트 링크형 컴포넌트가 없어
            // 직접 구현한다(R-06, 선례: TopologyTable). data-skip-row-click으로
            // 행 선택을 유발하지 않는다(FR-005, TBL-SYS-GUARD).
            cell: ({ row }: { row: TableRow<SubnetViewModel> }) => (
              <span data-skip-row-click>
                <button
                  type="button"
                  className="cursor-pointer truncate text-status-positive"
                  onClick={() => onClickZone?.(row.original.zoneId)}
                >
                  {row.original.zoneName}
                </button>
              </span>
            ),
          },
        ]
      : []

    return [
      { id: 'cidr', header: '서브넷 (CIDR)', accessorKey: 'cidr' },
      ...zoneColumn,
      { id: 'ipRange', header: 'IP 주소 범위', accessorKey: 'ipRange' },
      {
        id: 'ipUsage',
        header: 'IP 주소 이용',
        // SUBNET-API-UI-DIFF-019: 서버 미제공(null)은 정렬값 -1(맨 아래), 표시는 IpUsageIndicator가 "-"
        accessorFn: (row: SubnetViewModel) =>
          row.ipUsed === null || row.ipTotal === null ? -1 : (row.usagePercent !== undefined ? Math.floor(row.usagePercent) : ipUsagePercent(row.ipUsed, row.ipTotal)),
        // 파라미터 타입 명시: @innogrid/ui가 @tanstack/react-table 타입 의존을
        // 선언하지 않아 ColDef의 콜백 시그니처가 추론되지 않는다(설치본 결함).
        cell: ({ row }: { row: TableRow<SubnetViewModel> }) => (
          // 목록 컬럼은 균등 분할(약 170px 가용)이라 기본 200px가 잘린다(Figma도 목록은 셀 폭 맞춤).
          <IpUsageIndicator
            used={row.original.ipUsed}
            total={row.original.ipTotal}
            usagePercent={row.original.usagePercent}
            width={150}
          />
        ),
      },
      {
        id: 'gateway',
        header: '기본 게이트웨이',
        accessorFn: (row: SubnetViewModel) => row.gateway ?? '-',
      },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: SubnetViewModel) => row.description ?? '-',
      },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
      { id: 'updatedAt', header: '수정 일시', accessorKey: 'updatedAt' },
    ]
  }, [showZoneColumn, onClickZone])

  // 마지막 페이지의 마지막 행 삭제 후 pageIndex 범위 보정(SUBNET-API-UI-DIFF-011, 005 NetworkZoneTable 동일)
  const lastPageIndex = Math.max(0, Math.ceil(subnets.length / pagination.pageSize) - 1)
  const clampedPagination =
    pagination.pageIndex > lastPageIndex ? { ...pagination, pageIndex: lastPageIndex } : pagination

  return (
    <Table
      columns={columns}
      data={subnets}
      totalCount={subnets.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={clampedPagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '등록된 서브넷이 없습니다.'}
    />
  )
}
