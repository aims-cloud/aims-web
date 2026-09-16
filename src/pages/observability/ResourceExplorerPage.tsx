import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import AlarmHistoryPanel from '../../features/alarm/components/AlarmHistoryPanel'
import AlarmPolicyPanel from '../../features/alarm/components/AlarmPolicyPanel'
import ContextHeader from '../../features/resource-explorer/components/ContextHeader'
import CpuOverview from '../../features/resource-explorer/components/CpuOverview'
import ExplorerTabs from '../../features/resource-explorer/components/ExplorerTabs'
import ExplorerTreePanel from '../../features/resource-explorer/components/ExplorerTreePanel'
import FileSystemDetail from '../../features/resource-explorer/components/FileSystemDetail'
import FileSystemOverview from '../../features/resource-explorer/components/FileSystemOverview'
import GpuDetail from '../../features/resource-explorer/components/GpuDetail'
import GpuHealthPanels from '../../features/resource-explorer/components/GpuHealthPanels'
import GpuOverview from '../../features/resource-explorer/components/GpuOverview'
import GroupRootNotice from '../../features/resource-explorer/components/GroupRootNotice'
import InfraOverview from '../../features/resource-explorer/components/InfraOverview'
import MonitoringTab from '../../features/resource-explorer/components/MonitoringTab'
import NamespaceOverview from '../../features/resource-explorer/components/NamespaceOverview'
import NodeGroupOverview from '../../features/resource-explorer/components/NodeGroupOverview'
import NodeGroupVmOverview from '../../features/resource-explorer/components/NodeGroupVmOverview'
import NodeOverview from '../../features/resource-explorer/components/NodeOverview'
import RoleOverview from '../../features/resource-explorer/components/RoleOverview'
import UnsupportedNotice from '../../features/resource-explorer/components/UnsupportedNotice'
import VmOverview from '../../features/resource-explorer/components/VmOverview'
import {
  AUTO_REFRESH_INTERVAL_MS,
  MEMORY_TREND_METRICS,
  NETWORK_TREND_METRICS,
  VM_CPU_TREND_METRICS,
  VM_MEMORY_TREND_METRICS,
  VM_NETWORK_TREND_METRICS,
  explorerErrorMessage,
  selectionKeyPrefix,
} from '../../features/resource-explorer/api/resourceExplorerQueries'
import { useTreeQuery } from '../../features/resource-explorer/hooks/useResourceExplorerQueries'
import {
  ancestorChain,
  defaultTabFor,
  headerPathFor,
  indexTree,
  isExplorerTab,
  isVmCpuCategory,
  resolveSelection,
  tabsFor,
  type ExplorerSelection,
  type ExplorerTab,
} from '../../features/resource-explorer/model/explorerSelection'
import type { ExplorerTreeItem, HealthCardKind, OpenPanel } from '../../features/resource-explorer/types/explorer'
import EmptyTabContent from '../../shared/components/EmptyTabContent'
import { useWidgetQuery } from '../../shared/hooks/useWidgetQuery'

/** 카드 kind → 패널 kind. 'ecc'는 XID 패널로 연다(009 spec Clarifications Q1 — 소거법 확정). */
function panelKindOf(kind: HealthCardKind): NonNullable<OpenPanel>['kind'] {
  if (kind === 'ecc') return 'xid'
  return kind
}

const NODE_PARAM = 'node'
const TAB_PARAM = 'tab'

/** 사이드패널 상태 — 어느 노드의 GPU 패널인지 함께 보관(선택 전환 시 닫힘) */
type OpenGpuPanel = { nodeId: string; panel: NonNullable<OpenPanel> } | null

