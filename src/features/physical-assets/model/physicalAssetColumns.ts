import type { ColDef } from '@innogrid/ui'
import type { PhysicalAsset } from '../types/physicalAsset'

/**
 * 데이터 11컬럼 (specs/020 FR-004, Figma 13:165603) — 본표(PhysicalAssetTable)와
 * 하위 표(PhysicalAssetSubTable)가 공유한다(FR-006). 긴 값은 Table 기본
 * tooltip/ellipsis 정책을 그대로 쓴다.
 */
export const PHYSICAL_ASSET_COLUMNS: ColDef<PhysicalAsset>[] = [
  { id: 'name', header: '자산명', accessorKey: 'name' },
  {
    id: 'serialNumber',
    header: '시리얼 넘버',
    accessorFn: (row: PhysicalAsset) => row.equipment.serialNumber,
  },
  {
    id: 'classificationMajor',
    header: '대분류',
    accessorFn: (row: PhysicalAsset) => row.classification.major,
  },
  {
    id: 'classificationMiddle',
    header: '중분류',
    accessorFn: (row: PhysicalAsset) => row.classification.middle,
  },
  {
    id: 'classificationMinor',
    header: '소분류',
    accessorFn: (row: PhysicalAsset) => row.classification.minor,
  },
  {
    id: 'classificationDetail',
    header: '세분류',
    accessorFn: (row: PhysicalAsset) => row.classification.detail,
  },
  {
    id: 'dataCenter',
    header: '장비위치',
    accessorFn: (row: PhysicalAsset) => row.location.dataCenter,
  },
  {
    id: 'rackLocation',
    header: '랙 위치',
    accessorFn: (row: PhysicalAsset) => row.location.rackLocation,
  },
  {
    id: 'mountPoint',
    header: '마운트 포인트',
    accessorFn: (row: PhysicalAsset) => row.location.mountPoint,
  },
  {
    id: 'unitSize',
    header: '단위 크기',
    accessorFn: (row: PhysicalAsset) => `${row.location.unitSize}U`,
  },
  { id: 'systemType', header: '시스템 유형', accessorKey: 'systemType' },
]
