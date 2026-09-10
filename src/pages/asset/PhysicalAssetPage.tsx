import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { AlertDialog, useTableSelection, type RowSelection } from '@innogrid/ui'
import PhysicalAssetFormModal from '../../features/physical-assets/components/PhysicalAssetFormModal'
import PhysicalAssetTable from '../../features/physical-assets/components/PhysicalAssetTable'
import PhysicalAssetToolbar from '../../features/physical-assets/components/PhysicalAssetToolbar'
import { filterAssetTree, type SearchField } from '../../features/physical-assets/model/physicalAssetFilters'
import { draftFromAsset, emptyDraft } from '../../features/physical-assets/model/physicalAssetFormMapper'
import { hasChildren } from '../../features/physical-assets/model/physicalAssetValidation'
import { fixturePhysicalAssetRepository } from '../../features/physical-assets/repository/fixturePhysicalAssetRepository'
import type { PhysicalAssetRepository } from '../../features/physical-assets/repository/physicalAssetRepository'
import type { PhysicalAssetDraft } from '../../features/physical-assets/types/physicalAsset'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-017, contracts C-3). */
const physicalAssetRepository: PhysicalAssetRepository = fixturePhysicalAssetRepository

/**
 * 자산 관리 > 물리 자산 (Figma 13:165603, specs/020-physical-assets).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 확장·선택 상태는 독립이며(FR-008) 검색은 부모/자식을 함께 계산한다(FR-007).
 * - 생성·편집·삭제는 fixture repository 세션 상태를 변경한다 — 구독으로
 *   목록과 확장 하위 데이터가 동시에 갱신된다(SC-003).
 */
export default function PhysicalAssetPage() {
  const assets = useSyncExternalStore(physicalAssetRepository.subscribe, physicalAssetRepository.list)
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchField, setSearchField] = useState<SearchField>('name')
  const [keyword, setKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  // 새로고침 시 툴바·표를 재마운트해 검색 입력·정렬·페이지·확장을 초기화한다(011 선례).
  const [refreshKey, setRefreshKey] = useState(0)
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isChildBlockOpen, setIsChildBlockOpen] = useState(false)

  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 pageIndex를 자동 리셋한다(013 교훈).
  const { topAssets, visibleChildrenById } = useMemo(
    () => filterAssetTree(assets, searchField, keyword),
    [assets, searchField, keyword],
  )
  const filterApplied = keyword.trim() !== ''

  // 단일 선택 — 검색 결과에서 제외되거나 삭제된 선택은 해제한다.
  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedAsset = topAssets.find((asset) => asset.id === selectedId) ?? null

  useEffect(() => {
    if (selectedId !== null && selectedAsset === null) {
      setRowSelection({})
    }
  }, [selectedId, selectedAsset, setRowSelection])

  // 같은 Row 재클릭은 선택 유지 — 함수 updater가 만든 빈 선택(토글 해제)만 무시(015 검증판).
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      const hasSelection = Object.values(next).some(Boolean)
      return hasSelection ? next : prev
    })
  }

  const handleSearch = (nextKeyword: string) => {
    setKeyword(nextKeyword)
    setPageResetKey((key) => key + 1)
  }

  const handleChangeSearchField = (field: SearchField) => {
    setSearchField(field)
    setPageResetKey((key) => key + 1)
  }

  const handleRefresh = () => {
    setSearchField('name')
    setKeyword('')
    setRowSelection({})
    setRefreshKey((key) => key + 1)
  }

  /** 삭제 — 자식이 있는 자산은 차단 안내만 표시한다(FR-010, 연쇄 삭제 없음). */
  const handleClickDelete = () => {
    if (selectedAsset === null) return
    if (hasChildren(assets, selectedAsset.id)) {
      setIsChildBlockOpen(true)
      return
    }
    setIsDeleteOpen(true)
  }

  const handleConfirmDelete = () => {
    if (selectedAsset !== null) {
      physicalAssetRepository.remove(selectedAsset.id)
    }
    setIsDeleteOpen(false)
    setRowSelection({})
  }

  const handleSubmitForm = (draft: PhysicalAssetDraft) => {
    if (formMode === 'create') {
      physicalAssetRepository.create(draft)
    } else if (formMode === 'edit' && selectedAsset !== null) {
      physicalAssetRepository.update(selectedAsset.id, draft)
    }
    setFormMode(null)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <PhysicalAssetToolbar
        key={`toolbar-${refreshKey}`}
        hasSelection={selectedAsset !== null}
        searchField={searchField}
        onClickCreate={() => setFormMode('create')}
        onClickEdit={() => {
          if (selectedAsset !== null) setFormMode('edit')
        }}
        onClickDelete={handleClickDelete}
        onChangeSearchField={handleChangeSearchField}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid h-[560px] shrink-0">
        <PhysicalAssetTable
          key={`table-${refreshKey}`}
          assets={topAssets}
          visibleChildrenById={visibleChildrenById}
          filterApplied={filterApplied}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
        />
      </div>
      {formMode !== null && (
        <PhysicalAssetFormModal
          mode={formMode}
          initialDraft={
            formMode === 'edit' && selectedAsset !== null
              ? draftFromAsset(selectedAsset)
              : emptyDraft()
          }
          assets={assets}
          editingAssetId={formMode === 'edit' ? (selectedAsset?.id ?? null) : null}
          onSubmit={handleSubmitForm}
          onClose={() => setFormMode(null)}
        />
      )}
      {isChildBlockOpen && selectedAsset !== null && (
        <AlertDialog
          isOpen
          type="info"
          title="삭제 불가"
          confirmButtonText="확인"
          onClickClose={() => setIsChildBlockOpen(false)}
          onClickConfirm={() => setIsChildBlockOpen(false)}
        >
          {`'${selectedAsset.name}' 자산은 하위 자산이 있어 삭제할 수 없습니다. 하위 자산을 먼저 삭제해주세요.`}
        </AlertDialog>
      )}
      {isDeleteOpen && selectedAsset !== null && (
        <AlertDialog
          isOpen
          type="error"
          title="물리 자산 삭제"
          confirmButtonText="삭제"
          cancelButtonText="취소"
          onClickClose={() => setIsDeleteOpen(false)}
          onClickConfirm={handleConfirmDelete}
        >
          {`'${selectedAsset.name}' 자산을 삭제하시겠습니까? 삭제된 자산은 복구할 수 없습니다.`}
        </AlertDialog>
      )}
    </div>
  )
}
