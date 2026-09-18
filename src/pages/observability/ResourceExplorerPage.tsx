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
import GpuDetail from '../../features/resource-explorer/components/GpuDetail'
import FileSystemOverview from '../../features/resource-explorer/components/FileSystemOverview'
import GpuHealthPanels from '../../features/resource-explorer/components/GpuHealthPanels'
import GpuOverview from '../../features/resource-explorer/components/GpuOverview'
import InfraOverview from '../../features/resource-explorer/components/InfraOverview'
import MonitoringTab from '../../features/resource-explorer/components/MonitoringTab'
import NamespaceOverview from '../../features/resource-explorer/components/NamespaceOverview'
import NodeGroupOverview from '../../features/resource-explorer/components/NodeGroupOverview'
import NodeGroupVmOverview from '../../features/resource-explorer/components/NodeGroupVmOverview'
import NodeOverview from '../../features/resource-explorer/components/NodeOverview'
import RoleOverview from '../../features/resource-explorer/components/RoleOverview'
import UnsupportedNotice from '../../features/resource-explorer/components/UnsupportedNotice'
import DiskIoOverview from '../../features/resource-explorer/components/DiskIoOverview'
import ProcessOverview from '../../features/resource-explorer/components/ProcessOverview'
import ServiceStatusOverview from '../../features/resource-explorer/components/ServiceStatusOverview'
import SwapOverview from '../../features/resource-explorer/components/SwapOverview'
import SystemOverview from '../../features/resource-explorer/components/SystemOverview'
import PhysicalRootOverview from '../../features/resource-explorer/components/PhysicalRootOverview'
import VmRootOverview from '../../features/resource-explorer/components/VmRootOverview'
import VmGpuAggregateOverview from '../../features/resource-explorer/components/VmGpuAggregateOverview'
import { categoryScopeOf } from '../../features/resource-explorer/model/categoryScope'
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
    // RESOURCE-EXPLORER-API-UI-DIFF-056·057 / DESIGN-027·028: 전용 API 3종씩 신설로 ~~DESIGN-012(안내 + 역할 목록 재표시)~~ 폐지.
    //   두 그룹은 `roleName`만으로 식별되므로 query key의 계층 리터럴로 캐시를 분리한다(DESIGN-031).
    case 'physicalRoot':
      return <PhysicalRootOverview roleName={selection.roleName} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
    case 'vmRoot':
      return <VmRootOverview roleName={selection.roleName} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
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
      return (
        <NodeOverview
          selection={selection}
          tab={tab ?? 'overview'}
          onChangeTab={onChangeTab}
          treeId={selectedId}
          onNavigate={onNavigate}
          treeItems={treeItems}
          onSelectTreeId={onSelectTreeId}
        />
      )
    case 'nodeCategory': {
      // RESOURCE-EXPLORER-API-UI-DIFF-051: Disk I/O·Process·Service Status·Swap·System 5종이 신규 지원됐다.
      //   종전의 if/else + catch-all 구조는 유니온을 넓힐 때 새 카테고리를 **조용히 Memory·Network 차트로 오염**시켰다.
      //   exhaustive `switch` + `never`로 바꿔 다음 확장을 **컴파일 타임에** 잡는다(api-query-contract §11-2-1).
      const categoryScope = categoryScopeOf(selection)
      if (categoryScope === null) return <UnsupportedNotice kind="missing-identifier" detail={`트리 type: ${selection.category}`} />
      switch (selection.category) {
        case 'cpu':
          return <CpuOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'file-system':
          return (
            <FileSystemOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} treeItems={treeItems} onSelectTreeId={onSelectTreeId} {...monitoring} />
          )
        case 'gpu':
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
        case 'disk-io':
          return <DiskIoOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'process':
          return <ProcessOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'service-status':
          return <ServiceStatusOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'swap':
          return <SwapOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'system':
          return <SystemOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        // RESOURCE-EXPLORER-UI-DESIGN-008 유지: Memory·Network만 요약 API가 없어 모니터링 단독
        case 'memory':
        case 'network': {
          const category = selection.category
          return (
            <ExplorerTabs
              tabs={tabsFor(selection)}
              value="monitoring"
              onChange={onChangeTab}
              render={() => (
                <MonitoringTab
                  mode={{ type: 'interval', scope: categoryScope, category }}
                  metrics={category === 'memory' ? MEMORY_TREND_METRICS : NETWORK_TREND_METRICS}
                  {...monitoring}
                />
              )}
            />
          )
        }
        default: {
          // 카테고리를 추가하고 여기를 빼먹으면 **컴파일 오류**로 드러난다
          // 모든 카테고리를 처리했으므로 여기서 selection은 never다 — 카테고리 추가 시 컴파일 오류로 드러난다
          const exhaustive: never = selection
          return <UnsupportedNotice kind="no-api" detail={String(exhaustive)} />
        }
      }
    }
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
    case 'vmCategory': {
      // RESOURCE-EXPLORER-API-UI-DIFF-052: CPU에 이어 Disk I/O·File system·Process·Service Status·Swap·System이 신규 지원됐다
      //   (DIFF-045 "VM 하위 미지원" 판정의 부분 정정). 노드와 응답 schema가 같아 같은 컴포넌트를 쓴다(DIFF-055·DESIGN-020).
      //   탭은 `tabsFor(selection)` 결과를 그대로 따른다 — 종전의 `tabs={['monitoring']}` 하드코딩은 탭 표를 무력화시켰다.
      const categoryScope = categoryScopeOf(selection)
      if (categoryScope === null) return <UnsupportedNotice kind="missing-identifier" detail={`트리 type: ${selection.category}`} />
      switch (selection.category) {
        case 'cpu':
          return <CpuOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'file-system':
          return (
            <FileSystemOverview selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} treeItems={treeItems} onSelectTreeId={onSelectTreeId} {...monitoring} />
          )
        case 'disk-io':
          return <DiskIoOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'process':
          return <ProcessOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'service-status':
          return <ServiceStatusOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'swap':
          return <SwapOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'system':
          return <SystemOverview scope={categoryScope} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
        case 'memory':
        case 'network': {
          const category = selection.category
          return (
            <ExplorerTabs
              tabs={tabsFor(selection)}
              value="monitoring"
              onChange={onChangeTab}
              render={() => (
                <MonitoringTab
                  mode={{ type: 'interval', scope: categoryScope, category }}
                  metrics={category === 'memory' ? VM_MEMORY_TREND_METRICS : VM_NETWORK_TREND_METRICS}
                  {...monitoring}
                />
              )}
            />
          )
        }
        default: {
          // 모든 카테고리를 처리했으므로 여기서 selection은 never다 — 카테고리 추가 시 컴파일 오류로 드러난다
          const exhaustive: never = selection
          return <UnsupportedNotice kind="no-api" detail={String(exhaustive)} />
        }
      }
    }
    case 'vmFsMount':
      // RESOURCE-EXPLORER-UI-DESIGN-026: VM 마운트 — 노드 마운트 화면을 그대로 재사용(신규 컴포넌트 0)
      return <FileSystemDetail selection={selection} tab={tab ?? 'overview'} onChangeTab={onChangeTab} {...monitoring} />
    case 'vmGpu':
      // RESOURCE-EXPLORER-API-UI-DIFF-061 / DESIGN-032: `vm/gpu/**`는 미매핑(403, A-13)이라
      //   GPU 대시보드 집계 API를 차용해 **GPU 그룹**만 화면을 연다(사용자 결정 Q-14 = 옵션 1).
      //   `GPU_DEVICE`는 VM 스코프 개별 조회 API가 없어 종전대로 "구현 전" 안내다.
      if (selection.treeType === 'GPU_GROUP') {
        return (
          <VmGpuAggregateOverview
            scope={{ roleName: selection.roleName, nsId: selection.nsId, infraId: selection.infraId, vmId: selection.vmId }}
            tab={tab ?? 'overview'}
            onChangeTab={onChangeTab}
          />
        )
      }
      return <UnsupportedNotice kind="not-implemented" detail="vm/gpu/instances/{id}/summary·allocation·info·metrics/trend" />
    default:
      return <UnsupportedNotice kind={selection.reason} detail={`트리 type: ${selection.treeType}`} />
  }
}
