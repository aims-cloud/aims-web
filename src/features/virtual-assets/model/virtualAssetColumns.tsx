import { Badge, type BadgeProps, type ColDef, type TableRow } from '@innogrid/ui'
import type { VirtualServer, VirtualServerSystemStatus, VirtualizationAsset } from '../types/virtualAsset'

/**
 * 상위 테이블 데이터 8컬럼 (specs/021 FR-005, Figma 13:165808). 확장 전용 첫 컬럼은
 * 상태 의존(onClick) 때문에 VirtualAssetTable에서 조합한다. 숫자 컬럼은 accessorKey가
 * number라 tanstack 기본 정렬이 수치 비교다.
 */
export const VIRTUAL_ASSET_COLUMNS: ColDef<VirtualizationAsset>[] = [
  { id: 'deploymentDomain', header: '배포영역', accessorKey: 'deploymentDomain' },
  { id: 'hostName', header: '호스트명', accessorKey: 'hostName' },
  { id: 'alias', header: '별칭', accessorKey: 'alias' },
  { id: 'serialNumber', header: '시리얼 넘버', accessorKey: 'serialNumber' },
  { id: 'virtualServerCount', header: '가상서버 수', accessorKey: 'virtualServerCount' },
  { id: 'datastoreCount', header: '데이터스토어 수', accessorKey: 'datastoreCount' },
  { id: 'vCore', header: 'vCore', accessorKey: 'vCore' },
  { id: 'allocatedCore', header: '할당된 코어', accessorKey: 'allocatedCore' },
]

export const SYSTEM_STATUS_LABELS: Record<VirtualServerSystemStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  error: 'Error',
}

/**
 * 상태 → Badge color (research D-5). active='important'는 Figma 칩(#DDFAD6/#31AB17)과
 * 일치(006·007·008 판정 승계), inactive=회색, error=빨강.
 */
export const SYSTEM_STATUS_COLORS: Record<VirtualServerSystemStatus, BadgeProps['color']> = {
  active: 'important',
  inactive: 'neutral',
  error: 'error',
}

/**
 * 펼침 영역 6컬럼 (specs/021 FR-015, Figma 13:165849). IP 주소·데이터스토어는 배열을
 * 쉼표 문자열로 반환해 Table 기본 ellipsis/tooltip 정책을 그대로 쓴다(FR-017).
 * 가상서버명은 Figma 링크 색(status/positive1)이지만 상세 이동은 범위 밖 — 정적 텍스트(D-7).
 */
export const VIRTUAL_SERVER_COLUMNS: ColDef<VirtualServer>[] = [
  {
    id: 'name',
    header: '가상서버명',
    accessorKey: 'name',
    cell: ({ row }: { row: TableRow<VirtualServer> }) => (
      <span className="text-status-positive">{row.original.name}</span>
    ),
  },
  { id: 'alias', header: '별칭', accessorKey: 'alias' },
  {
    id: 'systemStatus',
    header: '시스템 상태',
    accessorKey: 'systemStatus',
    meta: { enableTooltip: false },
    cell: ({ row }: { row: TableRow<VirtualServer> }) => {
      const status: VirtualServerSystemStatus = row.original.systemStatus
      return <Badge color={SYSTEM_STATUS_COLORS[status]}>{SYSTEM_STATUS_LABELS[status]}</Badge>
    },
  },
  {
    id: 'ipAddresses',
    header: 'IP 주소',
    size: 360,
    accessorFn: (row: VirtualServer) => row.ipAddresses.join(', '),
  },
  { id: 'cluster', header: '클러스터', accessorKey: 'cluster' },
  {
    id: 'datastores',
    header: '데이터스토어',
    size: 360,
    accessorFn: (row: VirtualServer) => row.datastores.join(', '),
  },
]
