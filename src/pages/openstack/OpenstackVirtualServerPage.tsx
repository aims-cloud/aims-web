import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection, type RowSelection } from '@innogrid/ui'
import OpenstackServerDetailPanel from '../../features/openstack-virtual-server/components/OpenstackServerDetailPanel'
import OpenstackServerTable from '../../features/openstack-virtual-server/components/OpenstackServerTable'
import OpenstackServerToolbar from '../../features/openstack-virtual-server/components/OpenstackServerToolbar'
import { OPENSTACK_VIRTUAL_SERVER_PATH } from '../../features/openstack-virtual-server/components/OpenstackServerUnavailable'
import { selectDetailPanelData } from '../../features/openstack-virtual-server/model/detailPanelData'
import { SELECT_HINT_MESSAGE } from '../../features/openstack-virtual-server/model/openstackServerPresentation'
import { matchesServerSearch, normalizeKeyword } from '../../features/openstack-virtual-server/model/openstackServerSearch'
import { fixtureOpenstackServerRepository } from '../../features/openstack-virtual-server/repository/fixtureOpenstackServerRepository'
import type { OpenstackServerRepository } from '../../features/openstack-virtual-server/repository/openstackServerRepository'

/** 데이터 공급 주입 지점 — API 연동 시 이 한 줄과 아래 repository 호출부만 교체한다(repository-contract C-7). */
const repository: OpenstackServerRepository = fixtureOpenstackServerRepository

/**
 * Openstack 컴퓨트 > 가상서버 목록 + 하단 상세 영역 (Figma 606:179133 / 608:181339, specs/028 US1·US2).
 * 022 가상서버 그룹 페이지와 같은 골격 — 툴바 · 고정 높이 Table · 하단 패널.
 * 선택 상태의 단일 소유자는 이 페이지다(plan D-2). 검색·정렬·페이징과 선택이 모순되지 않도록
 * 필터 결과에 선택 행이 없으면 선택을 해제한다(FR-023). 새로고침은 전부 초기화(clarify Q3).
 */
export default function OpenstackVirtualServerPage() {
  const navigate = useNavigate()
  const servers = repository.listServers()

  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  // 참조 고정 — 매 렌더 새 배열이면 tanstack Table이 pageIndex를 리셋한다(013 선례).
  const filtered = useMemo(
    () => servers.filter((server) => matchesServerSearch(server, searchKeyword)),
    [servers, searchKeyword],
  )
  const searchApplied = normalizeKeyword(searchKeyword) !== ''

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedServer = selectedId === null ? undefined : filtered.find((server) => server.id === selectedId)

  // 선택 Row가 검색·새로고침으로 결과에서 사라지면 선택도 정리한다(FR-023).
  useEffect(() => {
    if (selectedId !== null && selectedServer === undefined) setRowSelection({})
  }, [selectedId, selectedServer, setRowSelection])

  // 같은 Row 재클릭은 선택 유지 — 함수 updater가 만든 빈 선택만 무시한다(clarify Q1, 022 선례).
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      return Object.values(next).some(Boolean) ? next : prev
    })
  }

  // 목록 행과 모든 탭이 같은 ID를 참조한다(US2-7) — 셀렉터 한 곳에서 묶는다.
  const panelData = useMemo(
    () => (selectedServer === undefined ? null : selectDetailPanelData(repository, selectedServer.id)),
    [selectedServer],
  )

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setRowSelection({})
    setPageResetKey((key) => key + 1)
  }

  /** FR-017: fixture 재조회 + 검색어·정렬·페이지·선택 전부 초기화. 가짜 지연 없음. */
  const handleRefresh = () => {
    setSearchKeyword('')
    setRowSelection({})
    setPageResetKey((key) => key + 1)
    setRefreshKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <OpenstackServerToolbar key={`toolbar-${refreshKey}`} onSearch={handleSearch} onRefresh={handleRefresh} />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다 — 헤더 42 + 행 42×10 + 페이징(research R-03) */}
      <div className="grid h-[520px] shrink-0">
        <OpenstackServerTable
          key={`table-${refreshKey}`}
          servers={filtered}
          searchApplied={searchApplied}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
        />
      </div>
      {panelData === null ? (
        <div className="flex min-h-[120px] items-center justify-center text-[13px] text-gray-300">
          {SELECT_HINT_MESSAGE}
        </div>
      ) : (
        // key 없음 — 선택이 바뀌어도 패널(Tabs)을 재마운트하지 않아 활성 탭이 유지된다(research R-02)
        <OpenstackServerDetailPanel
          data={panelData}
          onClickDetail={(serverId) => navigate(`${OPENSTACK_VIRTUAL_SERVER_PATH}/${serverId}`)}
        />
      )}
    </div>
  )
}
