import KeyValueTable from '../../../shared/components/KeyValueTable'
import { displayValue, formatBoolean } from '../model/schedulerPresentation'
import type { Scheduler } from '../types/scheduler'
import SchedulerStatusBadge from './SchedulerStatusBadge'

/**
 * 스케줄러 상세 정보 2열 표 — 목록 하단 상세 탭과 상세 페이지가 공유한다
 * (FR-009, Figma 10:115852 하단·10:119383 상세 정보 카드 공통).
 * SCHEDULER-API-UI-DIFF-002: "스케줄 ID" = 업무 키 `scheduleKey`. SCHEDULER-API-UI-DIFF-003: 생성자/수정자 = `이름 (email)`.
 * SCHEDULER-API-UI-DIFF-021(Clarify Q5): Figma 11항목 + "다음 실행 예정"·"최근 실행 메시지" 2행(자동 실행 대상 0건 회차는 이력 행이
 *   없어 메시지가 유일한 확인 경로). 13항목 홀수라 마지막 처리 상태 행이 전체 폭(fullWidthLastRow). 디자인 확인 요청 병기.
 */
export default function SchedulerDetailGrid({ scheduler }: { scheduler: Scheduler }) {
  return (
    <KeyValueTable
      fullWidthLastRow
      items={[
        { label: '스케줄 ID', value: scheduler.scheduleKey },
        { label: '스케줄명', value: scheduler.name },
        { label: '실행주기', value: scheduler.cronExpression },
        { label: '설명', value: displayValue(scheduler.description) },
        { label: '자동 실행', value: formatBoolean(scheduler.autoRun) },
        { label: '사용 여부', value: formatBoolean(scheduler.enabled) },
        { label: '생성자', value: displayValue(scheduler.createdBy) },
        { label: '등록 일시', value: displayValue(scheduler.createdAt) },
        { label: '수정자', value: displayValue(scheduler.updatedBy) },
        { label: '수정 일시', value: displayValue(scheduler.updatedAt) },
        { label: '다음 실행 예정', value: displayValue(scheduler.nextRunAt) },
        { label: '최근 실행 메시지', value: displayValue(scheduler.lastRunMessage) },
        { label: '처리 상태', value: <SchedulerStatusBadge status={scheduler.status} statusRaw={scheduler.statusRaw} /> },
      ]}
    />
  )
}