/**
 * 자원 탐색기 (Figma 10:44081 + 009 확장 10:46611·10:77078 + 10:47347, specs/008 Phase 2·3).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-001: 트리·모든 화면이 실서버 조회(Query 캐시 단일 출처). fixture fallback 없음(Phase 3에서 009 fixture 삭제).
 * RESOURCE-EXPLORER-API-UI-DIFF-005: 선택·탭은 URL `?node={treeId}&tab={tab}`에 반영·복원(FR-040). 파라미터 없음 → 트리 루트.
 *   URL의 node가 트리에 없으면(삭제·권한 밖) 안내 후 루트로 교체. 탭이 대상 kind에 없으면 기본 탭으로 교체.
 * RESOURCE-EXPLORER-API-UI-DIFF-020: 자동 갱신 = 60초 타이머 1개(Clarify) → 현재 선택 자원 key prefix만 `invalidateQueries(active)`
 *   + 모니터링 탭의 상대 기간 재계산(refreshTick). hidden 탭 tick 생략, OFF·언마운트 정리, 선택·탭 변경 시 재시작.
 * RESOURCE-EXPLORER-UI-DESIGN-001·014: 미지원 3종(식별자 미제공 / 구현 전 501 / API 없음)을 서로 다른 문구로 구분, 가짜 데이터 없음.
 * RESOURCE-EXPLORER-API-UI-DIFF-031: 가상머신 계열 식별자는 트리 필드 제공 전제.
 */
