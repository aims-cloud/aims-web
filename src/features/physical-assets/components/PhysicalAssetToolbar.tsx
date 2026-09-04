import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import { SEARCH_FIELD_OPTIONS, type SearchField } from '../model/physicalAssetFilters'
import excelIcon from '../assets/excel.svg'

/** Excel 내보내기 seam — 실제 XLSX 생성·다운로드는 API 연동 범위(FR-018). */
function handleExportAssetExcel() {
  // no-op: specs/020 목록 Excel(Figma 13:165603 우측 아이콘)
}

interface PhysicalAssetToolbarProps {
  /** 선택 없으면 편집·삭제 비활성(FR-008). */
  hasSelection: boolean
  searchField: SearchField
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  onChangeSearchField: (field: SearchField) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * 물리 자산 툴바 (Figma 13:165603 — specs/020 US1/US3).
 * '동작'은 DropdownMenu 형태의 seam이다 — 항목이 디자인에 정의되지 않아
 * 트리거를 비활성으로 두고 임의 메뉴를 만들지 않는다(FR-011, Clarifications 11).
 * 항목 정의 시 DropdownMenu(children=트리거, menus=항목)로 교체한다.
 */
export default function PhysicalAssetToolbar({
  hasSelection,
  searchField,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onChangeSearchField,
  onSearch,
  onClickRefresh,
}: PhysicalAssetToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" onClick={onClickCreate}>
            생성
          </Button>
          <Button color="secondary" disabled={!hasSelection} onClick={onClickEdit}>
            편집
          </Button>
          <Button color="secondary" disabled={!hasSelection} onClick={onClickDelete}>
            삭제
          </Button>
          <Button color="secondary" disabled>
            동작 ▾
          </Button>
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <Select
          options={SEARCH_FIELD_OPTIONS}
          value={SEARCH_FIELD_OPTIONS.find((option) => option.value === searchField) ?? null}
          onChange={(next) => {
            if (next !== null) onChangeSearchField(next.value)
          }}
          customSize={{ width: 140 }}
        />
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
          placeholder="검색어를 입력해주세요."
          customSize={{ width: 280 }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="물리 자산 Excel 내보내기"
          onClick={handleExportAssetExcel}
          className="flex size-8 items-center justify-center"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
