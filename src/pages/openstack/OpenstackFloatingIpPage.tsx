import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection, type RowSelection } from '@innogrid/ui'
import OpenstackFloatingIpDetailPanel from '../../features/openstack-floating-ip/components/OpenstackFloatingIpDetailPanel'
import OpenstackFloatingIpTable from '../../features/openstack-floating-ip/components/OpenstackFloatingIpTable'
import OpenstackFloatingIpToolbar from '../../features/openstack-floating-ip/components/OpenstackFloatingIpToolbar'
import { OPENSTACK_FLOATING_IP_PATH } from '../../features/openstack-floating-ip/components/OpenstackFloatingIpUnavailable'
import { renderFloatingIpStatus } from '../../features/openstack-floating-ip/components/renderFloatingIpStatus'
import { selectFloatingIpScreenModel } from '../../features/openstack-floating-ip/model/floatingIpScreenModel'
import {
  keepCurrentIfEmpty,
  reconcileSelection,
  selectedIdOf,
} from '../../features/openstack-floating-ip/model/floatingIpSelection'
import { SELECT_HINT_MESSAGE } from '../../features/openstack-floating-ip/model/openstackFloatingIpPresentation'
import {
  matchesFloatingIpSearch,
  normalizeKeyword,
} from '../../features/openstack-floating-ip/model/openstackFloatingIpSearch'
import { fixtureOpenstackFloatingIpRepository } from '../../features/openstack-floating-ip/repository/fixtureOpenstackFloatingIpRepository'
import type { OpenstackFloatingIpRepository } from '../../features/openstack-floating-ip/repository/openstackFloatingIpRepository'

/** 데이터 공급 주입 지점 — API 연동 시 이 한 줄과 아래 repository 호출부만 교체한다(repository-contract C-5). */
const repository: OpenstackFloatingIpRepository = fixtureOpenstackFloatingIpRepository

/**
 * Openstack 네트워크 > 유동 IP 목록 + 하단 상세 영역 (Figma 611:24532 / 611:25251 / 611:25903,
 * specs/032 US1~US3·US5). 031 페이지와 같은 골격 — 툴바 · 고정 높이 Table · 하단 패널.
 * 선택 상태의 단일 소유자는 이 페이지다(plan D-2). 선택 정리는 순수 함수(floatingIpSelection.ts)로 분리해
 * 검색 필터 결과에서 빠진 행만 해제하고 정렬·페이지 이동에서는 유지한다(R-16). 새로고침은 전부 초기화(R-05).
 * 이력 탭의 검색·정렬·페이지 상태는 탭 컴포넌트 로컬이라 목록 상태와 분리된다(D-3).
 */
export default function OpenstackFloatingIpPage() {
  const navigate = useNavigate()
  const floatingIps = repository.listFloatingIps()

  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  // 참조 고정 — 매 렌더 새 배열이면 tanstack Table이 pageIndex를 리셋한다(013 선례).
  const filtered = useMemo(
    () => floatingIps.filter((floatingIp) => matchesFloatingIpSearch(floatingIp, searchKeyword)),
    [floatingIps, searchKeyword],
  )
  const visibleIds = useMemo(() => new Set(filtered.map((floatingIp) => floatingIp.id)), [filtered])
  const searchApplied = normalizeKeyword(searchKeyword) !== ''

  // 선택 행이 검색·새로고침으로 필터 결과에서 사라지면 선택도 정리한다(FR-023). 페이지 이동은 해당 없음.
  useEffect(() => {
    setRowSelection((prev: RowSelection) => reconcileSelection(prev, visibleIds))
  }, [visibleIds, setRowSelection])

  // 같은 행 재클릭은 선택 유지 — 함수 updater가 만든 빈 선택만 무시한다(FR-020).
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) =>
      typeof updater === 'function' ? keepCurrentIfEmpty(prev, updater(prev)) : updater,
    )
  }

  const selectedId = selectedIdOf(rowSelection)
  // 목록 행·하단 패널·상세 페이지가 같은 화면 모델을 쓴다(R-15) — 셀렉터 한 곳에서 이력을 ID로 묶는다.
  const model = useMemo(
    () =>
      selectedId === null || !visibleIds.has(selectedId)
        ? null
        : selectFloatingIpScreenModel(repository, selectedId, renderFloatingIpStatus),
    [selectedId, visibleIds],
  )

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setRowSelection({})
    setPageResetKey((key) => key + 1)
  }

  /** FR-015: fixture 재조회 + 검색어·정렬·페이지·선택 전부 초기화. 가짜 지연 없음. */
  const handleRefresh = () => {
    setSearchKeyword('')
    setRowSelection({})
    setPageResetKey((key) => key + 1)
    setRefreshKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <OpenstackFloatingIpToolbar key={`toolbar-${refreshKey}`} onSearch={handleSearch} onRefresh={handleRefresh} />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다 — 헤더 42 + 행 42×10 + 페이징 */}
      <div className="grid h-[520px] shrink-0">
        <OpenstackFloatingIpTable
          key={`table-${refreshKey}`}
          floatingIps={filtered}
          searchApplied={searchApplied}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
        />
      </div>
      {model === null ? (
        <div className="flex min-h-[120px] items-center justify-center text-[13px] text-gray-300">
          {SELECT_HINT_MESSAGE}
        </div>
      ) : (
        // key 없음 — 선택이 바뀌어도 패널(Tabs)을 재마운트하지 않아 활성 탭이 유지된다(R-01)
        <OpenstackFloatingIpDetailPanel
          model={model}
          onClickDetail={(floatingIpId) => navigate(`${OPENSTACK_FLOATING_IP_PATH}/${floatingIpId}`)}
        />
      )}
    </div>
  )
}
