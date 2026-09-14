import { Button, Table, useTableSort } from '@innogrid/ui'
import { virtualAssetErrorMessage } from '../api/virtualAssetQueries'
import { useHostVmsQuery } from '../hooks/useVirtualAssetQueries'
import { VIRTUAL_SERVER_COLUMNS } from '../model/virtualAssetColumns'

interface VirtualServerSubTableProps {
  /** 서버 `hostId`(하이퍼바이저 hostname) — hostName·행 index를 넘기지 않는다(DIFF-002). */
  hostId: string
}

/**
 * 펼침 영역의 가상서버 표 (Figma 13:165849 — specs/021 US3, FR-015·FR-026·FR-027).
 * 회색 패널(gray-10, 16px) 안에 6컬럼 중첩 Table. 확장·선택·페이지네이션 없음(usePagination false 필수 — 008 교훈).
 *
 * VIRTUAL-ASSET-API-UI-DIFF-008: VM 조회 훅을 여기서 호출한다 — 이 컴포넌트는 확장된 행에서만 마운트되므로 펼친 호스트만 조회되고,
 *   부모가 `key={hostId}`를 주어 호스트 전환 시 재마운트되어 이전 호스트 VM이 남지 않는다.
 * VIRTUAL-ASSET-API-UI-DIFF-015: 로딩 / 오류(+다시 시도) / 0건을 패널 안에서만 구분한다 — 상위 표에 영향 없음, 토스트 없음.
 * VIRTUAL-ASSET-API-UI-DIFF-017: 존재하지 않는 호스트도 200 + 빈 배열이라 "가상서버가 없습니다." 한 문구만 쓴다.
 */
export default function VirtualServerSubTable({ hostId }: VirtualServerSubTableProps) {
  const { sorting, setSorting } = useTableSort()
  const vmsQuery = useHostVmsQuery(hostId)

  if (vmsQuery.isError) {
    return (
      <div className="flex items-center gap-3 bg-gray-10 p-4">
        <p role="alert" className="text-[13px] text-red-500">
          {virtualAssetErrorMessage(vmsQuery.error, '가상서버 목록을 불러오지 못했습니다.')}
        </p>
        <Button color="secondary" size="small" onClick={() => void vmsQuery.refetch()} disabled={vmsQuery.isFetching}>
          다시 시도
        </Button>
      </div>
    )
  }

  // 로딩·0건은 문구로 표시한다 — 높이 미확정 중첩 Table의 내장 empty/skeleton은 패널 안에서 잘려 보인다(구현 검증에서 확인)
  if (vmsQuery.isPending) {
    return (
      <div className="bg-gray-10 p-4">
        <p className="text-[13px] text-gray-300">가상서버 목록을 불러오는 중입니다.</p>
      </div>
    )
  }

  const servers = vmsQuery.data ?? []

  if (servers.length === 0) {
    return (
      <div className="bg-gray-10 p-4">
        <p className="text-[13px] text-gray-600">가상서버가 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="bg-gray-10 p-4">
      <Table
        columns={VIRTUAL_SERVER_COLUMNS}
        data={servers}
        totalCount={servers.length}
        getRowId={(row) => row.rowKey}
        sorting={sorting}
        setSorting={setSorting}
        usePagination={false}
      />
    </div>
  )
}
