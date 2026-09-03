import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'

interface SchedulerToolbarProps {
  /** 선택 행 없으면 편집·삭제·즉시 실행 비활성(FR-007). */
  hasSelection: boolean
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  onClickRunNow: () => void
  /** 검색창 Enter로 확정된 검색어 — 4필드 부분 일치(FR-004). */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/** Excel 내보내기 seam — 실제 XLSX 생성·다운로드는 API 연동 범위(FR-028). */
function handleExportSchedulerExcel() {
  // no-op: specs/017 목록 Excel(Figma 10:115852 우측 아이콘)
}

/**
 * 스케줄러 목록 툴바 (Figma 10:115852 — 생성 primary + 편집/삭제/즉시 실행 secondary
 * + 구분선 + 검색창 240, 우측 Excel·새로고침 아이콘).
 * 새로고침은 부모가 key 재마운트로 검색 입력을 초기화한다(011 선례).
 */
export default function SchedulerToolbar({
  hasSelection,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onClickRunNow,
  onSearch,
  onClickRefresh,
}: SchedulerToolbarProps) {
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
          <Button color="secondary" disabled={!hasSelection} onClick={onClickRunNow}>
            즉시 실행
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
          aria-label="스케줄러 Excel 내보내기"
          onClick={handleExportSchedulerExcel}
          className="flex size-8 items-center justify-center"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
