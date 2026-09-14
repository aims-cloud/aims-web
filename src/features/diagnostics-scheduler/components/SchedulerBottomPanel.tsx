import { useState } from 'react'
import { Button, Tabs } from '@innogrid/ui'
import type { Scheduler } from '../types/scheduler'
import SchedulerDetailGrid from './SchedulerDetailGrid'
import SchedulerHistorySection from './SchedulerHistorySection'

const TAB_HISTORY = 1

interface SchedulerBottomPanelProps {
  /** 목록에서 선택된 스케줄러(현재 페이지 항목). 선택이 없으면 패널 자체가 렌더되지 않는다(FR-008). */
  scheduler: Scheduler
  onClickDetail: (scheduler: Scheduler) => void
}

/**
 * Row 선택 시 나타나는 하단 패널 (Figma 10:115852 — 탭 상세/실행 이력 + 우측 상세 보기).
 * 상세 탭은 목록 응답 항목을 그대로 표시한다(요청 0건). 부모가 key={scheduler.id}로 재마운트해 Row 변경 시
 * 상세 탭 복귀·이력 검색·페이지 초기화가 함께 일어난다(FR-008, Clarifications).
 * SCHEDULER-API-UI-DIFF-019: 실행 이력은 탭이 활성일 때만 서버 조회(같은 feature라 훅을 직접 사용 — plan Structure Decision).
 * Tabs에는 탭바 우측 슬롯이 없어 절대 배치로 얹는다(005 선례).
 */
export default function SchedulerBottomPanel({ scheduler, onClickDetail }: SchedulerBottomPanelProps) {
  const [activeTab, setActiveTab] = useState(0)

  return (
    <div className="relative">
      <Tabs
        value={String(activeTab)}
        onValueChange={(index) => setActiveTab(index)}
        labels={['상세', '실행 이력']}
        components={[
          <div key="detail" className="pt-4">
            <SchedulerDetailGrid scheduler={scheduler} />
          </div>,
          <SchedulerHistorySection key="history" schedulerId={scheduler.id} active={activeTab === TAB_HISTORY} height={520} />,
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