export default function ResourceExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const treeQuery = useTreeQuery()
  const tree = useWidgetQuery(treeQuery, explorerErrorMessage)
  const items = tree.data
  const index = useMemo(() => indexTree(items ?? []), [items])
  const rootId = useMemo(() => items?.find((item) => item.type === 'ROOT')?.id ?? items?.[0]?.id ?? null, [items])

  const requestedNode = searchParams.get(NODE_PARAM)
  const requestedTab = searchParams.get(TAB_PARAM)
  const selectedId = requestedNode !== null && index.has(requestedNode) ? requestedNode : rootId
  const missingNode = items !== undefined && requestedNode !== null && !index.has(requestedNode)
  // 미존재 node 안내는 URL이 루트로 교체된 뒤에도 유지되어야 하므로(FR-040) 별도 상태로 고정하고, 다음 사용자 선택에서 지운다.
  const [missingNotice, setMissingNotice] = useState(false)
  if (missingNode && !missingNotice) setMissingNotice(true)
  const selection: ExplorerSelection | null = selectedId === null ? null : resolveSelection(selectedId, index)
  // 타이머 deps 안정화 — selection 객체 대신 invalidate prefix 문자열 키를 사용(매 렌더 재생성 방지)
  const prefixKey = JSON.stringify(selection === null ? null : selectionKeyPrefix(selection))

  const tabs = selection === null ? [] : tabsFor(selection)
  const tab: ExplorerTab | null =
    selection === null ? null : isExplorerTab(requestedTab) && tabs.includes(requestedTab) ? requestedTab : defaultTabFor(selection)

  const updateUrl = useCallback(
    (nodeId: string | null, nextTab: ExplorerTab | null, replace: boolean) => {
      const params = new URLSearchParams()
      if (nodeId !== null) params.set(NODE_PARAM, nodeId)
      if (nextTab !== null) params.set(TAB_PARAM, nextTab)
      setSearchParams(params, { replace })
    },
    [setSearchParams],
  )

  // URL 정리(replace) — 미존재 node → 루트, 미지원 tab → 기본 탭
  useEffect(() => {
    if (items === undefined || selectedId === null) return
    const desiredNode = missingNode ? selectedId : requestedNode
    const desiredTab = tab
    if (desiredNode !== requestedNode || desiredTab !== (isExplorerTab(requestedTab) ? requestedTab : null)) {
      updateUrl(desiredNode, desiredTab, true)
    }
  }, [items, selectedId, missingNode, requestedNode, requestedTab, tab, updateUrl])

  // 트리 펼침(제어) — 선택 노드의 조상은 항상 펼친다(URL 복원·목록 링크 이동). 파생 상태는 렌더 중 조정한다.
  const [expandedIds, setExpandedIds] = useState<string[]>([])
  const selectedAncestors = useMemo(() => {
    if (selectedId === null) return []
    const item = index.get(selectedId)
    return item === undefined ? [] : ancestorChain(item, index).map((entry) => entry.id)
  }, [selectedId, index])
  // 조상 펼침은 "선택이 바뀐 시점"에만 적용한다 — 매 렌더 보정하면 사용자가 접은 조상이 즉시 다시 펼쳐져 접기가 불가능해진다.
  const [expandedForSelection, setExpandedForSelection] = useState<string | null>(null)
  if (items !== undefined && expandedForSelection !== selectedId) {
    setExpandedForSelection(selectedId)
    if (selectedAncestors.some((id) => !expandedIds.includes(id))) {
      const base = expandedIds.length === 0 ? items.filter((entry) => !entry.leaf).map((entry) => entry.id) : expandedIds
      setExpandedIds(Array.from(new Set([...base, ...selectedAncestors])))
    }
  }

  const [openPanel, setOpenPanel] = useState<OpenGpuPanel>(null)
  // 선택 자원이 바뀌면(URL 복원·뒤로가기 포함) 다른 노드의 GPU 패널이 남지 않게 닫는다 — 파생 상태는 렌더 중 조정
  if (openPanel !== null && (selection === null || !('nodeId' in selection) || selection.nodeId !== openPanel.nodeId)) setOpenPanel(null)
  const handleSelect = useCallback(
    (id: string) => {
      const next = resolveSelection(id, index)
      updateUrl(id, next === null ? null : defaultTabFor(next), false)
      // 트리 선택 변경 시 열린 패널을 닫는다(009 FR-012). 미존재 node 안내도 지운다.
      setOpenPanel(null)
      setMissingNotice(false)
    },
    [index, updateUrl, setMissingNotice],
  )
  const handleChangeTab = useCallback((next: ExplorerTab) => updateUrl(selectedId, next, true), [selectedId, updateUrl])

  // 자동 갱신 — 60초 페이지 타이머 1개
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [refreshTick, setRefreshTick] = useState(0)
  const isMonitoringTab = tab === 'monitoring'
  const refreshCurrent = useCallback(() => {
    // monitoring tab: tick only (relative range -> new key -> refetch). invalidate would duplicate the metric requests per tick;
    // a custom fixed range is historical and is not re-requested by the timer (manual refresh button handles it).
    if (!isMonitoringTab) {
      const prefix: unknown = JSON.parse(prefixKey)
      if (Array.isArray(prefix)) void queryClient.invalidateQueries({ queryKey: prefix, refetchType: 'active' })
    }
    setRefreshTick((tick) => tick + 1)
  }, [isMonitoringTab, prefixKey, queryClient])
  useEffect(() => {
    if (!autoRefresh) return
    const id = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return
      refreshCurrent()
    }, AUTO_REFRESH_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [autoRefresh, refreshCurrent])

  const selectedItem = selectedId === null ? undefined : index.get(selectedId)
  const headerTitle = selectedItem?.name ?? ''
  const headerPath = selectedId === null ? [] : headerPathFor(selectedId, index)

  return (
    <div className="relative flex h-full gap-4 overflow-hidden px-6 pb-6">
      <div className="shrink-0">
        <ExplorerTreePanel
          items={items}
          status={tree.status}
          selectedId={selectedId}
          expandedIds={expandedIds}
          onChangeExpanded={setExpandedIds}
          onSelect={handleSelect}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col overflow-clip rounded-md border border-gray-75 bg-white">
        {missingNotice && (
          <div className="border-b border-gray-50 bg-gray-10 px-4 py-2 text-[13px] font-medium text-gray-600" role="status">
            선택한 자원을 찾을 수 없습니다. 전체 자원으로 이동했습니다.
          </div>
        )}
        {selection !== null && (
          <>
            <ContextHeader title={headerTitle} path={headerPath} monitoringStatus={selectedItem?.monitoringStatus} />
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <ExplorerContent
                selection={selection}
                selectedId={selectedId ?? ''}
                tab={tab}
                onChangeTab={handleChangeTab}
                treeItems={items ?? []}
                onSelectTreeId={handleSelect}
                autoRefresh={autoRefresh}
                onChangeAutoRefresh={setAutoRefresh}
                refreshTick={refreshTick}
                onOpenPanel={(nodeId, kind, scope) => setOpenPanel({ nodeId, panel: { kind: panelKindOf(kind), scope } })}
                onNavigate={navigate}
              />
            </div>
          </>
        )}
        {selection === null && tree.status.isPending && <EmptyTabContent message="자원 트리를 불러오는 중입니다." />}
      </div>
      {openPanel !== null && <GpuHealthPanels nodeId={openPanel.nodeId} panel={openPanel.panel} onClose={() => setOpenPanel(null)} />}
    </div>
  )
}

