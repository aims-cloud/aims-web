import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import LogBottomPanel from '../features/log-management/components/LogBottomPanel'
import LogTable from '../features/log-management/components/LogTable'
import LogToolbar from '../features/log-management/components/LogToolbar'
import {
  EMPTY_LOG_FILTER,
  isValidRange,
  matchesLogFilter,
  type LogFilter,
} from '../features/log-management/model/logFilters'
import { fixtureLogRepository } from '../features/log-management/repository/fixtureLogRepository'
import type { LogRepository } from '../features/log-management/repository/logRepository'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-021, contracts C-1). */
const logRepository: LogRepository = fixtureLogRepository

/**
 * 관측 > 로그 관리 목록 (Figma 10:37545, specs/011-log-management).
 * breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더한다.
 * 필터는 페이지 수준 사전 필터(R-11b), 필터 변경 시 첫 페이지로 이동(FR-014 —
 * pageResetKey). 새로고침은 툴바·테이블 재마운트로 필터·정렬·페이지를 초기화(FR-015).
 */
export default function LogManagementPage() {
  const navigate = useNavigate()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [filter, setFilter] = useState<LogFilter>(EMPTY_LOG_FILTER)
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  const logs = logRepository.listLogs()
  const rangeValid = isValidRange(filter.rangeStart, filter.rangeEnd)
  const filtered = rangeValid ? logs.filter((entry) => matchesLogFilter(entry, filter)) : []
  const filterActive =
    filter.rangeStart !== null || filter.rangeEnd !== null || filter.keyword.trim() !== ''

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedLog = filtered.find((entry) => entry.id === selectedId) ?? null

  /** 필터 변경 공통 처리 — 첫 페이지 이동(FR-014) */
  const applyFilter = (patch: Partial<LogFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch }))
    setPageResetKey((key) => key + 1)
  }

  const handleRefresh = () => {
    setFilter(EMPTY_LOG_FILTER)
    setRowSelection({})
    // 재마운트로 툴바 입력·테이블 정렬·페이지를 함께 초기화한다(FR-015)
    setRefreshKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <LogToolbar
        key={`toolbar-${refreshKey}`}
        invalidRange={!rangeValid}
        onChangeRange={(rangeStart, rangeEnd) => applyFilter({ rangeStart, rangeEnd })}
        onSearch={(keyword) => applyFilter({ keyword })}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid h-[520px]">
        <LogTable
          key={`table-${refreshKey}`}
          logs={filtered}
          filterActive={filterActive}
          invalidRange={!rangeValid}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
        />
      </div>
      {selectedLog !== null && (
        <LogBottomPanel
          entry={selectedLog}
          onClickDetail={(entry) => navigate(`/observability/log/${entry.id}`)}
        />
      )}
    </div>
  )
}
