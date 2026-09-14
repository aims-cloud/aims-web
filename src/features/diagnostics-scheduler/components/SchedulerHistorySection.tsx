import { useState } from 'react'
import { schedulerErrorMessage } from '../api/schedulerQueries'
import { useScheduleRunsQuery } from '../hooks/useSchedulerQueries'
import { filterRuns } from '../model/schedulerPresentation'
import { DEFAULT_RUNS_SORT, INITIAL_RUNS_QUERY, withPage, withSort } from '../model/schedulerQuery'
import type { RunsListQuery } from '../types/scheduler'
import SchedulerHistoryTable from './SchedulerHistoryTable'
import SchedulerHistoryToolbar from './SchedulerHistoryToolbar'

interface SchedulerHistorySectionProps {
  /** 스케줄 PK(문자열) */
  schedulerId: string
  /** 탭이 열려 있을 때만 조회한다 */
  active: boolean
  /** 가상 스크롤 Table이 요구하는 확정 높이(px) */
  height: number
}

/**
 * 실행 이력 영역 — 툴바 + 서버 페이지 테이블. 목록 하단 패널과 상세 페이지가 공유한다(FR-010/021).
 * SCHEDULER-API-UI-DIFF-019: `GET /{id}/runs` 서버 페이지·정렬(기본 startedAt,desc). 검색 파라미터가 없어 검색은 **현재 페이지 응답** 안에서만
 *   클라이언트 필터(Clarify Q3 — placeholder "현재 페이지에서 검색"). 자동 재조회 없음, 새로고침만 refetch.
 */
export default function SchedulerHistorySection({ schedulerId, active, height }: SchedulerHistorySectionProps) {
  const [runsQuery, setRunsQuery] = useState<RunsListQuery>(INITIAL_RUNS_QUERY)
  const [keyword, setKeyword] = useState('')
  const [toolbarKey, setToolbarKey] = useState(0)
  const query = useScheduleRunsQuery(schedulerId, runsQuery, active)

  const items = query.isError ? [] : (query.data?.items ?? [])
  const runs = filterRuns(items, keyword)

  return (
    <div className="flex flex-col gap-4 pt-4">
      <SchedulerHistoryToolbar
        key={toolbarKey}
        onSearch={setKeyword}
        isRefreshing={query.isFetching}
        onClickRefresh={() => {
          setKeyword('')
          setRunsQuery(INITIAL_RUNS_QUERY)
          setToolbarKey((key) => key + 1)
          void query.refetch()
        }}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid" style={{ height }}>
        <SchedulerHistoryTable
          runs={runs}
          totalCount={query.isError ? 0 : (query.data?.totalElements ?? 0)}
          filterApplied={keyword.trim() !== ''}
          pagination={{ pageIndex: runsQuery.page - 1, pageSize: runsQuery.size }}
          onPaginationChange={(next) => setRunsQuery((prev) => ({ ...withPage(prev, next.pageIndex + 1), size: next.pageSize }))}
          sort={runsQuery.sort}
          onSortChange={(sort) => setRunsQuery((prev) => withSort(prev, sort, DEFAULT_RUNS_SORT))}
          isLoading={active && query.isPending}
          isError={query.isError}
          errorMessage={query.isError ? schedulerErrorMessage(query.error, '실행 이력을 불러오지 못했습니다.') : undefined}
        />
      </div>
    </div>
  )
}
