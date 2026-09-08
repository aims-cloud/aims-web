import { useCallback, useMemo, useRef, useState } from 'react'
import { topologyErrorMessage } from '../features/integrated-topology/api/topologyQueries'
import CanvasControls from '../features/integrated-topology/components/CanvasControls'
import CanvasMinimap from '../features/integrated-topology/components/CanvasMinimap'
import CanvasStateMessage, { type CanvasState } from '../features/integrated-topology/components/CanvasStateMessage'
import TopologyCanvas from '../features/integrated-topology/components/TopologyCanvas'
import TopologyDetailPanel from '../features/integrated-topology/components/TopologyDetailPanel'
import TopologyToolbar from '../features/integrated-topology/components/TopologyToolbar'
import { useCanvasViewport } from '../features/integrated-topology/hooks/useCanvasViewport'
import { useDeployZonesQuery } from '../features/integrated-topology/hooks/useDeployZonesQuery'
import { useTopologyDetailQuery } from '../features/integrated-topology/hooks/useTopologyDetailQuery'
import { useTopologyTreeQuery } from '../features/integrated-topology/hooks/useTopologyTreeQuery'
import { buildGraphModel, isTreeEmpty, resourceKey } from '../features/integrated-topology/model/graphModel'
import { layoutGraph } from '../features/integrated-topology/model/layout'
import type { LayerVisibility, Selection } from '../features/integrated-topology/types/topology'

const EMPTY_LAYOUT = { nodes: [], groups: [], edges: [], width: 0, height: 0, layers: {} }

/**
 * 토폴로지 > 통합 토폴로지 (Figma 1:33121·425:77843, specs/024-integrated-topology).
 *
 * - breadcrumb·타이틀은 라우트 handle(menuTree)로 AppLayout이 렌더한다.
 * - 배포영역·토폴로지·상세는 실제 API(023 apiClient). fixture·fallback 없음(FR-031).
 * - 트리 query는 이 페이지에서 1회만 호출하고 레이어 컴포넌트는 props로 받는다.
 * - 컴퓨트/네트워크 토글(visibility)은 로컬 상태이며 tree query 인자에 절대 들어가지 않는다(FR-017).
 * - 줌·팬·선택은 로컬 UI 상태. 재조회 후 선택 노드가 사라지면 선택을 정리한다.
 */
export default function IntegratedTopologyPage() {
  const zonesQuery = useDeployZonesQuery()
  const zonesData = zonesQuery.data
  const zones = useMemo(() => zonesData ?? [], [zonesData])

  // 사용자가 고른 배포영역(없으면 파생 기본값). 초기 선택: 첫 configured=true, 없으면 첫 항목 (TOPOLOGY-API-UI-DIFF-007)
  const [pickedZone, setPickedZone] = useState<string | null>(null)
  const selectedZone = useMemo(() => {
    if (pickedZone !== null && zones.some((z) => z.name === pickedZone)) return pickedZone
    const first = zones.find((z) => z.configured) ?? zones[0]
    return first === undefined ? null : first.name
  }, [zones, pickedZone])
  const zone = zones.find((z) => z.name === selectedZone)
  const zoneConfigured = zone?.configured === true

  const treeQuery = useTopologyTreeQuery(selectedZone, zoneConfigured)
  const tree = treeQuery.data

  const [visibility, setVisibility] = useState<LayerVisibility>({ compute: true, network: true })
  const [rawSelection, setSelection] = useState<Selection | null>(null)

  const graphModel = useMemo(() => (tree === undefined ? null : buildGraphModel(tree, visibility)), [tree, visibility])
  const layout = useMemo(() => (graphModel === null ? EMPTY_LAYOUT : layoutGraph(graphModel)), [graphModel])

  // 재조회·토글 후 선택 노드가 사라지면 선택을 무효로 파생(상세 패널 닫힘) — effect 없이 계산한다
  const selection =
    rawSelection !== null && graphModel !== null && graphModel.selectableIds.has(rawSelection.displayNodeId)
      ? rawSelection
      : null

  const containerRef = useRef<HTMLDivElement>(null)
  const contentSize = useMemo(() => ({ width: layout.width, height: layout.height }), [layout.width, layout.height])
  const canvas = useCanvasViewport(contentSize, containerRef)

  const detailQuery = useTopologyDetailQuery(selection)
  const clearSelection = useCallback(() => setSelection(null), [])
  const resource = selection === null ? undefined : graphModel?.resources.get(resourceKey(selection.kind, selection.resourceId))

  const canvasState: CanvasState | null = (() => {
    if (zonesQuery.isPending) return 'loading'
    if (zonesQuery.isError) return 'error'
    if (zones.length === 0) return 'no-zone'
    if (!zoneConfigured) return 'unconfigured'
    if (treeQuery.isPending) return 'loading'
    if (treeQuery.isError) return 'error'
    if (tree !== undefined && isTreeEmpty(tree)) return 'empty'
    if (!visibility.compute && !visibility.network) return 'no-layer'
    return null
  })()

  const errorMessage = zonesQuery.isError
    ? topologyErrorMessage(zonesQuery.error)
    : treeQuery.isError
      ? topologyErrorMessage(treeQuery.error)
      : undefined
  const retry = zonesQuery.isError ? () => void zonesQuery.refetch() : () => void treeQuery.refetch()

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <TopologyToolbar
        zones={zones}
        selectedZone={selectedZone}
        onZoneChange={(name) => {
          setPickedZone(name)
          setSelection(null)
        }}
        zonesLoading={zonesQuery.isPending}
        zonesError={zonesQuery.isError}
        visibility={visibility}
        onVisibilityChange={setVisibility}
        onRefresh={() => void treeQuery.refetch()}
        isRefreshing={treeQuery.isFetching}
      />
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-md border border-gray-75 bg-white">
        {canvasState !== null ? (
          <CanvasStateMessage state={canvasState} message={canvasState === 'error' ? errorMessage : undefined} onRetry={retry} />
        ) : (
          <>
            <TopologyCanvas
              layout={layout}
              selection={selection}
              onSelect={setSelection}
              viewport={canvas.viewport}
              dragging={canvas.dragging}
              containerRef={containerRef}
              onPointerDown={canvas.onPointerDown}
              onPointerMove={canvas.onPointerMove}
              onPointerUp={canvas.onPointerUp}
              refreshing={treeQuery.isFetching}
            />
            <CanvasControls onZoomIn={canvas.zoomIn} onZoomOut={canvas.zoomOut} onFit={canvas.fit} />
            <CanvasMinimap
              layout={layout}
              viewport={canvas.viewport}
              viewportSize={canvas.viewportSize()}
              onCenterOn={canvas.centerOn}
            />
            {selection !== null && (
              <TopologyDetailPanel
                selection={selection}
                resource={resource}
                detail={detailQuery.data}
                detailPending={detailQuery.isPending && detailQuery.fetchStatus !== 'idle'}
                detailError={detailQuery.error}
                onRetry={() => void detailQuery.refetch()}
                onClose={clearSelection}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}
