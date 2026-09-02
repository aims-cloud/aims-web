import type {
  IntegratedReport,
  ReportChartGroup,
  ReportDailyUsageGroup,
  ReportDailyUsageRow,
  ReportUsageRow,
} from '../types/report'
import { targetNameById } from './reportTargets'

/**
 * 초기 보고서 fixture 5건 — Figma 목록(10:105049) 표본과 정합.
 * 첫 건은 상세 표본(10:95554: 기간 2025-07, superadmin, 0값 개요, 일별+평균, 차트)과 일치.
 * 전체 건수는 배열 길이에서만 파생한다(하드코딩 금지, specs/012 T004).
 */

/** 결정적 소수점 값 생성 — 난수 금지(specs/012 R-9). base±스텝으로 완만히 변한다. */
function seededPercent(base: number, step: number, index: number): number {
  const value = base + Math.sin(index * 1.7) * step
  return Math.round(value * 100) / 100
}

function pct(value: number): string {
  return `${value.toFixed(2)}%`
}

/** 일별 사용 현황 행 생성 — 날짜는 기간 시작일부터 days일 */
function buildDailyRows(startDate: string, days: number, seed: number): ReportDailyUsageRow[] {
  const start = new Date(startDate)
  const rows: ReportDailyUsageRow[] = []
  for (let i = 0; i < days; i += 1) {
    const date = new Date(start)
    date.setDate(start.getDate() + i)
    rows.push({
      label: date.toISOString().slice(0, 10),
      cpuAvg: pct(seededPercent(3.12 + seed, 0.8, i)),
      cpuMax: pct(seededPercent(56.65 + seed, 4, i)),
      memAvg: pct(seededPercent(9.82 + seed, 1.2, i)),
      memMax: pct(seededPercent(24.05 + seed, 3, i)),
      diskAvg: pct(seededPercent(34.24 + seed, 2, i)),
      diskMax: pct(seededPercent(73.78 + seed, 3, i)),
    })
  }
  return rows
}

/** '평균' 요약 행 — 각 컬럼의 산술 평균(소수 1자리, Figma 표본 표기) */
function buildAverageRow(rows: ReportDailyUsageRow[]): ReportDailyUsageRow {
  const avg = (pick: (row: ReportDailyUsageRow) => string): string => {
    if (rows.length === 0) return '0.0%'
    const sum = rows.reduce((acc, row) => acc + parseFloat(pick(row)), 0)
    return `${(sum / rows.length).toFixed(1)}%`
  }
  return {
    label: '평균',
    cpuAvg: avg((r) => r.cpuAvg),
    cpuMax: avg((r) => r.cpuMax),
    memAvg: avg((r) => r.memAvg),
    memMax: avg((r) => r.memMax),
    diskAvg: avg((r) => r.diskAvg),
    diskMax: avg((r) => r.diskMax),
  }
}

export function buildDailyUsageGroups(
  targetIds: string[],
  startDate: string,
  days: number,
): ReportDailyUsageGroup[] {
  return targetIds.map((targetId, index) => {
    const rows = buildDailyRows(startDate, days, index * 2)
    return { targetName: targetNameById(targetId), rows, average: buildAverageRow(rows) }
  })
}

/**
 * 05 섹션 차트 그룹 — 대상별 4개(2×2). 제목·범례는 Figma 표본(네트워크 IN, rate/avg_usage)을
 * 따르되 중복 계열명 avg_usage는 데이터 키 충돌로 불가능해 max_usage로 정정(R-9).
 */
const CHART_TITLES = ['네트워크 IN', '네트워크 OUT', 'CPU 사용률', '메모리 사용률']
const CHART_SERIES = ['rate', 'avg_usage', 'max_usage']

export function buildChartGroups(targetIds: string[], seed = 0): ReportChartGroup[] {
  return targetIds.map((targetId, targetIndex) => ({
    targetName: targetNameById(targetId),
    charts: CHART_TITLES.map((title, chartIndex) => ({
      id: `${targetId}-chart-${chartIndex}`,
      title,
      seriesNames: CHART_SERIES,
      points: Array.from({ length: 22 }, (_, i) => ({
        category: `${String(i + 1).padStart(2, '0')}일`,
        values: [
          seededPercent(38 + seed + targetIndex * 3 + chartIndex * 5, 22, i),
          seededPercent(52 + seed + chartIndex * 4, 16, i + 3),
          seededPercent(68 + seed + chartIndex * 2, 12, i + 6),
        ],
      })),
    })),
  }))
}

/** 01 개요 · 03 자원 현황 표 — 상세 표본은 0값(Figma 10:95554) */
function zeroUsageRows(): ReportUsageRow[] {
  return [
    { label: '서버 수', total: '0대', used: '-', usageRate: '0%' },
    { label: 'CPU', total: '0 Core', used: '0.0 Core', usageRate: '0%' },
    { label: 'MEMORY', total: '0 GiB', used: '0 GiB', usageRate: '0%' },
    { label: 'DISK', total: '0 GiB', used: '0 GiB', usageRate: '0%' },
  ]
}

