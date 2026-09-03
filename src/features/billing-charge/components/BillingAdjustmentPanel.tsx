import { useEffect, useMemo, useState } from 'react'
import { useTableSelection, type RowSelection } from '@innogrid/ui'
import { matchesAdjustmentSearch } from '../model/billingAdjustmentValidation'
import { fixtureBillingChargeRepository } from '../repository/fixtureBillingChargeRepository'
import type { BillingChargeRepository } from '../repository/billingChargeRepository'
import type { BillingAdjustment, BillingAdjustmentDraft, BillingCharge } from '../types/billingCharge'
import BillingAdjustmentDeleteDialog from './BillingAdjustmentDeleteDialog'
import BillingAdjustmentFormModal from './BillingAdjustmentFormModal'
import BillingAdjustmentTable from './BillingAdjustmentTable'
import BillingAdjustmentToolbar from './BillingAdjustmentToolbar'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-037, contracts C-1). */
const billingChargeRepository: BillingChargeRepository = fixtureBillingChargeRepository

type FormModalState = { mode: 'create' } | { mode: 'edit'; target: BillingAdjustment }

interface BillingAdjustmentPanelProps {
  /** 대상 청구 — 구독은 부모(페이지)가 하고 최신 charge를 내려준다. */
  charge: BillingCharge
}

/**
 * 금액 보정 관리 패널 (Figma 10:108733 하단 탭·26:79216 상세 — 두 화면 공용, C-4).
 * 보정 선택·검색·Modal·삭제 다이얼로그를 패널 내부에 둔다(AlarmHistoryPanel 선례).
 * 확정된 청구는 생성·편집·삭제가 모두 비활성된다(FR-025 잠금).
 * 부모가 key={charge.id}로 재마운트해 Row 변경 시 상태가 초기화된다(FR-010).
 */
export default function BillingAdjustmentPanel({ charge }: BillingAdjustmentPanelProps) {
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BillingAdjustment | null>(null)

  const mutationDisabled = charge.status === 'confirmed'

  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 pageIndex를 자동 리셋한다(013 교훈).
  const filtered = useMemo(
    () => charge.adjustments.filter((adjustment) => matchesAdjustmentSearch(adjustment, searchKeyword)),
    [charge.adjustments, searchKeyword],
  )
  const searchApplied = searchKeyword.trim() !== ''

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedAdjustment = filtered.find((adjustment) => adjustment.id === selectedId) ?? null

  // 선택 보정이 검색·삭제로 사라지면 선택 상태를 정리한다(013/014 선례).
  useEffect(() => {
    if (selectedId !== null && selectedAdjustment === null) {
      setRowSelection({})
    }
  }, [selectedId, selectedAdjustment, setRowSelection])

  // 같은 Row 재클릭은 선택 유지. 설치본 Table은 다른 Row 클릭 시 객체 {}로 먼저
  // 해제한 뒤 함수 updater로 새 선택을 넣는다(dist 검증) — 객체 전달은 그대로 적용하고,
  // 함수 updater가 만든 빈 선택(재클릭 토글 해제)만 무시한다.
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      const hasSelection = Object.values(next).some(Boolean)
      return hasSelection ? next : prev
    })
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setPageResetKey((key) => key + 1)
  }

  /** 패널 새로고침 — 검색·정렬·페이지·보정 선택만 초기화(상단 목록 불변). */
  const handleRefresh = () => {
    setSearchKeyword('')
    setRowSelection({})
    setRefreshKey((key) => key + 1)
  }

  const handleSubmitForm = (draft: BillingAdjustmentDraft) => {
    if (formModal === null) return
    if (formModal.mode === 'create') {
      billingChargeRepository.createAdjustment(charge.id, draft)
    } else {
      billingChargeRepository.updateAdjustment(charge.id, formModal.target.id, draft)
    }
    setFormModal(null)
  }

  const handleConfirmDelete = (adjustment: BillingAdjustment) => {
    billingChargeRepository.removeAdjustment(charge.id, adjustment.id)
    setDeleteTarget(null)
    // 삭제 후 보정 선택 상태를 초기화한다(FR-033)
    setRowSelection({})
  }

  return (
    <div className="flex flex-col gap-4">
      <BillingAdjustmentToolbar
        key={`toolbar-${refreshKey}`}
        hasSelection={selectedAdjustment !== null}
        mutationDisabled={mutationDisabled}
        onClickCreate={() => setFormModal({ mode: 'create' })}
        onClickEdit={() => {
          if (selectedAdjustment !== null) setFormModal({ mode: 'edit', target: selectedAdjustment })
        }}
        onClickDelete={() => setDeleteTarget(selectedAdjustment)}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid h-[520px]">
        <BillingAdjustmentTable
          key={`table-${refreshKey}`}
          adjustments={filtered}
          searchApplied={searchApplied}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
        />
      </div>
      {formModal !== null && (
        <BillingAdjustmentFormModal
          {...(formModal.mode === 'edit'
            ? { mode: 'edit' as const, target: formModal.target }
            : { mode: 'create' as const })}
          onClose={() => setFormModal(null)}
          onSubmit={handleSubmitForm}
        />
      )}
      <BillingAdjustmentDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
