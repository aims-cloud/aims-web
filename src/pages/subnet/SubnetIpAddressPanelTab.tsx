import { useState } from 'react'
import { useTableSelection } from '@innogrid/ui'
import { ipErrorMessage } from '../../features/ip-address/api/ipAddressQueries'
import SubnetIpAddressTable from '../../features/ip-address/components/SubnetIpAddressTable'
import SubnetIpAddressToolbar from '../../features/ip-address/components/SubnetIpAddressToolbar'
import { useSubnetIpsQuery } from '../../features/ip-address/hooks/useIpAddressQueries'
import { matchesIpAddressSearch } from '../../features/ip-address/model/ipSearch'
import type { IpSearchColumn } from '../../features/ip-address/types/ipAddress'

interface SubnetIpAddressPanelTabProps {
  subnetId: string
  /** 탭이 열려 있을 때만 조회한다(SUBNET-API-UI-DIFF-014: 조회가 OpenStack 동기화를 유발) */
  active: boolean
  /** 가상 스크롤 Table이 요구하는 확정 높이(px) — 상세 400, 하단 패널 260 */
  height: number
}

/**
 * 서브넷의 IP 주소 탭 내용 — 서브넷 상세(FR-025)와 목록 하단 패널(Clarify Q2=A)이 공유한다.
 * pages 계층에 두어 features/subnet ↔ features/ip-address 간 import를 만들지 않는다(SUBNET-API-UI-DIFF-018).
 *
 * SUBNET-API-UI-DIFF-014: `GET /network/ip-addresses/by-subnet/{id}`(listBySubnet) 1회 조회, 자동 재조회 없음, 새로고침만 refetch.
 *   표는 전체 주소가 아닌 등록(할당·예약)된 주소 목록이다. 검색은 클라이언트(matchesIpAddressSearch).
 * SUBNET-API-UI-DIFF-016: 툴바 생성·편집·삭제·내보내기는 007 Phase 2 범위 — 비활성. 다중 선택은 표시용이며
 *   서브넷이 바뀌면 이월되지 않도록 부모가 `key={subnetId}`로 재마운트한다(선택·검색은 내부 지역 상태).
 */
export default function SubnetIpAddressPanelTab({ subnetId, active, height }: SubnetIpAddressPanelTabProps) {
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchColumn, setSearchColumn] = useState<IpSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [toolbarKey, setToolbarKey] = useState(0)
  const query = useSubnetIpsQuery(subnetId, active)

  const ipAddresses = (query.isError ? [] : (query.data ?? [])).filter((ipAddress) =>
    matchesIpAddressSearch(ipAddress, searchKeyword, searchColumn),
  )
  const selectedCount = Object.values(rowSelection).filter(Boolean).length

  return (
    <div className="flex flex-col gap-4 pt-2">
      <SubnetIpAddressToolbar
        key={toolbarKey}
        selectedCount={selectedCount}
        onChangeSearchColumn={setSearchColumn}
        onSearch={setSearchKeyword}
        isRefreshing={query.isFetching}
        onClickRefresh={() => {
          setSearchKeyword('')
          setSearchColumn(null)
          setRowSelection({})
          setToolbarKey((key) => key + 1)
          void query.refetch()
        }}
      />
      <div className="grid" style={{ height }}>
        <SubnetIpAddressTable
          ipAddresses={ipAddresses}
          searchApplied={searchKeyword !== ''}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          isLoading={active && query.isPending}
          isError={query.isError}
          errorMessage={query.isError ? ipErrorMessage(query.error) : undefined}
        />
      </div>
    </div>
  )
}
