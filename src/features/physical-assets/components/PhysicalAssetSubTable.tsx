import { Table, useTableSort } from '@innogrid/ui'
import { PHYSICAL_ASSET_COLUMNS } from '../model/physicalAssetColumns'
import type { PhysicalAsset } from '../types/physicalAsset'

/**
 * 펼침 영역의 하위 자산 표 (Figma 13:165603 — specs/020 US2, FR-006).
 * 본표와 같은 11개 데이터 컬럼을 공유하되 확장 컬럼·페이지네이션이 없다.
 * 중첩 Table은 nested host 속성으로 부모 행 클릭 버블을 차단한다(research R-2).
 */
export default function PhysicalAssetSubTable({ assets }: { assets: PhysicalAsset[] }) {
  const { sorting, setSorting } = useTableSort()

  return (
    <div className="px-4 py-3">
      <Table
        columns={PHYSICAL_ASSET_COLUMNS}
        data={assets}
        totalCount={assets.length}
        getRowId={(row) => row.id}
        sorting={sorting}
        setSorting={setSorting}
        // 하위 표는 페이지네이션을 표시하지 않는다(FR-006) — 페이저 미렌더
        usePagination={false}
        emptyMessage="하위 자산이 없습니다."
      />
    </div>
  )
}
