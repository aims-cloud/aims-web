import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'
import type { Scheduler } from '../types/scheduler'

interface SchedulerToolbarProps {
  /** 선택 행(없으면 편집·삭제·즉시 실행 비활성 — FR-007). */
  selectedScheduler: Scheduler | null
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  onClickRunNow: () => void
  /** 검색창 Enter로 확정된 검색어 — 서버 `keyword`(DIFF-005). */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
  /** 즉시 실행 요청 중(동기 응답 대기) — 중복 클릭 차단 */
  isRunning?: boolean
  isDeleting?: boolean
  isRefreshing?: boolean
}

/**
 * 스케줄러 목록 툴바 (Figma 10:115852 — 생성 primary + 편집/삭제/즉시 실행 secondary
 * + 구분선 + 검색창 240, 우측 Excel·새로고침 아이콘).
 * SCHEDULER-API-UI-DIFF-017: 즉시 실행은 사용 여부 꺼짐·실행 중(RUNNING)이면 비활성 + 툴팁(서버 409 계약). 편집은 실행 중에도 활성(Clarify Q4).
 * SCHEDULER-API-UI-DIFF-007: `isRefreshing`(목록 isFetching) 동안 새로고침 버튼 비활성.
 * SCHEDULER-API-UI-DIFF-008: Excel export API가 없어 버튼 비활성 + 툴팁(no-op 침묵·가짜 다운로드 금지, Clarify Q2).
 */
export default function SchedulerToolbar({
  selectedScheduler,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onClickRunNow,
  onSearch,
  onClickRefresh,
  isRunning = false,
  isDeleting = false,
  isRefreshing = false,
}: SchedulerToolbarProps) {
  const [keyword, setKeyword] = useState('')

  const hasSelection = selectedScheduler !== null
  const runBlockedReason =
    selectedScheduler === null
      ? undefined
      : !selectedScheduler.enabled
        ? '사용 여부가 꺼진 스케줄은 즉시 실행할 수 없습니다.'
        : selectedScheduler.status === 'Running'
          ? '실행 중입니다.'
          : undefined
  const runDisabled = !hasSelection || runBlockedReason !== undefined || isRunning || isDeleting
  const deleteDisabled = !hasSelection || isRunning || isDeleting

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
          <Button color="secondary" disabled={deleteDisabled} onClick={onClickDelete}>
            삭제
          </Button>
          <span title={runBlockedReason}>
            <Button color="secondary" disabled={runDisabled} isLoading={isRunning} onClick={onClickRunNow}>
              즉시 실행
            </Button>
          </span>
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
