import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useBlocker, useParams } from 'react-router-dom'
import { AlertDialog } from '@innogrid/ui'
import EdgeInfoModal from '../features/virtual-server-group/components/EdgeInfoModal'
import NetworkMapCanvas from '../features/virtual-server-group/components/NetworkMapCanvas'
import NetworkMapContextMenu, {
  type ContextMenuState,
} from '../features/virtual-server-group/components/NetworkMapContextMenu'
import NetworkMapToolbar from '../features/virtual-server-group/components/NetworkMapToolbar'
import { useNetworkMapDraft } from '../features/virtual-server-group/hooks/useNetworkMapDraft'
import { newEdgeSeed } from '../features/virtual-server-group/model/edgeForm'
import {
  selectGroup,
  selectGroupEdges,
  selectMembers,
  selectNodes,
} from '../features/virtual-server-group/model/virtualServerGroupSelectors'
import {
  fixtureVirtualServerGroupRepository,
  nextEdgeId,
} from '../features/virtual-server-group/repository/fixtureVirtualServerGroupRepository'
import type { VirtualServerGroupRepository } from '../features/virtual-server-group/repository/virtualServerGroupRepository'
import type { NetworkMapEdge } from '../features/virtual-server-group/types/virtualServerGroup'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(contracts §4). */
const virtualServerGroupRepository: VirtualServerGroupRepository = fixtureVirtualServerGroupRepository

const BASE_PATH = '/topology/virtual-server-group'
/** Figma 15:183542 캔버스 카드 높이 */
const CANVAS_MIN_HEIGHT = 838

interface EdgeModalState {
  edge: NetworkMapEdge
  isNew: boolean
}

/**
 * 가상서버 네트워크 맵 (Figma 15:183542·15:183754, specs/022 US4·US5).
 * 편집은 useNetworkMapDraft에서 진행하고 저장 버튼에서만 repository에 반영한다(FR-042).
 * 실제 네트워크·가상서버 상태는 변경하지 않는다(FR-007).
 */
export default function VirtualServerNetworkMapPage() {
  const { groupId = '' } = useParams()
  const snapshot = useSyncExternalStore(
    virtualServerGroupRepository.subscribe,
    virtualServerGroupRepository.getSnapshot,
  )
  const group = selectGroup(snapshot, groupId)

  const saved = useMemo(
    () => ({ nodes: selectNodes(snapshot, groupId), edges: selectGroupEdges(snapshot, groupId) }),
    [snapshot, groupId],
  )
  const { draft, dirty, removeEdge, upsertEdge, reset, markSaved } = useNetworkMapDraft(saved)

  const members = useMemo(() => selectMembers(snapshot, groupId), [snapshot, groupId])
  const nodeLabels = useMemo(
    () => Object.fromEntries(members.map((server) => [server.id, server.name])),
    [members],
  )
  const serverById = useMemo(() => new Map(members.map((server) => [server.id, server])), [members])

  const [connectMode, setConnectMode] = useState(false)
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [edgeModal, setEdgeModal] = useState<EdgeModalState | null>(null)
  const [infoDialog, setInfoDialog] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    if (!savedNotice) return
    const timer = window.setTimeout(() => setSavedNotice(false), 3000)
    return () => window.clearTimeout(timer)
  }, [savedNotice])

  // 미저장 변경이 있으면 라우트 이탈을 막고 폐기 확인을 요청한다(FR-044).
  const blocker = useBlocker(dirty)

  if (group === undefined) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 가상서버 그룹입니다.</p>
        <Link to={BASE_PATH} className="text-[13px] text-status-positive underline">
          목록으로 이동
        </Link>
      </div>
    )
  }

  const highlightedEdgeId = contextMenu?.kind === 'edge' ? contextMenu.id : null

  const handleConnect = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) {
      setInfoDialog('자기 자신과는 연결할 수 없습니다.')
      return
    }
    // 같은 방향 간선이 있으면 새로 만들지 않고 기존 간선의 연결 정보를 연다(FR-045).
    const existing = draft.edges.find((edge) => edge.sourceId === sourceId && edge.targetId === targetId)
    if (existing !== undefined) {
      setEdgeModal({ edge: existing, isNew: false })
      return
    }
    setEdgeModal({ edge: newEdgeSeed(nextEdgeId(), group.id, sourceId, targetId), isNew: true })
  }

  const handleSave = () => {
    virtualServerGroupRepository.saveNetworkMap(group.id, draft)
    markSaved()
    setSavedNotice(true)
  }

  const edgeModalSource = edgeModal === null ? undefined : serverById.get(edgeModal.edge.sourceId)
  const edgeModalTarget = edgeModal === null ? undefined : serverById.get(edgeModal.edge.targetId)

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <NetworkMapToolbar
        connectMode={connectMode}
        onConnectModeChange={setConnectMode}
        dirty={dirty}
        onCancel={reset}
        onSave={handleSave}
        savedNotice={savedNotice}
      />
      <div className="relative shrink-0 overflow-auto rounded-md border border-gray-75 bg-white">
        <NetworkMapCanvas
          nodes={draft.nodes}
          nodeLabels={nodeLabels}
          edges={draft.edges}
          connectMode={connectMode}
          highlightedEdgeId={highlightedEdgeId}
          minHeight={CANVAS_MIN_HEIGHT}
          onNodeContextMenu={(id, x, y) => setContextMenu({ kind: 'node', id, x, y })}
          onEdgeContextMenu={(id, x, y) => setContextMenu({ kind: 'edge', id, x, y })}
          onConnect={handleConnect}
        />
        <NetworkMapContextMenu
          menu={contextMenu}
          onClose={() => setContextMenu(null)}
          onEditNode={() => {
            // 후속 폼은 디자인 미확정 — 임의 구현하지 않는다(spec Clarification Q3).
            setInfoDialog('가상서버 노드 수정은 디자인 확정 후 제공됩니다.')
          }}
          onEditEdge={(edgeId) => {
            const edge = draft.edges.find((item) => item.id === edgeId)
            if (edge !== undefined) setEdgeModal({ edge, isNew: false })
          }}
          onDeleteEdge={(edgeId) => removeEdge(edgeId)}
        />
      </div>

      {edgeModal !== null && edgeModalSource !== undefined && edgeModalTarget !== undefined && (
        <EdgeInfoModal
          edge={edgeModal.edge}
          sourceName={edgeModalSource.name}
          targetName={edgeModalTarget.name}
          sourceIps={edgeModalSource.ipAddresses}
          targetIps={edgeModalTarget.ipAddresses}
          onSubmit={(edge) => {
            upsertEdge(edge)
            setEdgeModal(null)
          }}
          onClose={() => setEdgeModal(null)}
        />
      )}

      {infoDialog !== null && (
        <AlertDialog
          isOpen
          type="info"
          title="안내"
          confirmButtonText="확인"
          onClickClose={() => setInfoDialog(null)}
          onClickConfirm={() => setInfoDialog(null)}
        >
          {infoDialog}
        </AlertDialog>
      )}

      {blocker.state === 'blocked' && (
        <AlertDialog
          isOpen
          type="error"
          title="변경 사항 폐기"
          confirmButtonText="나가기"
          cancelButtonText="계속 편집"
          onClickClose={() => blocker.reset()}
          onClickConfirm={() => blocker.proceed()}
        >
          저장하지 않은 네트워크 맵 변경 사항이 있습니다. 나가면 변경 사항이 사라집니다.
        </AlertDialog>
      )}
    </div>
  )
}
