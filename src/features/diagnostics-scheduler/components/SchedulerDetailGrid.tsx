import KeyValueTable from '../../../shared/components/KeyValueTable'
import { displayValue, formatBoolean } from '../model/schedulerPresentation'
import type { Scheduler } from '../types/scheduler'
import SchedulerStatusBadge from './SchedulerStatusBadge'

/**
 * 스케줄러 상세 정보 2열 표 — 목록 하단 상세 탭과 상세 페이지가 공유한다
 * (FR-009, Figma 10:115852 하단·10:119383 상세 정보 카드 공통).
 * 11항목 홀수라 마지막 처리 상태 행이 전체 폭을 차지한다(fullWidthLastRow).
 */
export default function SchedulerDetailGrid({ scheduler }: { scheduler: Scheduler }) {
  return (
    <KeyValueTable
      fullWidthLastRow
      items={[
        { label: '스케줄 ID', value: scheduler.id },
        { label: '스케줄명', value: scheduler.name },
        { label: '실행주기', value: scheduler.cronExpression },
        { label: '설명', value: displayValue(scheduler.description) },
        { label: '자동 실행', value: formatBoolean(scheduler.autoRun) },
        { label: '사용 여부', value: formatBoolean(scheduler.enabled) },
        { label: '생성자', value: scheduler.createdBy },
        { label: '등록 일시', value: scheduler.createdAt },
        { label: '수정자', value: scheduler.updatedBy },
        { label: '수정 일시', value: scheduler.updatedAt },
        { label: '처리 상태', value: <SchedulerStatusBadge status={scheduler.status} /> },
      ]}
    />
  )
}
