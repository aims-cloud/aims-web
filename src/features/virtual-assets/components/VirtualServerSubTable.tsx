import { Table, useTableSort } from '@innogrid/ui'
import { VIRTUAL_SERVER_COLUMNS } from '../model/virtualAssetColumns'
import type { VirtualServer } from '../types/virtualAsset'

/**
 * 펼침 영역의 가상서버 표 (Figma 13:165849 — specs/021 US3, FR-015).
 * 회색 패널(gray-10, 16px) 안에 6컬럼 중첩 Table. 확장·선택·페이지네이션 없음 —
 * pagination 미전달 시 크래시하므로 usePagination={false} 필수(008 교훈).
 * 중첩 Table은 nested host 속성으로 부모 행 클릭 버블을 차단한다.
 */
export default function VirtualServerSubTable({ servers }: { servers: VirtualServer[] }) {
  const { sorting, setSorting } = useTableSort()

  return (
    <div className="bg-gray-10 p-4">
      <Table
        columns={VIRTUAL_SERVER_COLUMNS}
        data={servers}
        totalCount={servers.length}
        getRowId={(row) => row.id}
        sorting={sorting}
        setSorting={setSorting}
        usePagination={false}
        emptyMessage="가상서버가 없습니다."
      />
    </div>
  )
}