function sampleUsageRows(servers: number, cores: number, memGib: number): ReportUsageRow[] {
  return [
    { label: '서버 수', total: `${servers}대`, used: '-', usageRate: '100%' },
    {
      label: 'CPU',
      total: `${cores} Core`,
      used: `${(cores * 0.42).toFixed(1)} Core`,
      usageRate: '42%',
    },
    {
      label: 'MEMORY',
      total: `${memGib} GiB`,
      used: `${Math.round(memGib * 0.61)} GiB`,
      usageRate: '61%',
    },
    {
      label: 'DISK',
      total: `${memGib * 8} GiB`,
      used: `${Math.round(memGib * 8 * 0.34)} GiB`,
      usageRate: '34%',
    },
  ]
}

export const INITIAL_REPORTS: IntegratedReport[] = [
  {
    id: 'report-01',
    title: '[VMware] 서버 보고서',
    kind: 'vmware',
    frequency: 'monthly',
    periodStart: '2025-07-01',
    periodEnd: '2025-07-31',
    resourceType: 'server',
    targetIds: ['esxi-43-01'],
    includeCharts: true,
    author: 'superadmin',
    createdAtText: '2025-07-31',
    createdAtFullText: '2025-07-31 05:26:39',
    overview: zeroUsageRows(),
    serverInfo: [],
    resourceStatuses: zeroUsageRows(),
    dailyUsages: buildDailyUsageGroups(['esxi-43-01'], '2025-07-01', 11),
    resourceUsageSeries: buildChartGroups(['esxi-43-01']),
  },
  {
    id: 'report-02',
    title: '가상서버',
    kind: 'openstack',
    frequency: 'monthly',
    periodStart: '2025-05-01',
    periodEnd: '2025-05-31',
    resourceType: 'virtualServer',
    targetIds: ['cm-nfs', 'cm-web'],
    includeCharts: true,
    author: 'superadmin',
    createdAtText: '2025-05-27',
    createdAtFullText: '2025-05-27 10:12:05',
    overview: sampleUsageRows(2, 16, 64),
    serverInfo: [],
    resourceStatuses: sampleUsageRows(2, 16, 64),
    dailyUsages: buildDailyUsageGroups(['cm-nfs', 'cm-web'], '2025-05-01', 10),
    resourceUsageSeries: buildChartGroups(['cm-nfs', 'cm-web'], 4),
  },
  {
    id: 'report-03',
    title: 'openstack',
    kind: 'openstack',
    frequency: 'monthly',
    periodStart: '2025-05-01',
    periodEnd: '2025-05-31',
    resourceType: 'server',
    targetIds: ['gpu-node-01'],
    includeCharts: false,
    author: 'superadmin',
    createdAtText: '2025-05-27',
    createdAtFullText: '2025-05-27 09:41:22',
    overview: sampleUsageRows(1, 8, 32),
    serverInfo: [],
    resourceStatuses: sampleUsageRows(1, 8, 32),
    dailyUsages: buildDailyUsageGroups(['gpu-node-01'], '2025-05-01', 10),
    resourceUsageSeries: [],
  },
  {
    id: 'report-04',
    title: 'openstack',
    kind: 'openstack',
    frequency: 'monthly',
    periodStart: '2025-05-01',
    periodEnd: '2025-05-31',
    resourceType: 'server',
    targetIds: ['lb-master', 'lb-worker'],
    includeCharts: true,
    author: 'superadmin',
    createdAtText: '2025-05-27',
    createdAtFullText: '2025-05-27 09:03:47',
    overview: sampleUsageRows(2, 12, 48),
    serverInfo: [],
    resourceStatuses: sampleUsageRows(2, 12, 48),
    dailyUsages: buildDailyUsageGroups(['lb-master', 'lb-worker'], '2025-05-01', 10),
    resourceUsageSeries: buildChartGroups(['lb-master', 'lb-worker'], 8),
  },
  {
    id: 'report-05',
    title: 'openstack',
    kind: 'openstack',
    frequency: 'monthly',
    periodStart: '2025-05-01',
    periodEnd: '2025-05-31',
    resourceType: 'server',
    targetIds: ['esxi-90-01'],
    includeCharts: true,
    author: 'superadmin',
    createdAtText: '2025-05-27',
    createdAtFullText: '2025-05-27 08:55:10',
    overview: sampleUsageRows(1, 4, 16),
    serverInfo: [],
    resourceStatuses: sampleUsageRows(1, 4, 16),
    dailyUsages: buildDailyUsageGroups(['esxi-90-01'], '2025-05-01', 10),
    resourceUsageSeries: buildChartGroups(['esxi-90-01'], 12),
  },
]
