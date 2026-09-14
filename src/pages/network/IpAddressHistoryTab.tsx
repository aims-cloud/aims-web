import { useState } from 'react'
import { ipErrorMessage } from '../../features/ip-address/api/ipAddressQueries'
import ActivityLogTable from '../../features/ip-address/components/ActivityLogTable'
import ActivityLogToolbar from '../../features/ip-address/components/ActivityLogToolbar'
import { useIpHistoriesQuery } from '../../features/ip-address/hooks/useIpAddressQueries'
import { matchesActivityLogSearch } from '../../features/ip-address/model/ipSearch'
import type { ActivityLogSearchColumn } from '../../features/ip-address/types/ipAddress'

interface IpAddressHistoryTabProps {
  /** 이 IP가 속한 서브넷 id — 계약이 서브넷 단위라 IP id가 아니다 */
  subnetId: string
  /** 탭이 열려 있을 때만 조회한다 */
  active: boolean
  /** 가상 스크롤 Table이 요구하는 확정 높이(px) — 상세 400, 하단 패널 260 */
  height: number
}

/**
 * IP 주소 행위 이력 탭 내용 — 상세 화면(FR-021)과 목록 하단 패널(FR-030)이 공유한다. pages 계층(006 SubnetIpAddressPanelTab 동형).
 *
 * IP-ADDRESS-API-UI-DIFF-016: `GET /network/ip-addresses/histories?subnetId=`는 **서브넷 단위**이고 HistoryRow에 IP 식별 필드가 없다 →
 *   소속 서브넷의 IP 주소 행위 이력을 안내문과 함께 표시한다(Clarify 2026-09-10 Q4=A). IP 문자열로 좁히는 추측 필터·기본 검색어를 만들지 않는다.
 *   IP별 계약(파라미터 또는 식별 필드)이 제공되면 필터만 교체(api-ui-differences §E). 검색(사용자/내용)·정렬·페이지는 클라이언트.
 *   자동 재조회 없음, 새로고침만 refetch.
 */
export default function IpAddressHistoryTab({ subnetId, active, height }: IpAddressHistoryTabProps) {
  const [searchColumn, setSearchColumn] = useState<ActivityLogSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [toolbarKey, setToolbarKey] = useState(0)
  const query = useIpHistoriesQuery(subnetId, active)

  const logs = (query.isError ? [] : (query.data ?? [])).filter((log) =>
    matchesActivityLogSearch(log, searchKeyword, searchColumn),
  )

  return (
    <div className="flex flex-col gap-4 pt-2">
      <p className="text-[13px] text-gray-600">
        이 IP가 속한 서브넷의 IP 주소 행위 이력입니다. (IP 단위 이력 조회는 API 미제공)
      </p>
      <ActivityLogToolbar
        key={toolbarKey}
        onChangeSearchColumn={setSearchColumn}
        onSearch={setSearchKeyword}
        isRefreshing={query.isFetching}
        onClickRefresh={() => {
          setSearchKeyword('')
          setSearchColumn(null)
          setToolbarKey((key) => key + 1)
          void query.refetch()
        }}
      />
      <div className="grid" style={{ height }}>
        <ActivityLogTable
          logs={logs}
          searchApplied={searchKeyword !== ''}
          isLoading={active && query.isPending}
          isError={query.isError}
          errorMessage={query.isError ? ipErrorMessage(query.error, '행위 이력을 불러오지 못했습니다.') : undefined}
        />
      </div>
    </div>
  )
}
