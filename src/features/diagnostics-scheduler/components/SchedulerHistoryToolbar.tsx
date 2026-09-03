import { useState } from 'react'
import { IconButton, SearchInput } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'

interface SchedulerHistoryToolbarProps {
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/** Excel 내보내기 seam — 실제 XLSX 생성·다운로드는 API 연동 범위(FR-028). */
function handleExportHistoryExcel() {
  // no-op: specs/017 실행 이력 Excel(Figma 10:119383 이력 영역 아이콘)
}

/**
 * 실행 이력 검색 툴바 — 목록 하단 실행 이력 탭과 상세 페이지가 공유한다
 * (FR-010/021, Figma 10:119383). 새로고침은 부모가 key 재마운트로 초기화한다.
 */
export default function SchedulerHistoryToolbar({
  onSearch,
  onClickRefresh,
}: SchedulerHistoryToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <SearchInput
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onSearch={onSearch}
        placeholder="검색어를 입력해주세요."
        customSize={{ width: 260 }}
      />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="실행 이력 Excel 내보내기"
          onClick={handleExportHistoryExcel}
          className="flex size-8 items-center justify-center"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
