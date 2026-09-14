import { Badge, type ColDef, type TableRow } from '@innogrid/ui'
import type { VirtualServer, VirtualizationAsset } from '../types/virtualAsset'
import { displayList, displayNumber, displayText, statusTone } from './virtualAssetPresentation'

/**
 * 상위 테이블 데이터 8컬럼 (specs/021 FR-005, Figma 13:165808 — 구성·순서·헤더는 Phase 1 그대로).
 * 확장 전용 첫 컬럼은 상태 의존(onClick) 때문에 VirtualAssetTable에서 조합한다.
 * VIRTUAL-ASSET-API-UI-DIFF-005: OpenStack에서 별칭·시리얼 넘버·데이터스토어 수는 null → '-'. 컬럼은 Figma대로 유지한다.
 * VIRTUAL-ASSET-API-UI-DIFF-009: 가상서버 수는 서버 `vmCount` 그대로(0은 '0') — 하위 목록 길이로 보정하지 않는다.
 * 정렬은 accessorFn 원값(number|null) 기준이라 숫자 컬럼은 수치 비교, 표시만 cell에서 문자열로 바꾼다.
 */
export const VIRTUAL_ASSET_COLUMNS: ColDef<VirtualizationAsset>[] = [
  { id: 'deployZone', header: '배포영역', accessorFn: (row: VirtualizationAsset) => displayText(row.deployZone) },
  { id: 'hostName', header: '호스트명', accessorFn: (row: VirtualizationAsset) => displayText(row.hostName) },
  { id: 'alias', header: '별칭', accessorFn: (row: VirtualizationAsset) => displayText(row.alias) },
  { id: 'serialNumber', header: '시리얼 넘버', accessorFn: (row: VirtualizationAsset) => displayText(row.serialNumber) },
  {
    id: 'vmCount',
    header: '가상서버 수',
    accessorKey: 'vmCount',
    cell: ({ row }: { row: TableRow<VirtualizationAsset> }) => displayNumber(row.original.vmCount),
  },
  {
    id: 'datastoreCount',
    header: '데이터스토어 수',
    accessorKey: 'datastoreCount',
    cell: ({ row }: { row: TableRow<VirtualizationAsset> }) => displayNumber(row.original.datastoreCount),
  },
  {
    id: 'vCore',
    header: 'vCore',
    accessorKey: 'vCore',
    cell: ({ row }: { row: TableRow<VirtualizationAsset> }) => displayNumber(row.original.vCore),
  },
  {
    id: 'allocatedCore',
    header: '할당된 코어',
    accessorKey: 'allocatedCore',
    cell: ({ row }: { row: TableRow<VirtualizationAsset> }) => displayNumber(row.original.allocatedCore),
  },
]

/**
 * 펼침 영역 6컬럼 (specs/021 FR-015, Figma 13:165849). IP 주소·데이터스토어는 쉼표 결합(FR-017), null·[]는 '-'.
 * 가상서버명은 Figma 링크 색이지만 상세 이동은 범위 밖 — 정적 텍스트(D-7).
 * VIRTUAL-ASSET-API-UI-DIFF-011: 시스템 상태는 서버 원값을 라벨로, 색은 statusTone — 미지 값은 중립색(정상으로 위장하지 않음).
 */
export const VIRTUAL_SERVER_COLUMNS: ColDef<VirtualServer>[] = [
  {
    id: 'name',
    header: '가상서버명',
    accessorFn: (row: VirtualServer) => displayText(row.name),
    cell: ({ row }: { row: TableRow<VirtualServer> }) => (
      <span className="text-status-positive">{displayText(row.original.name)}</span>
    ),
  },
  { id: 'alias', header: '별칭', accessorFn: (row: VirtualServer) => displayText(row.alias) },
  {
    id: 'statusRaw',
    header: '시스템 상태',
    accessorFn: (row: VirtualServer) => row.statusRaw ?? '',
    meta: { enableTooltip: false },
    cell: ({ row }: { row: TableRow<VirtualServer> }) => {
      const raw = row.original.statusRaw
      return <Badge color={statusTone(raw)}>{displayText(raw)}</Badge>
    },
  },
  { id: 'ipAddresses', header: 'IP 주소', size: 360, accessorFn: (row: VirtualServer) => displayList(row.ipAddresses) },
  { id: 'cluster', header: '클러스터', accessorFn: (row: VirtualServer) => displayText(row.cluster) },
  { id: 'datastores', header: '데이터스토어', size: 360, accessorFn: (row: VirtualServer) => displayList(row.datastores) },
]
