import type { PeriodUsageItem, ResourceUsageItem, UsageMetric } from '../types/resourceUsage'
import { USAGES_BY_KIND } from './resourceUsages'

/**
 * 기간별 사용률 fixture (specs/013 T004) — 리소스별 연속 일자 행.
 * 일부 리소스는 의도적으로 기간 데이터가 없다(빈 상태 검증 — FR-010).
 */

function metric(total: number, basePct: number, step: number, index: number): UsageMetric {
  const pct = Math.min(Math.max(basePct + Math.round(Math.sin(index * 1.7) * step), 0), 100)
  return { used: Math.round((total * pct) / 100), total }
}

function buildPeriodRows(resource: ResourceUsageItem, days: number): PeriodUsageItem[] {
  const start = new Date('2025-07-01')
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(start)
    date.setDate(start.getDate() + i)
    const withDisk = resource.diskMax !== null
    const withGpu = resource.gpuMax !== null
    return {
      id: `${resource.id}-period-${i + 1}`,
      resourceId: resource.id,
      targetName: resource.displayName,
      period: date.toISOString().slice(0, 10),
      cpuMax: metric(254, 50, 25, i),
      cpuAvg: metric(254, 30, 12, i + 1),
      cpuMin: metric(254, 10, 5, i + 2),
      memMax: metric(512, 62, 20, i + 3),
      memAvg: metric(512, 42, 15, i + 4),
      memMin: metric(512, 18, 8, i + 5),
      diskMax: withDisk ? metric(1024, 68, 18, i + 6) : null,
      diskAvg: withDisk ? metric(1024, 48, 12, i + 7) : null,
      diskMin: withDisk ? metric(1024, 28, 8, i + 8) : null,
      gpuMax: withGpu ? metric(8, 52, 30, i + 9) : null,
    }
  })
}

/**
 * kind별 목록의 앞쪽 리소스에만 기간 행을 만든다 — 각 kind의 마지막 2개 리소스는
 * 기간 데이터 없음(하단 빈 상태 검증용).
 */
export const PERIOD_USAGES: PeriodUsageItem[] = Object.values(USAGES_BY_KIND).flatMap((items) =>
  items.slice(0, Math.max(items.length - 2, 0)).flatMap((item, index) => buildPeriodRows(item, 5 + (index % 6))),
)
