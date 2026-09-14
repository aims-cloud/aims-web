import { useState } from 'react'
import { IconButton, SearchInput } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'

interface SchedulerHistoryToolbarProps {
  /** SCHEDULER-API-UI-DIFF-019: 현재 페이지 내 클라이언트 검색(서버 keyword 없음) */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
  isRefreshing?: boolean
}

/**
 * 실행 이력 검색 툴바 — 목록 하단 실행 이력 탭과 상세 페이지가 공유한다(FR-010/021, Figma 10:119383).
 * SCHEDULER-API-UI-DIFF-019: `getRuns`에 검색 파라미터가 없어 placeholder로 "현재 페이지에서 검색"임을 명시한다(Clarify Q3).
 * SCHEDULER-API-UI-DIFF-008: Excel export API 없음 — 비활성 + 툴팁(Clarify Q2).
 */
export default function SchedulerHistoryToolbar({ onSearch, onClickRefresh, isRefreshing = false }: SchedulerHistoryToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <SearchInput
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onSearch={onSearch}
        placeholder="현재 페이지에서 검색"
        customSize={{ width: 260 }}
      />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="실행 이력 Excel 내보내기"
          title="Excel 내보내기는 아직 지원되지 않습니다"
          disabled
          aria-disabled
          className="flex size-8 items-center justify-center opacity-40"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} disabled={isRefreshing} />
      </div>
    </div>
  )
}
