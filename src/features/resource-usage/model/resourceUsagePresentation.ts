import type { ResourceUsageKind, UsageMetric } from '../types/resourceUsage'

/** 탭 라벨 (Figma 탭_large 표기) */
export const KIND_TAB_LABELS: Record<ResourceUsageKind, string> = {
  node: '노드 사용현황',
  'virtual-server': '가상서버 사용률',
  pod: '파드 사용률',
}

export const KIND_ORDER: ResourceUsageKind[] = ['node', 'virtual-server', 'pod']

/** 이름 컬럼 헤더 라벨 */
export const KIND_NAME_LABELS: Record<ResourceUsageKind, string> = {
  node: '호스트명',
  'virtual-server': '가상서버명',
  pod: '파드명',
}

/** URL ?tab= 정규화 — 무효·부재는 node(Clarifications) */
export function normalizeKind(value: string | null): ResourceUsageKind {
  if (value === 'virtual-server' || value === 'pod') return value
  return 'node'
}

export function formatUsageText(metric: UsageMetric): string {
  return `${metric.used} / ${metric.total}`
}
