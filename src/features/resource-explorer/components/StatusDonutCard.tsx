import { useMemo } from 'react'
import { DonutChart } from '@innogrid/ui/charts'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError, WidgetMessage } from './WidgetStateNotice'

interface StatusDonutCardProps {
  /** 서버 집계값(노드+가상머신 합산 4종) — 클라이언트 재집계 없음 */
  counts: { running: number | null; pending: number | null; stop: number | null; error: number | null } | undefined
  status: WidgetStatus
}

/** 색은 상태 카드 점·StatusStackBar와 동일 계열(Running 초록·Pending 보라·Stop 회색·Error 빨강) */
const DATA_CONFIG = {
  running: { color: '#22c55e', label: 'Running' },
  pending: { color: '#a855f7', label: 'Pending' },
  stop: { color: '#9ca3af', label: 'Stop' },
  error: { color: '#ef4444', label: 'Error' },
}

/**
 * 전체 자원·역할 화면 "자원 상태" 도넛 (RESOURCE-EXPLORER-UI-DESIGN-010 — Figma 10:44313 빈 도넛 자리, innogrid DonutChart).
 * RESOURCE-EXPLORER-API-UI-DIFF-038: `root/summary`·`role/summary` 상태 카운트는 노드+가상머신 **합산**만 제공 → 도넛 1장, 제목에 합산 명시.
 *   노드/가상머신 분리 카운트를 목록 페이지로 계산하지 않는다(DIFF-009). 분리 API 제공 시 2장으로 복원.
 */
export default function StatusDonutCard({ counts, status }: StatusDonutCardProps) {
  const total = counts === undefined ? null : [counts.running, counts.pending, counts.stop, counts.error].reduce<number>((sum, value) => sum + (value ?? 0), 0)
  const hasAny = counts !== undefined && [counts.running, counts.pending, counts.stop, counts.error].some((value) => value !== null)
  // 차트 props는 값이 같으면 같은 참조를 유지한다(ECharts setOption 재실행 방지)
  const running = counts?.running ?? 0
  const pending = counts?.pending ?? 0
  const stop = counts?.stop ?? 0
  const error = counts?.error ?? 0
  const data = useMemo(() => ({ running, pending, stop, error }), [running, pending, stop, error])
  const titleOption = useMemo(() => ({ text: String(total ?? 0), subtext: '전체' }), [total])

  return (
    <SectionCard title="자원 상태 (노드 + 가상머신 합산)" headerRight={<StaleBadge status={status} />}>
      <div className="flex h-[240px] flex-col p-5">
        {status.isError && !status.hasData ? (
          <WidgetError status={status} fill />
        ) : status.isPending ? (
          <WidgetMessage>불러오는 중</WidgetMessage>
        ) : !hasAny || total === null || total === 0 ? (
          <WidgetMessage>집계된 자원이 없습니다</WidgetMessage>
        ) : (
          <DonutChart data={data} dataConfig={DATA_CONFIG} titleOption={titleOption} legendPosition="right" />
        )}
      </div>
    </SectionCard>
  )
}
