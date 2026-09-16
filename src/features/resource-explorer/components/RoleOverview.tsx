import type { ReactNode } from 'react'
import { Skeleton } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import {
  useRoleAreasQuery,
  useRoleStatusDistributionQuery,
  useRoleSummaryQuery,
  useRolesQuery,
  useRootStatusDistributionQuery,
  useRootSummaryQuery,
} from '../hooks/useResourceExplorerQueries'
import { displayNumber } from '../model/explorerFormat'
import type { ExplorerTreeItem } from '../types/explorer'
import iconError from '../assets/card-error.svg'
import iconMember from '../assets/card-member.svg'
import iconNodeCube from '../assets/card-node-cube.svg'
import iconPending from '../assets/card-pending.svg'
import iconRunning from '../assets/card-running.svg'
import iconStop from '../assets/card-stop.svg'
import iconVm from '../assets/card-vm.svg'
import iconZone from '../assets/card-zone.svg'
import AreaListSection from './AreaListSection'
import MetricCard from './MetricCard'
import StatusDonutCard from './StatusDonutCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

const icon = (src: string) => <img src={src} alt="" className="size-5" />

interface RoleOverviewProps {
  /** root = 전체 자원(B1·B2), role = 역할(B5·B6) */
  variant: 'root' | 'role'
  roleName: string | null
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

function cardValue(value: number | null, pending: boolean): ReactNode {
  return pending ? <Skeleton width={64} height={39} borderRadius={4} /> : displayNumber(value)
}

/**
 * 역할 화면 (Figma 10:44313) · 전체 자원 화면 — 탭 없음(FR-009).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-006: "전체 자원" 루트(FR-029 빈 상태) ↔ `root/summary`·`root/roles` → 역할 레이아웃 재사용
 *   (카드 8: 역할 수·MDC 수·노드 수·가상머신 수·Running·Error·Pending·Stop + "역할" 목록).
 * RESOURCE-EXPLORER-API-UI-DIFF-007: 역할 카드 "배포영역 수" 1장 ↔ `mdcCount`·`namespaceCount` → 합산하지 않고 2장으로 분리(9장).
 * RESOURCE-EXPLORER-API-UI-DIFF-008: "배포영역" 섹션 → `role/{roleName}/areas` 자원 영역 목록(스택바).
 * RESOURCE-EXPLORER-API-UI-DIFF-040 / RESOURCE-EXPLORER-UI-DESIGN-016: "노드 상태"·"가상머신 상태" 도넛 2장 = root|role 의
 *   node-status·vm-status 분리 endpoint. (종전 DIFF-009·038의 "합산 도넛 1장"은 분리 API 부재 오판정 — 2026-09-16 정정.)
 *   목록 페이지 값으로 상태를 합산하지 않는다는 원칙은 그대로 유지한다.
 */
export default function RoleOverview({ variant, roleName, treeItems, onSelectTreeId }: RoleOverviewProps) {
  const isRoot = variant === 'root'
  const listState = useListQueryState(isRoot ? SORT_FIELDS.roles : SORT_FIELDS.areas)

  const rootSummary = useWidgetQuery(useRootSummaryQuery(isRoot), explorerErrorMessage)
  const roleSummary = useWidgetQuery(useRoleSummaryQuery(roleName, !isRoot), explorerErrorMessage)
  const roles = useWidgetQuery(useRolesQuery(listState.list, isRoot), explorerErrorMessage)
  const areas = useWidgetQuery(useRoleAreasQuery(roleName, listState.list, !isRoot), explorerErrorMessage)
  // DESIGN-016: 도넛은 요약 카드와 별도 쿼리 — 카드별 독립 로딩·오류·재시도
  const rootNodeStatus = useWidgetQuery(useRootStatusDistributionQuery('node', isRoot), explorerErrorMessage)
  const rootVmStatus = useWidgetQuery(useRootStatusDistributionQuery('vm', isRoot), explorerErrorMessage)
  const roleNodeStatus = useWidgetQuery(useRoleStatusDistributionQuery(roleName, 'node', !isRoot), explorerErrorMessage)
  const roleVmStatus = useWidgetQuery(useRoleStatusDistributionQuery(roleName, 'vm', !isRoot), explorerErrorMessage)
  const nodeStatus = isRoot ? rootNodeStatus : roleNodeStatus
  const vmStatus = isRoot ? rootVmStatus : roleVmStatus

  const summaryStatus = isRoot ? rootSummary.status : roleSummary.status
  const pending = summaryStatus.isPending
  const root = rootSummary.data
  const role = roleSummary.data

  // RESOURCE-EXPLORER-API-UI-DIFF-008: areaId ↔ 트리 MDC `mdcId`/`resourceId`, Namespace `resourceId`(실측 `TB:{nsId}`) 매칭
  const resolveAreaTreeId = (areaId: string): string | null =>
    treeItems.find((item) => (item.type === 'MDC' && (item.mdcId === areaId || item.resourceId === areaId)) || (item.type === 'NAMESPACE' && item.resourceId === areaId))?.id ?? null
  const resolveRoleTreeId = (name: string): string | null =>
    treeItems.find((item) => item.type === 'ROLE' && (item.roleName === name || item.resourceId === name))?.id ?? null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <StaleBadge status={summaryStatus} />
      </div>
      <WidgetError status={summaryStatus} />
      {isRoot ? (
        <>
          <div className="flex gap-3">
            <MetricCard icon={icon(iconMember)} label="역할 수" value={cardValue(root?.roleCount ?? null, pending)} />
            <MetricCard icon={icon(iconZone)} label="MDC 수" value={cardValue(root?.mdcCount ?? null, pending)} />
            <MetricCard icon={icon(iconNodeCube)} label="노드 수" value={cardValue(root?.nodeCount ?? null, pending)} />
            <MetricCard icon={icon(iconVm)} label="가상머신 수" value={cardValue(root?.vmCount ?? null, pending)} />
          </div>
          <div className="flex gap-3">
            <MetricCard icon={icon(iconRunning)} label="Running" value={cardValue(root?.runningCount ?? null, pending)} />
            <MetricCard icon={icon(iconPending)} label="Pending" value={cardValue(root?.pendingCount ?? null, pending)} />
            <MetricCard icon={icon(iconStop)} label="Stop" value={cardValue(root?.stopCount ?? null, pending)} />
            <MetricCard icon={icon(iconError)} label="Error" value={cardValue(root?.errorCount ?? null, pending)} />
          </div>
        </>
      ) : (
        <>
          <div className="flex gap-3">
            <MetricCard icon={icon(iconMember)} label="멤버 수" value={cardValue(role?.memberCount ?? null, pending)} />
            <MetricCard icon={icon(iconZone)} label="MDC 수" value={cardValue(role?.mdcCount ?? null, pending)} />
            <MetricCard icon={icon(iconZone)} label="Namespace 수" value={cardValue(role?.namespaceCount ?? null, pending)} />
            <MetricCard icon={icon(iconNodeCube)} label="노드 수" value={cardValue(role?.nodeCount ?? null, pending)} />
            <MetricCard icon={icon(iconVm)} label="가상머신 수" value={cardValue(role?.vmCount ?? null, pending)} />
          </div>
          <div className="flex gap-3">
            <MetricCard icon={icon(iconRunning)} label="Running" value={cardValue(role?.runningCount ?? null, pending)} />
            <MetricCard icon={icon(iconPending)} label="Pending" value={cardValue(role?.pendingCount ?? null, pending)} />
            <MetricCard icon={icon(iconStop)} label="Stop" value={cardValue(role?.stopCount ?? null, pending)} />
            <MetricCard icon={icon(iconError)} label="Error" value={cardValue(role?.errorCount ?? null, pending)} />
          </div>
        </>
      )}
      {/*
        RESOURCE-EXPLORER-UI-DESIGN-016 · RESOURCE-EXPLORER-API-UI-DIFF-040: 노드 상태·가상머신 상태 도넛 2장(Figma 원안 복원).
        종전 DESIGN-010은 분리 카운트 API가 없다는 판단(DIFF-038)으로 합산 도넛 1장이었으나, 2026-09-16 재대조에서
        root|role 의 node-status·vm-status 4종이 확인되어 분리한다. 총계 캡션은 서버 설명 그대로(합산 카드와 값이 다를 수 있음).
      */}
      <div className="flex gap-3">
        <div className="flex-1">
          <StatusDonutCard
            title="노드 상태"
            caption={isRoot ? '총계 = 하이퍼바이저 수(서버 집계)' : '총계 = 물리 호스트 수(서버 집계)'}
            distribution={nodeStatus.data}
            status={nodeStatus.status}
          />
        </div>
        <div className="flex-1">
          <StatusDonutCard
            title="가상머신 상태"
            caption={isRoot ? '총계 = 가상머신 수(서버 집계)' : '총계 = 1세부 가상자원 + Tumblebug VM(서버 집계)'}
            distribution={vmStatus.data}
            status={vmStatus.status}
          />
        </div>
      </div>
      {isRoot ? (
        <AreaListSection
          variant="roles"
          title="역할"
          page={roles.data}
          status={roles.status}
          listState={listState}
          resolveTreeId={(item) => resolveRoleTreeId(item.roleName)}
          onSelectTreeId={onSelectTreeId}
        />
      ) : (
        <AreaListSection
          variant="areas"
          title="자원 영역"
          page={areas.data}
          status={areas.status}
          listState={listState}
          resolveTreeId={(item) => resolveAreaTreeId(item.areaId)}
          onSelectTreeId={onSelectTreeId}
        />
      )}
    </div>
  )
}
