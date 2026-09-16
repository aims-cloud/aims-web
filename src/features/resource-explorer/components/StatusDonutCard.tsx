import { useMemo } from 'react'
import { DonutChart } from '@innogrid/ui/charts'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import type { ResourceStatusDistributionViewModel, ResourceStatusKind } from '../types/explorer'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError, WidgetMessage } from './WidgetStateNotice'

interface StatusDonutCardProps {
  title: string
  /** 총계 정의(서버 설명 원문) — 화면이 집계 규칙을 다시 만들지 않는다 */
  caption: string
  /** 서버 집계값 — 클라이언트 재집계 없음 */
  distribution: ResourceStatusDistributionViewModel | undefined
  status: WidgetStatus
}

/** 색은 상태 카드 점·StatusStackBar와 동일 계열(Running 초록·Pending 보라·Stop 회색·Error 빨강) */
const STATUS_STYLE: Record<ResourceStatusKind, { key: string; color: string; label: string }> = {
  RUNNING: { key: 'running', color: '#22c55e', label: 'Running' },
  PENDING: { key: 'pending', color: '#a855f7', label: 'Pending' },
  STOP: { key: 'stop', color: '#9ca3af', label: 'Stop' },
  ERROR: { key: 'error', color: '#ef4444', label: 'Error' },
}

/** 범례 순서는 상태 카드와 동일하게 고정(서버 배열 순서에 좌우되지 않게) */
const ORDER: readonly ResourceStatusKind[] = ['RUNNING', 'PENDING', 'STOP', 'ERROR']

/**
 * 노드 상태 · 가상머신 상태 도넛 (B7·B8, Figma 10:44313 도넛 자리 — innogrid DonutChart).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-040 / RESOURCE-EXPLORER-UI-DESIGN-016: 종전에는 분리 카운트 API가 없다고 보고(DIFF-038)
 *   `root|role/summary`의 노드+가상머신 **합산** 4종으로 도넛 1장만 그렸다. 2026-09-16 재대조에서
 *   `root|role`의 `node-status`·`vm-status` 4 endpoint가 확인되어 Figma 원안대로 2장으로 분리한다.
 * 서버가 내려준 버킷만 그린다 — 누락 상태를 0으로 채워 넣지 않는다(DIFF-009의 "목록 페이지 합산 금지"와 같은 취지).
 */
export default function StatusDonutCard({ title, caption, distribution, status }: StatusDonutCardProps) {
  const buckets = useMemo(() => {
    const map = new Map(distribution?.statusCounts.map((entry) => [entry.status, entry.count]) ?? [])
    return ORDER.filter((kind) => map.has(kind)).map((kind) => ({ kind, count: map.get(kind) ?? null }))
  }, [distribution])

  // 차트 props는 값이 같으면 같은 참조를 유지한다(ECharts setOption 재실행 방지)
  const signature = buckets.map((bucket) => `${bucket.kind}:${bucket.count ?? '-'}`).join('|')
  const data = useMemo<Record<string, number>>(
    () => Object.fromEntries(buckets.map((bucket) => [STATUS_STYLE[bucket.kind].key, bucket.count ?? 0])),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- signature가 buckets 내용을 대표한다(참조 안정성 목적)
    [signature],
  )
  const dataConfig = useMemo<Record<string, { label?: string; color?: string }>>(
    () => Object.fromEntries(buckets.map((bucket) => [STATUS_STYLE[bucket.kind].key, { color: STATUS_STYLE[bucket.kind].color, label: STATUS_STYLE[bucket.kind].label }])),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 위와 동일
    [signature],
  )

  const total = distribution?.totalCount ?? null
  const titleOption = useMemo(() => ({ text: String(total ?? 0), subtext: '전체' }), [total])
  const hasAny = buckets.some((bucket) => bucket.count !== null)

  return (
    <SectionCard title={title} headerRight={<StaleBadge status={status} />}>
      <div className="flex flex-col p-5">
        <div className="flex h-[220px] flex-col">
        {status.isError && !status.hasData ? (
          <WidgetError status={status} fill />
        ) : status.isPending ? (
          <WidgetMessage>불러오는 중</WidgetMessage>
        ) : !hasAny || total === null || total === 0 ? (
          <WidgetMessage>집계된 자원이 없습니다</WidgetMessage>
        ) : (
          <DonutChart data={data} dataConfig={dataConfig} titleOption={titleOption} legendPosition="right" />
        )}
        </div>
        {/* 총계 정의는 서버 설명 그대로 — 노드 도넛과 역할 요약 카드(합산)의 값이 달라 보일 수 있어 집계 대상을 밝힌다 */}
        <p className="pt-2 text-xs text-gray-500">{caption}</p>
      </div>
    </SectionCard>
  )
}
