import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection, type RowSelection } from '@innogrid/ui'
import BillingChargeBottomPanel from '../../features/billing-charge/components/BillingChargeBottomPanel'
import BillingChargeTable from '../../features/billing-charge/components/BillingChargeTable'
import BillingChargeToolbar from '../../features/billing-charge/components/BillingChargeToolbar'
import BillingConfirmDialog from '../../features/billing-charge/components/BillingConfirmDialog'
import { matchesBillingChargeFilter } from '../../features/billing-charge/model/billingChargeFilters'
import { fixtureBillingChargeRepository } from '../../features/billing-charge/repository/fixtureBillingChargeRepository'
import type { BillingChargeRepository } from '../../features/billing-charge/repository/billingChargeRepository'
import type { BillingCharge } from '../../features/billing-charge/types/billingCharge'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-037, contracts C-1). */
const billingChargeRepository: BillingChargeRepository = fixtureBillingChargeRepository

/**
 * 미터링/빌링 > 청구 금액 목록 (Figma 10:108733, specs/015-billing-charge).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 보정 CRUD·확정은 fixture repository 세션 상태를 변경한다 — 구독으로 즉시 반영(SC-004).
 *   이용 금액·부가세·실 청구 금액은 권위값이라 재계산하지 않는다(R-6).
 */
export default function BillingChargePage() {
  const navigate = useNavigate()
  const charges = useSyncExternalStore(
    billingChargeRepository.subscribe,
    billingChargeRepository.listCharges,
  )
  const { rowSelection, setRowSelection } = useTableSelection()
  const [month, setMonth] = useState<Date | null>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  // 새로고침 시 툴바·표를 재마운트해 월·검색 입력·정렬·페이지를 초기화한다(011 선례).
  const [refreshKey, setRefreshKey] = useState(0)
  const [confirmTarget, setConfirmTarget] = useState<BillingCharge | null>(null)

  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 pageIndex를 자동 리셋한다(013 교훈).
  const filtered = useMemo(
    () => charges.filter((charge) => matchesBillingChargeFilter(charge, month, searchKeyword)),
    [charges, month, searchKeyword],
  )
  const filterApplied = month !== null || searchKeyword.trim() !== ''

  // 단일 선택 — 필터 결과에서 제외된 선택은 무효(FR-008): filtered 기준으로만 파생.
  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedCharge = filtered.find((charge) => charge.id === selectedId) ?? null

  useEffect(() => {
    if (selectedId !== null && selectedCharge === null) {
      setRowSelection({})
    }
  }, [selectedId, selectedCharge, setRowSelection])

  // 같은 Row 재클릭은 선택 유지(FR-009). 설치본 Table은 다른 Row 클릭 시
  // 객체 {}로 먼저 해제한 뒤 함수 updater로 새 선택을 넣는다(dist 검증) —
  // 객체 전달은 그대로 적용하고, 함수 updater가 만든 빈 선택(재클릭 토글 해제)만 무시한다.
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      const hasSelection = Object.values(next).some(Boolean)
      return hasSelection ? next : prev
    })
  }

  /** 월·검색 조건 변경 공통 처리 — 첫 페이지 이동(FR-007). */
  const handleChangeMonth = (next: Date | null) => {
    setMonth(next)
    setPageResetKey((key) => key + 1)
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setPageResetKey((key) => key + 1)
  }

  const handleRefresh = () => {
    setMonth(null)
    setSearchKeyword('')
    setRowSelection({})
    setRefreshKey((key) => key + 1)
  }

  /** 확정 확인 — 상태만 confirmed로 변경한다(FR-025, 권위값 불변). */
  const handleConfirmCharge = (charge: BillingCharge) => {
    billingChargeRepository.confirmCharge(charge.id)
    setConfirmTarget(null)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <BillingChargeToolbar
        key={`toolbar-${refreshKey}`}
        confirmDisabled={selectedCharge === null || selectedCharge.status === 'confirmed'}
        onClickConfirm={() => setConfirmTarget(selectedCharge)}
        onChangeMonth={handleChangeMonth}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid h-[520px] shrink-0">
        <BillingChargeTable
          key={`table-${refreshKey}`}
          charges={filtered}
          filterApplied={filterApplied}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
          onClickInvoice={(charge) => navigate(`/billing/charge/${charge.id}/invoice`)}
        />
      </div>
      {selectedCharge !== null && (
        // key={id}: Row 변경 시 상세 탭 복귀·보정 상태 초기화(FR-010, Clarifications)
        <BillingChargeBottomPanel
          key={selectedCharge.id}
          charge={selectedCharge}
          onClickDetail={(charge) => navigate(`/billing/charge/${charge.id}`)}
        />
      )}
      <BillingConfirmDialog
        target={confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmCharge}
      />
    </div>
  )
}
