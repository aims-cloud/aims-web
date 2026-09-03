import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'

interface PricePolicyToolbarProps {
  /** 선택이 없으면 편집·삭제 버튼이 비활성된다(FR-006). */
  hasSelection: boolean
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  /** 검색창에서 Enter로 확정된 검색어(FR-005). */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/** Excel 내보내기 seam — 실제 XLSX 생성·다운로드는 API 연동 범위(FR-020) */
function handleExportPricePolicyExcel() {
  // no-op: specs/014 US8
}

/**
 * 목록 상단 툴바 (Figma 10:104025 — 생성/편집/삭제 + 구분선 + 검색창 240,
 * 우측 Excel·새로고침 아이콘). 입력 중 검색어는 확정 전까지 목록에 반영되지 않는다.
 * 새로고침은 부모가 key 재마운트로 입력 상태를 초기화한다(011 선례).
 */
export default function PricePolicyToolbar({
  hasSelection,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onSearch,
  onClickRefresh,
}: PricePolicyToolbarProps) {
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
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
          placeholder="검색어를 입력해주세요."
          customSize={{ width: 240 }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="가격 정책 Excel 내보내기"
          onClick={handleExportPricePolicyExcel}
          className="flex size-8 items-center justify-center"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
