import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection, type RowSelection } from '@innogrid/ui'
import PricePolicyBottomPanel from '../../features/price-policy/components/PricePolicyBottomPanel'
import PricePolicyDeleteDialog from '../../features/price-policy/components/PricePolicyDeleteDialog'
import PricePolicyFormModal from '../../features/price-policy/components/PricePolicyFormModal'
import PricePolicyTable from '../../features/price-policy/components/PricePolicyTable'
import PricePolicyToolbar from '../../features/price-policy/components/PricePolicyToolbar'
import { matchesPricePolicySearch } from '../../features/price-policy/model/pricePolicySearch'
import { fixturePricePolicyRepository } from '../../features/price-policy/repository/fixturePricePolicyRepository'
import type { PricePolicyRepository } from '../../features/price-policy/repository/pricePolicyRepository'
import type { PricePolicy, PricePolicyDraft } from '../../features/price-policy/types/pricePolicy'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-023, contracts C-1). */
const pricePolicyRepository: PricePolicyRepository = fixturePricePolicyRepository

type FormModalState = { mode: 'create' } | { mode: 'edit'; target: PricePolicy }

/**
 * 미터링/빌링 > 가격 정책 목록 (Figma 10:104015, specs/014-price-policy).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 MainContent 슬롯에 렌더한다.
 * - 생성·수정·삭제는 fixture repository의 세션 내 상태를 변경한다(FR-023 —
 *   useSyncExternalStore 구독으로 목록·하단 패널에 즉시 반영, 새로고침 유지는 보장하지 않음).
 */
export default function PricePolicyPage() {
  const navigate = useNavigate()
  const policies = useSyncExternalStore(
    pricePolicyRepository.subscribe,
    pricePolicyRepository.listPolicies,
  )
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  // 새로고침 시 툴바·표를 재마운트해 검색 입력·정렬·페이지를 초기화한다(FR-020, 011 선례).
  const [refreshKey, setRefreshKey] = useState(0)
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PricePolicy | null>(null)

  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 데이터 변경으로 보고
  // pageIndex를 자동 리셋한다(013 구현 검증에서 발견).
  const filtered = useMemo(
    () => policies.filter((policy) => matchesPricePolicySearch(policy, searchKeyword)),
    [policies, searchKeyword],
  )
  const searchApplied = searchKeyword.trim() !== ''

  // 단일 선택 — 검색 결과에서 제외되거나 삭제된 선택은 무효(FR-009): filtered 기준으로만 파생.
  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedPolicy = filtered.find((policy) => policy.id === selectedId) ?? null

  // 선택 Row가 검색·삭제로 사라지면 선택 상태 자체도 정리한다(FR-009, 013 선례).
  useEffect(() => {
    if (selectedId !== null && selectedPolicy === null) {
      setRowSelection({})
    }
  }, [selectedId, selectedPolicy, setRowSelection])

  // 같은 Row 재클릭은 선택 유지(FR-006). 설치본 Table은 다른 Row 클릭 시
  // 객체 {}로 먼저 해제한 뒤 함수 updater로 새 선택을 넣는다(015 dist 검증) —
  // 객체 전달은 그대로 적용하고, 함수 updater가 만든 빈 선택(재클릭 토글 해제)만 무시한다.
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      const hasSelection = Object.values(next).some(Boolean)
      return hasSelection ? next : prev
    })
  }

  /** 검색 확정·초기화 공통 처리 — 첫 페이지 이동(FR-005). */
  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setPageResetKey((key) => key + 1)
  }

  /** 새로고침 — 검색·정렬·페이지·선택 초기화(FR-020). */
  const handleRefresh = () => {
    setSearchKeyword('')
    setRowSelection({})
    setRefreshKey((key) => key + 1)
  }

  /** 생성 확정 — fixture에 추가하고 새 정책을 선택해 하단 패널을 연다(FR-013). */
  const handleSubmitForm = (draft: PricePolicyDraft) => {
    if (formModal === null) return
    if (formModal.mode === 'create') {
      const created = pricePolicyRepository.createPolicy(draft)
      setRowSelection({ [created.id]: true })
    } else {
      pricePolicyRepository.updatePolicy(formModal.target.id, draft)
    }
    setFormModal(null)
  }

  /** 삭제 확정 — fixture에서 제거하면 선택·하단 패널은 파생 정리 effect가 해제한다(FR-019). */
  const handleConfirmDelete = (policy: PricePolicy) => {
    pricePolicyRepository.removePolicy(policy.id)
    setDeleteTarget(null)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <PricePolicyToolbar
        key={`toolbar-${refreshKey}`}
        hasSelection={selectedPolicy !== null}
        onClickCreate={() => setFormModal({ mode: 'create' })}
        onClickEdit={() => {
          if (selectedPolicy !== null) setFormModal({ mode: 'edit', target: selectedPolicy })
        }}
        onClickDelete={() => setDeleteTarget(selectedPolicy)}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) — 행 42px×10+헤더+페이징 */}
      <div className="grid h-[520px] shrink-0">
        <PricePolicyTable
          key={`table-${refreshKey}`}
          policies={filtered}
          searchApplied={searchApplied}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
        />
      </div>
      {selectedPolicy !== null && (
        <PricePolicyBottomPanel
          policy={selectedPolicy}
          onClickDetail={(policy) => navigate(`/billing/price-policy/${policy.id}`)}
        />
      )}
      {formModal !== null && (
        <PricePolicyFormModal
          mode={formModal.mode}
          target={formModal.mode === 'edit' ? formModal.target : undefined}
          onClose={() => setFormModal(null)}
          onSubmit={handleSubmitForm}
        />
      )}
      <PricePolicyDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
