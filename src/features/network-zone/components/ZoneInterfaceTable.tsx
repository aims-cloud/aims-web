import { useMemo } from 'react'
import { Table, useTablePagination, useTableSort, type ColDef } from '@innogrid/ui'
import type { ZoneInterfaceViewModel } from '../types/networkZone'

interface ZoneInterfaceTableProps {
  interfaces: ZoneInterfaceViewModel[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
}

/**
 * 상세 — 네트워크 인터페이스 탭 (임시 표).
 * NETWORK-ZONE-API-UI-DIFF-009: Figma 1:44314는 탭만 정의하고 표 디자인이 없다 ↔ getZoneInterfaces 200
 *   → Clarify 2026-09-09 Q2=B: innogrid Table 표준형 4컬럼(배포영역/네트워크 이름/OpenStack 네트워크 ID/데이터센터),
 *   툴바 없음, 정렬·클라이언트 페이지네이션은 서브넷 탭 규칙 준용. 디자인 확정 시 컬럼만 조정한다.
 */
export default function ZoneInterfaceTable({ interfaces, isLoading, isError, errorMessage }: ZoneInterfaceTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({ initialState: { pageIndex: 0, pageSize: 10 } })

  const columns = useMemo<ColDef<ZoneInterfaceViewModel>[]>(
    () => [
      { id: 'deploymentZone', header: '배포영역', accessorFn: (row: ZoneInterfaceViewModel) => row.deploymentZone || '-' },
      { id: 'networkName', header: '네트워크 이름', accessorFn: (row: ZoneInterfaceViewModel) => row.networkName || '-' },
      {
        id: 'openstackNetworkId',
        header: 'OpenStack 네트워크 ID',
        accessorFn: (row: ZoneInterfaceViewModel) => row.openstackNetworkId || '-',
      },
      { id: 'datacenter', header: '데이터센터', accessorFn: (row: ZoneInterfaceViewModel) => row.datacenter ?? '-' },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={interfaces}
      totalCount={interfaces.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage="네트워크 인터페이스가 없습니다."
    />
  )
}
