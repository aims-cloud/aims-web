import type {
  IntegratedReport,
  ReportDraft,
  ReportFrequency,
  ReportKind,
  ReportResourceType,
} from '../types/report'

/** 표시 라벨 — 옵션 집합 근거는 research R-5 */
export const KIND_LABELS: Record<ReportKind, string> = {
  openstack: 'OpenStack',
  vmware: 'VMware',
}

export const FREQUENCY_LABELS: Record<ReportFrequency, string> = {
  daily: '일간',
  monthly: '월간',
  yearly: '연간',
}

export const RESOURCE_TYPE_LABELS: Record<ReportResourceType, string> = {
  server: '서버 보고서',
  virtualServer: '가상서버 보고서',
}

/** 카드 유형 행 표기 — Figma 표본 "[월간] 서버 보고서" */
export function formatReportTypeLine(report: IntegratedReport): string {
  return `[${FREQUENCY_LABELS[report.frequency]}] ${RESOURCE_TYPE_LABELS[report.resourceType]}`
}

/** 조회 기간 표기 — "2025-05-01 ~ 2025-05-31" */
export function formatPeriod(report: IntegratedReport): string {
  return `${report.periodStart} ~ ${report.periodEnd}`
}

/** edit 모드 프리필 (010 draftFromPolicy 선례) */
export function draftFromReport(report: IntegratedReport): ReportDraft {
  return {
    kind: report.kind,
    frequency: report.frequency,
    startDate: new Date(report.periodStart),
    endDate: new Date(report.periodEnd),
    title: report.title,
    resourceType: report.resourceType,
    targetIds: [...report.targetIds],
    includeCharts: report.includeCharts,
  }
}

/** 생성 폼 초기값 — 전 필드 미입력(필수 오류 경로 검증 가능, research R-10) */
export function emptyDraft(): ReportDraft {
  return {
    kind: null,
    frequency: null,
    startDate: null,
    endDate: null,
    title: '',
    resourceType: null,
    targetIds: [],
    includeCharts: null,
  }
}