interface ExplorerContentProps {
  selection: ExplorerSelection
  selectedId: string
  tab: ExplorerTab | null
  onChangeTab: (tab: ExplorerTab) => void
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
  onOpenPanel: (nodeId: string, kind: HealthCardKind, scope: NonNullable<OpenPanel>['scope']) => void
  onNavigate: (path: string) => void
}

/** 선택 대상 유형별 우측 콘텐츠 분기 */
function ExplorerContent({
  selection,
  selectedId,
  tab,
  onChangeTab,
  treeItems,
  onSelectTreeId,
  autoRefresh,
  onChangeAutoRefresh,
  refreshTick,
  onOpenPanel,
  onNavigate,
}: ExplorerContentProps) {
  const monitoring = { autoRefresh, onChangeAutoRefresh, refreshTick }
  switch (selection.kind) {
    case 'root':
      return <RoleOverview variant="root" roleName={null} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
    case 'role':
      return <RoleOverview variant="role" roleName={selection.roleName} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
    case 'physicalRoot':
    case 'vmRoot':
      // RESOURCE-EXPLORER-UI-DESIGN-012
      return <GroupRootNotice variant={selection.kind} roleName={selection.roleName} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
    case 'mdc':
      return (
        <>
          <NodeGroupOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
          {/* RESOURCE-EXPLORER-API-UI-DIFF-025·RESOURCE-EXPLORER-API-UI-DIFF-026: 정책 생성·편집·복제·삭제(FR-027 표시만)와 알람 확인(FR-023 no-op)은
              010 패널 재사용으로 실동작 — 라우팅은 010 페이지, 확인은 010 모달·공통 토스트. 008은 알람 API를 직접 호출하지 않는다. */}
          {tab === 'alarm' && (
            <div className="px-5 pb-5">
              <AlarmPolicyPanel
                scope={{ roleName: selection.roleName, areaId: selection.mdcId }}
                onNavigateCreate={() => onNavigate('/observability/alarm/policy/create')}
                onNavigateEdit={(policyId) => onNavigate(`/observability/alarm/policy/${policyId}/edit`)}
                onNavigateDuplicated={(newPolicyId) => onNavigate(`/observability/alarm/policy/${newPolicyId}/edit?from=duplicate`)}
                onNavigateDetail={(policyId) => onNavigate(`/observability/alarm/policy/${policyId}`)}
              />
            </div>
          )}
        </>
      )
    case 'physicalHost':
      return <NodeOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} treeId={selectedId} onNavigate={onNavigate} />
    case 'nodeCategory':
      if (selection.category === 'cpu') {
        return <CpuOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
      }
      if (selection.category === 'fileSystem') {
        return <FileSystemOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} treeItems={treeItems} onSelectTreeId={onSelectTreeId} {...monitoring} />
      }
      if (selection.category === 'gpu') {
        return (
          <GpuOverview
            selection={selection}
            tab={tab ?? 'overview'}
            onChangeTab={onChangeTab}
            treeItems={treeItems}
            onSelectTreeId={onSelectTreeId}
            onOpenPanel={(kind) => onOpenPanel(selection.nodeId, kind, { type: 'category' })}
            {...monitoring}
          />
        )
      }
      // RESOURCE-EXPLORER-UI-DESIGN-008: Memory·Network 카테고리 — 요약 API 없음 → 모니터링 탭만(from/to/step)
      return (
        <ExplorerTabs
          tabs={['monitoring']}
          value="monitoring"
          onChange={onChangeTab}
          render={() => (
            <MonitoringTab
              mode={{ type: 'fromTo', target: { kind: selection.category === 'memory' ? 'memory' : 'network', nodeId: selection.nodeId } }}
              metrics={selection.category === 'memory' ? MEMORY_TREND_METRICS : NETWORK_TREND_METRICS}
              {...monitoring}
            />
          )}
        />
      )
    case 'fsMount':
      return <FileSystemDetail selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
    case 'gpuDevice':
      return (
        <GpuDetail
          selection={selection}
          tab={tab ?? 'overview'}
          onChangeTab={onChangeTab}
          onOpenPanel={(kind) => onOpenPanel(selection.nodeId, kind, { type: 'instance', gpuId: selection.gpuId })}
          {...monitoring}
        />
      )
    // ── 가상머신 계열 (DESIGN-002~005) ──
    case 'namespace':
      return <NamespaceOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
    case 'infra':
      return <InfraOverview selection={selection} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
    case 'nodeGroup':
      return <NodeGroupVmOverview selection={selection} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
    case 'vm':
      return (
        <ExplorerTabs
          tabs={['overview', 'monitoring', 'alarm']}
          value={tab ?? 'overview'}
          onChange={onChangeTab}
          render={(active) => {
            if (active === 'overview') return <VmOverview selection={selection} />
            if (active === 'alarm') {
              // RESOURCE-EXPLORER-UI-DESIGN-017 · RESOURCE-EXPLORER-API-UI-DIFF-041: 알람 스코프 resourceType=vm(계약 enum node|vm|gpu).
              // resourceId는 **트리 resourceId 원형**(`TB:ns/infra/vm`)이라야 매칭된다 — vm/* API의 nodeId(순수 id)와 다른 값이다(api-contract §13).
              return (
                <div className="p-5">
                  <AlarmHistoryPanel scope={{ roleName: selection.roleName, resourceType: 'vm', resourceId: selection.vmResourceId ?? selection.vmId }} />
                </div>
              )
            }
            // VM 루트 모니터링 = vm/metrics/trend 6종은 개요 요약과 공용 → 모니터링 탭은 CPU 9종(interval)
            return <MonitoringTab mode={{ type: 'interval', scope: selection, category: 'cpu' }} metrics={VM_CPU_TREND_METRICS} {...monitoring} />
          }}
        />
      )
    case 'vmCategory':
      // RESOURCE-EXPLORER-UI-DESIGN-015 · RESOURCE-EXPLORER-API-UI-DIFF-039: CPU는 개요(요약 4 + 목록) + 모니터링,
      //   Memory·Network는 요약 API가 없어 모니터링만(DESIGN-008). CPU 화면은 노드 CPU와 같은 컴포넌트를 스코프로 분기해 재사용한다.
      if (isVmCpuCategory(selection)) {
        return <CpuOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
      }
      return (
        <ExplorerTabs
          tabs={['monitoring']}
          value="monitoring"
          onChange={onChangeTab}
          render={() => (
            <MonitoringTab
              mode={{ type: 'interval', scope: selection, category: selection.category }}
              metrics={selection.category === 'memory' ? VM_MEMORY_TREND_METRICS : VM_NETWORK_TREND_METRICS}
              {...monitoring}
            />
          )}
        />
      )
    case 'vmGpu':
      // RESOURCE-EXPLORER-API-UI-DIFF-030·044 · DESIGN-014: vm GPU **8 operation**(6종 아님) — 문서 "구현 전(501)",
      //   실측 403(빈 본문) = 이 서버의 미매핑 라우트 응답(UnsupportedNotice 주석의 대조 실험). 요청 0건, 표시용 데이터 금지.
      return (
        <UnsupportedNotice
          kind="not-implemented"
          detail={selection.treeType === 'GPU_GROUP' ? 'vm/gpu/summary·instances·metrics/trend' : 'vm/gpu/instances/{id}/summary·allocation·info·metrics/trend'}
        />
      )
    default:
      return <UnsupportedNotice kind={selection.reason} detail={`트리 type: ${selection.treeType}`} />
  }
}
