import { useMemo, useState } from 'react'
import { Button, Tabs } from '@innogrid/ui'
import { filterRuns } from '../model/schedulerPresentation'
import type { Scheduler, SchedulerRun } from '../types/scheduler'
import SchedulerDetailGrid from './SchedulerDetailGrid'
import SchedulerHistoryTable from './SchedulerHistoryTable'
import SchedulerHistoryToolbar from './SchedulerHistoryToolbar'

interface SchedulerBottomPanelProps {
  /** 목록에서 선택된 스케줄러. 선택이 없으면 패널 자체가 렌더되지 않는다(FR-008). */
  scheduler: Scheduler
  /** 선택 스케줄러의 실행 이력 — repository 조회는 페이지가 담당한다(FR-031). */
  runs: SchedulerRun[]
  onClickDetail: (scheduler: Scheduler) => void
}

/**
 * Row 선택 시 나타나는 하단 패널 (Figma 10:115852 — 탭 상세/실행 이력 + 우측 상세 보기).
 * 기본 탭은 첫 탭(상세)이며, 부모가 key={scheduler.id}로 재마운트해 Row 변경 시
 * 상세 탭 복귀·이력 검색·페이지 초기화가 함께 일어난다(FR-008, Clarifications).
 * Tabs에는 탭바 우측 슬롯이 없어 절대 배치로 얹는다(005 선례).
 */
export default function SchedulerBottomPanel({
  scheduler,
  runs,
  onClickDetail,
}: SchedulerBottomPanelProps) {
  const [historyKeyword, setHistoryKeyword] = useState('')
  const [historyPageResetKey, setHistoryPageResetKey] = useState(0)
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0)

  const filteredRuns = useMemo(() => filterRuns(runs, historyKeyword), [runs, historyKeyword])

  const handleHistorySearch = (keyword: string) => {
    setHistoryKeyword(keyword)
    setHistoryPageResetKey((key) => key + 1)
  }

  const handleHistoryRefresh = () => {
    setHistoryKeyword('')
    setHistoryRefreshKey((key) => key + 1)
  }

  return (
    <div className="relative">
      <Tabs
        labels={['상세', '실행 이력']}
        components={[
          <div key="detail" className="pt-4">
            <SchedulerDetailGrid scheduler={scheduler} />
          </div>,
          <div key="history" className="flex flex-col gap-4 pt-4">
            <SchedulerHistoryToolbar
              key={`history-toolbar-${historyRefreshKey}`}
              onSearch={handleHistorySearch}
              onClickRefresh={handleHistoryRefresh}
            />
            {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
            <div className="grid h-[520px]">
              <SchedulerHistoryTable
                key={`history-table-${historyRefreshKey}`}
                runs={filteredRuns}
                filterApplied={historyKeyword.trim() !== ''}
                pageResetKey={historyPageResetKey}
              />
            </div>
          </div>,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(scheduler)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
