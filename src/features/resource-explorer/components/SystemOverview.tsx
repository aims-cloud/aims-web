import { Badge } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { CategoryScope } from '../api/resourceExplorerApi'
import { SYSTEM_TREND_METRICS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useSystemInfoQuery, useSystemSummaryQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber, formatDateTime, formatPerSec, formatUptime } from '../model/explorerFormat'
import iconSystem from '../assets/tree-system.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import MonitoringTab from './MonitoringTab'
import SectionCard from './SectionCard'
import { CardRow } from './CategoryPrimitives'
import { cardIcon, cardValue } from './categoryCardParts'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/** 정보 표 행 — 기존 `FileSystemDetail`·`NodeOverview` 정보 섹션과 같은 2열 구성 */
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3 border-b border-gray-75 py-2.5 last:border-b-0">
      <span className="w-40 shrink-0 text-[13px] font-medium text-gray-600">{label}</span>
      <span className="text-[13px] text-gray-900">{value}</span>
    </div>
  )
}

/**
 * System 개요 탭 — RESOURCE-EXPLORER-UI-DESIGN-023. 카드 7 + 시스템 정보 표 8행.
 *
 * `uptimeSeconds`는 **초**이며 표기 변환은 프론트 책임이다(계약 명시) → `formatUptime`.
 * 노드 정보의 `uptimeDays`와는 다른 필드라 포맷 함수를 공유하지 않는다.
 *
 * **VM에서 이 표와 `vm/info`는 다른 것이다**(계약 명시: "Tumblebug 이 아는 VM 사양·이미지는 vm/info").
 *   여기는 게스트 OS 실측(node_exporter), 저쪽은 Tumblebug 메타데이터 — 화면에서 합치지 않는다.
 */
function OverviewTab({ scope }: { scope: CategoryScope }) {
  const summary = useWidgetQuery(useSystemSummaryQuery(scope, true), explorerErrorMessage)
  const info = useWidgetQuery(useSystemInfoQuery(scope, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data
  const i = info.data
  const unavailable = i?.collectStatus === 'UNAVAILABLE'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <CardRow>
        <MetricCard icon={cardIcon(iconSystem)} label="가동 시간" value={cardValue(formatUptime(s?.uptimeSeconds), pending)} />
        <MetricCard icon={cardIcon(iconSystem)} label="Load 1m" value={cardValue(displayNumber(s?.load1, 2), pending)} />
        <MetricCard icon={cardIcon(iconSystem)} label="Load 5m" value={cardValue(displayNumber(s?.load5, 2), pending)} />
        <MetricCard icon={cardIcon(iconSystem)} label="Load 15m" value={cardValue(displayNumber(s?.load15, 2), pending)} />
        <MetricCard icon={cardIcon(iconSystem)} label="코어 수" value={cardValue(displayNumber(s?.coreCount), pending)} />
        <MetricCard icon={cardIcon(iconSystem)} label="컨텍스트 스위치" value={cardValue(formatPerSec(s?.contextSwitchesPerSec), pending)} />
        <MetricCard icon={cardIcon(iconSystem)} label="인터럽트" value={cardValue(formatPerSec(s?.interruptsPerSec), pending)} />
      </CardRow>
      <SectionCard
        title="시스템 정보"
        headerRight={
          <div className="flex items-center gap-2">
            {/* 계약: node_uname_info·node_os_info 표본이 없으면 UNAVAILABLE */}
            {unavailable && <Badge color="warning">수집 불가</Badge>}
            <StaleBadge status={info.status} />
          </div>
        }
      >
        <div className="px-5 py-2">
          {info.status.isError && !info.status.hasData ? (
            <WidgetError status={info.status} fill />
          ) : (
            <>
              <InfoRow label="호스트명" value={i?.hostname ?? EMPTY_VALUE} />
              <InfoRow label="OS" value={i?.osName ?? EMPTY_VALUE} />
              <InfoRow label="OS 버전" value={i?.osVersion ?? EMPTY_VALUE} />
              <InfoRow label="커널 릴리스" value={i?.kernelRelease ?? EMPTY_VALUE} />
              <InfoRow label="아키텍처" value={i?.architecture ?? EMPTY_VALUE} />
              <InfoRow label="부팅 시각" value={formatDateTime(i?.bootTime)} />
              <InfoRow label="수집 상태" value={i?.collectStatus ?? EMPTY_VALUE} />
              <InfoRow label="마지막 수집" value={formatDateTime(i?.lastCollectedAt)} />
            </>
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface SystemOverviewProps {
  scope: CategoryScope
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
}

/** System 카테고리 화면 — RESOURCE-EXPLORER-API-UI-DIFF-051·052 / DESIGN-023 (노드·VM 공용) */
export default function SystemOverview({ scope, tab, onChangeTab, autoRefresh, onChangeAutoRefresh, refreshTick }: SystemOverviewProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab scope={scope} />
        ) : (
          <MonitoringTab
            mode={{ type: 'interval', scope, category: 'system' }}
            metrics={SYSTEM_TREND_METRICS}
            autoRefresh={autoRefresh}
            onChangeAutoRefresh={onChangeAutoRefresh}
            refreshTick={refreshTick}
          />
        )
      }
    />
  )
}
