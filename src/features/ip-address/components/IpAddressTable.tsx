import { useMemo } from 'react'
import {
  CellCheckbox,
  Checkbox,
  Table,
  useTablePagination,
  useTableSort,
  type CheckboxCheckedState,
  type ColDef,
  type HeaderCheckboxProps,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import openstackIcon from '../../../shared/assets/openstack.png'
import type { IpAddressViewModel } from '../types/ipAddress'
import IpStatusBadge from './IpStatusBadge'

interface IpAddressTableProps {
  /** 필터·검색이 적용된 목록 — 필터링은 페이지가 수행한다(research R-04). */
  ipAddresses: IpAddressViewModel[]
  /** 필터·검색 조건 존재 여부. 데이터 없음과 결과 없음 문구 구분에만 쓴다(FR-011). */
  searchApplied: boolean
  /** 다중 선택 상태 — 편집·삭제 버튼 활성 기준(FR-012). */
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  /** 작업 대상 행 — 행 본문 클릭으로 지정, 하이라이트·하단 패널 기준(FR-013). */
  activeRowId?: string
  onClickRow: (rowId: string) => void
  /** 구역·서브넷 링크 셀 클릭(FR-003) — 행 선택·작업 대상 미유발. */
  onClickZone: (zoneId: string) => void
  onClickSubnet: (subnetId: string) => void
  /** IP-ADDRESS-API-UI-DIFF-018: 조회 상태 — 빈 목록으로 위장하지 않는다 */
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * IP 주소 목록 테이블 (Figma 1:55120 헤더·1:55133 행).
 * 다중 선택(체크박스)과 작업 대상 행(onClickRow+activeRowId — MCP 문서화 용도)을
 * 함께 쓴다. 서브넷 상세의 IP 탭 테이블과는 컬럼 구성이 달라 별도다(R-01).
 * 목록에는 생성 일시만 있고 수정 일시 컬럼이 없다(Figma).
 *
 * IP-ADDRESS-API-UI-DIFF-019: 행 id = 서버 정수 id 문자열(`getRowId`) — 동일 IP 문자열이 다른 서브넷에 있어도 선택이 충돌하지 않는다.
 *   헤더 체크박스는 현재 페이지 행 기준(설치본 HeaderCheckbox는 전체 페이지 선택 — R-15a 판정 후 Checkbox+페이지 범위 API로 보정), 페이지 이동 시 선택 유지.
 * IP-ADDRESS-API-UI-DIFF-022: 할당된 자원 링크는 스타일만 — 대상 자원 상세 라우트·계약이 없어 이동 없음.
 */
export default function IpAddressTable({
  ipAddresses,
  searchApplied,
  rowSelection,
  setRowSelection,
  activeRowId,
  onClickRow,
  onClickZone,
  onClickSubnet,
  isLoading = false,
  isError = false,
  errorMessage,
}: IpAddressTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<IpAddressViewModel>[]>(
    () => [
      {
        id: 'select',
        size: 45,
        // 파라미터 타입 명시: @innogrid/ui가 @tanstack/react-table 타입 의존을
        // 선언하지 않아 콜백 시그니처가 추론되지 않는다(설치본 결함).
        // IP-ADDRESS-API-UI-DIFF-019(Clarify Q2=A): 헤더 전체 선택 = 현재 페이지 행. 설치본 HeaderCheckbox는 렌더 검증(R-15a)에서
        // 전체 페이지(82건)를 선택해 Figma·결정과 달라, 같은 table 인스턴스의 페이지 범위 API로 Checkbox(문서화 컴포넌트)를 구성한다.
        header: ({ table }: HeaderCheckboxProps<IpAddressViewModel>) => (
          <Checkbox
            id="ip-address-select-page"
            aria-label="현재 페이지 전체 선택"
            checked={
              table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false
            }
            onCheckedChange={(checked: CheckboxCheckedState) => table.toggleAllPageRowsSelected(checked === true)}
          />
        ),
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'ip', header: 'IP 주소', accessorKey: 'ip' },
      {
        id: 'zoneName',
        header: '네트워크 구역',
        accessorKey: 'zoneName',
        // 링크 스타일 텍스트 셀 — 텍스트 링크형 컴포넌트 부재(R-07 기확인).
        // data-skip-row-click으로 행 선택·작업 대상 지정을 유발하지 않는다(TBL-SYS-GUARD).
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) => (
          <span data-skip-row-click>
            <button
              type="button"
              className="cursor-pointer truncate text-status-positive"
              onClick={() => onClickZone(row.original.zoneId)}
            >
              {row.original.zoneName}
            </button>
          </span>
        ),
      },
      {
        id: 'subnetCidr',
        header: '서브넷 (CIDR)',
        accessorKey: 'subnetCidr',
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) => (
          <span data-skip-row-click>
            <button
              type="button"
              className="cursor-pointer truncate text-status-positive"
              onClick={() => onClickSubnet(row.original.subnetId)}
            >
              {row.original.subnetCidr}
            </button>
          </span>
        ),
      },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: IpAddressViewModel) => row.status,
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) => {
          const ipAddress: IpAddressViewModel = row.original
          return <IpStatusBadge status={ipAddress.status} />
        },
        meta: { enableTooltip: false },
      },
      {
        id: 'resourceType',
        // 목록에서는 자원 종류가 텍스트, 아이콘은 할당된 자원 셀에 붙는다(Figma 1:55133 —
        // 서브넷 상세 IP 탭과 표현이 반대).
        header: '자원 종류',
        // SUBNET-API-UI-DIFF-015: 서버 resourceType 원문(INSTANCE 등)을 텍스트로
        accessorFn: (row: IpAddressViewModel) => row.resourceKind ?? '-',
      },
      {
        id: 'resourceName',
        header: '할당된 자원',
        size: 160,
        accessorFn: (row: IpAddressViewModel) => row.resourceName ?? '-',
        // 링크 스타일 표시만 — 대상 자원 화면이 없어 클릭 이동은 없다(FR-005, 승계 결정).
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) =>
          row.original.resourceName !== null ? (
            <span className="flex items-center gap-1.5">
              {row.original.resourceType === 'openstack' && (
                <img src={openstackIcon} alt="OpenStack" className="size-4" />
              )}
              <span className="truncate text-status-positive">{row.original.resourceName}</span>
            </span>
          ) : (
            '-'
          ),
      },
      {
        id: 'alias',
        header: '별칭',
        accessorFn: (row: IpAddressViewModel) => row.alias ?? '-',
      },
      {
        id: 'portGroup',
        header: '연결된 포트 그룹',
        accessorFn: (row: IpAddressViewModel) => row.portGroup ?? '-',
      },
      {
        id: 'macAddress',
        header: 'MAC 주소',
        accessorFn: (row: IpAddressViewModel) => row.macAddress ?? '-',
      },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: IpAddressViewModel) => row.description ?? '-',
      },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt', size: 180 },
    ],
    [onClickZone, onClickSubnet],
  )

  // 마지막 페이지의 마지막 행 삭제 후 pageIndex 범위 보정(IP-ADDRESS-API-UI-DIFF-012, 005 NetworkZoneTable 동일)
  const lastPageIndex = Math.max(0, Math.ceil(ipAddresses.length / pagination.pageSize) - 1)
  const clampedPagination =
    pagination.pageIndex > lastPageIndex ? { ...pagination, pageIndex: lastPageIndex } : pagination

  return (
    <Table
      useMultiSelect
      columns={columns}
      data={ipAddresses}
      totalCount={ipAddresses.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={clampedPagination}
      setPagination={setPagination}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      activeRowId={activeRowId}
      onClickRow={(row) => onClickRow(row.id)}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '등록된 IP 주소가 없습니다.'}
    />
  )
}
