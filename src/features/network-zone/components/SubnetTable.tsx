import { useMemo } from 'react'
import {
  Progress,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type TableRow,
} from '@innogrid/ui'
import type { SubnetViewModel } from '../types/networkZone'

/** 표시용 백분율(버림 — Figma 1:48072가 14/254를 5%로 표기). 0~100으로 보정한다. */
function usagePercent(subnet: SubnetViewModel): number {
  if (subnet.ipTotal <= 0) return 0
  return Math.min(100, Math.max(0, Math.floor((subnet.ipUsed / subnet.ipTotal) * 100)))
}

interface SubnetTableProps {
  /** 검색 조건이 적용된 목록 — 필터링은 상세 페이지가 수행한다(R-11b 대안). */
  subnets: SubnetViewModel[]
  /** 확정된 검색어. 데이터 없음과 검색 결과 없음 문구 구분에만 쓴다. */
  searchKeyword: string
}

/**
 * 상세 화면 서브넷 탭 테이블 (Figma 1:48062 헤더·1:48072 행).
 * IP 주소 이용 셀은 "사용 / 전체"·백분율 라벨과 Progress 막대를 조합한다
 * (research.md R-7 — Progress는 막대만 제공, 라벨 조합 형태 없음).
 */
export default function SubnetTable({ subnets, searchKeyword }: SubnetTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<SubnetViewModel>[]>(
    () => [
      { id: 'cidr', header: '서브넷 (CIDR)', accessorKey: 'cidr' },
      { id: 'ipRange', header: 'IP 주소 범위', accessorKey: 'ipRange' },
      {
        id: 'ipUsage',
        header: 'IP 주소 이용',
        accessorFn: (row: SubnetViewModel) => usagePercent(row),
        // 파라미터 타입 명시: @innogrid/ui가 @tanstack/react-table 타입 의존을
        // 선언하지 않아 ColDef의 콜백 시그니처가 추론되지 않는다(설치본 결함).
        cell: ({ row }: { row: TableRow<SubnetViewModel> }) => {
          const { ipUsed, ipTotal } = row.original
          const percent = usagePercent(row.original)
          return (
            // 셀 래퍼가 콘텐츠 폭으로 줄어들지 않도록 고정 폭을 준다(Figma 1:48076 — 200px 세트).
            <div className="flex w-[200px] flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-gray-300">
                  {ipUsed} / {ipTotal}
                </span>
                <span className="text-[13px] font-medium text-gray-600">{percent}%</span>
              </div>
              <Progress value={percent} color="#0066FF" customSize={{ width: '100%', height: 4 }} />
            </div>
          )
        },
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
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={subnets}
      totalCount={subnets.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      emptyMessage={searchKeyword === '' ? '등록된 서브넷이 없습니다.' : '검색 결과가 없습니다.'}
    />
  )
}
