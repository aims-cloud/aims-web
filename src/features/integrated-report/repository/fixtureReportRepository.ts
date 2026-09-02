import type { IntegratedReport, ReportUsageRow } from '../types/report'
import { buildChartGroups, buildDailyUsageGroups, INITIAL_REPORTS } from '../mocks/reports'
import type { ReportRepository } from './reportRepository'

/**
 * 세션 메모리 fixture 구현 (specs/012 research R-9).
 * 변경 시 배열을 교체해 새 참조를 만들고 구독자에게 알린다 —
 * useSyncExternalStore가 참조 비교로 리렌더를 결정한다.
 */

function toDateText(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function toFullText(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${toDateText(date)} ${hh}:${mm}:${ss}`
}

/** 새 보고서의 개요·자원 현황 템플릿 — 대상 수 기반 결정적 값(난수 금지) */
function usageRowsForTargets(targetCount: number): ReportUsageRow[] {
  const cores = targetCount * 8
  const memGib = targetCount * 32
  return [
    { label: '서버 수', total: `${targetCount}대`, used: '-', usageRate: '100%' },
    { label: 'CPU', total: `${cores} Core`, used: `${(cores * 0.42).toFixed(1)} Core`, usageRate: '42%' },
    { label: 'MEMORY', total: `${memGib} GiB`, used: `${Math.round(memGib * 0.61)} GiB`, usageRate: '61%' },
    { label: 'DISK', total: `${memGib * 8} GiB`, used: `${Math.round(memGib * 8 * 0.34)} GiB`, usageRate: '34%' },
  ]
}

/** 기간 내 일수(양 끝 포함) — 일별 표는 최대 14행으로 제한해 문서 길이를 유지 */
function daysInPeriod(start: Date, end: Date): number {
  const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1
  return Math.min(Math.max(diff, 1), 14)
}

let reports: IntegratedReport[] = [...INITIAL_REPORTS]
const listeners = new Set<() => void>()

function emitChange(next: IntegratedReport[]) {
  reports = next
  listeners.forEach((listener) => listener())
}

export const fixtureReportRepository: ReportRepository = {
  listReports() {
    return reports
  },

  getReportById(id) {
    return reports.find((report) => report.id === id) ?? null
  },

  createReport(draft) {
    // validateDraft 통과를 전제하지만 타입상 null 가능 필드는 방어적으로 좁힌다.
    if (
      draft.kind === null ||
      draft.frequency === null ||
      draft.startDate === null ||
      draft.endDate === null ||
      draft.resourceType === null ||
      draft.includeCharts === null
    ) {
      throw new Error('createReport는 검증을 통과한 draft만 받는다')
    }
    const now = new Date()
    const startText = toDateText(draft.startDate)
    const days = daysInPeriod(draft.startDate, draft.endDate)
    const report: IntegratedReport = {
      id: `report-${now.getTime()}`,
      title: draft.title.trim(),
      kind: draft.kind,
      frequency: draft.frequency,
      periodStart: startText,
      periodEnd: toDateText(draft.endDate),
      resourceType: draft.resourceType,
      targetIds: [...draft.targetIds],
      includeCharts: draft.includeCharts,
      author: 'superadmin',
      createdAtText: toDateText(now),
      createdAtFullText: toFullText(now),
      overview: usageRowsForTargets(draft.targetIds.length),
      serverInfo: [],
      resourceStatuses: usageRowsForTargets(draft.targetIds.length),
      dailyUsages: buildDailyUsageGroups(draft.targetIds, startText, days),
      resourceUsageSeries: draft.includeCharts ? buildChartGroups(draft.targetIds) : [],
    }
    emitChange([report, ...reports])
    return report
  },

  updateReport(id, draft) {
    const existing = reports.find((report) => report.id === id)
    if (!existing) return null
    if (
      draft.kind === null ||
      draft.frequency === null ||
      draft.startDate === null ||
      draft.endDate === null ||
      draft.resourceType === null ||
      draft.includeCharts === null
    ) {
      throw new Error('updateReport는 검증을 통과한 draft만 받는다')
    }
    // 메타만 갱신 — 문서 본문(개요·서버정보·자원현황·일별·차트)은 유지한다(spec Assumption).
    // 단 차트 포함 여부 변경은 05 섹션 표시와 모순되지 않게 시리즈 유무를 맞춘다.
    const nextSeries = draft.includeCharts
      ? existing.resourceUsageSeries.length > 0
        ? existing.resourceUsageSeries
        : buildChartGroups(draft.targetIds)
      : []
    const updated: IntegratedReport = {
      ...existing,
      title: draft.title.trim(),
      kind: draft.kind,
      frequency: draft.frequency,
      periodStart: toDateText(draft.startDate),
      periodEnd: toDateText(draft.endDate),
      resourceType: draft.resourceType,
      targetIds: [...draft.targetIds],
      includeCharts: draft.includeCharts,
      resourceUsageSeries: nextSeries,
    }
    emitChange(reports.map((report) => (report.id === id ? updated : report)))
    return updated
  },

  removeReport(id) {
    emitChange(reports.filter((report) => report.id !== id))
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
