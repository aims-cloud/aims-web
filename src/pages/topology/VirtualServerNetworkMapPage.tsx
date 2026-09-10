import { useMemo, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router-dom'
import { AlertDialog, Button, Loading } from '@innogrid/ui'
import { edgeId } from '../../features/virtual-server-group/api/vsgMapper'
import { GROUP_ID_PATTERN, classifyVsgError, vsgErrorMessage } from '../../features/virtual-server-group/api/vsgQueries'
import EdgeInfoModal from '../../features/virtual-server-group/components/EdgeInfoModal'
import NetworkMapCanvas from '../../features/virtual-server-group/components/NetworkMapCanvas'
import NetworkMapContextMenu, {
  type ContextMenuState,
} from '../../features/virtual-server-group/components/NetworkMapContextMenu'
import NetworkMapToolbar from '../../features/virtual-server-group/components/NetworkMapToolbar'
import { useNetworkMapDraft } from '../../features/virtual-server-group/hooks/useNetworkMapDraft'
import { useSaveNetworkMap } from '../../features/virtual-server-group/hooks/useVsgMutations'
import { useGroupQuery, useNetworkMapQuery } from '../../features/virtual-server-group/hooks/useVsgQueries'
import { newEdgeSeed } from '../../features/virtual-server-group/model/edgeForm'
import type { NetworkMapEdge, NetworkMapState } from '../../features/virtual-server-group/types/virtualServerGroup'

const BASE_PATH = '/topology/virtual-server-group'
/** Figma 15:183542 캔버스 카드 높이 */
const CANVAS_MIN_HEIGHT = 838

interface EdgeModalState {
  edge: NetworkMapEdge
  isNew: boolean
}

function GroupUnavailable({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p className="text-[13px] text-gray-600">{message}</p>
      <Link to={BASE_PATH} className="text-[13px] text-status-positive underline">
        목록으로 이동
      </Link>
    </div>
  )
}

/**
 * 가상서버 네트워크 맵 (Figma 15:183542·15:183754, specs/022 US4·US5, Phase 2 API 연동).
 * 라우트 진입점 — groupId가 바뀌면 key로 편집 컴포넌트를 재마운트해 draft·dirty가 다른 그룹에 남지 않게 한다(T064).
 */
export default function VirtualServerNetworkMapPage() {
  const { groupId = '' } = useParams()
  if (!GROUP_ID_PATTERN.test(groupId)) return <GroupUnavailable message="존재하지 않는 가상서버 그룹입니다." />
  return <NetworkMapEditor key={groupId} groupId={groupId} />
}

/**
 * VSG-API-UI-DIFF-015: 저장 데이터 = network-map query, 편집 = useNetworkMapDraft(saved).
 * VSG-API-UI-DIFF-013: 저장은 PUT 1회 전체 교체. 성공 응답을 캐시에 반영 후 markSaved, 실패 시 draft 유지.
 *   dirty 상태의 refetch는 draft를 덮어쓰지 않는다. 취소 = 마지막 조회 상태로 복원.
 */
function NetworkMapEditor({ groupId }: { groupId: string }) {
  const groupQuery = useGroupQuery(groupId)
  const mapQuery = useNetworkMapQuery(groupId)
  const saveMap = useSaveNetworkMap(groupId)

  const saved: NetworkMapState = useMemo(() => mapQuery.data ?? { nodes: [], edges: [] }, [mapQuery.data])
  const { draft, dirty, removeEdge, upsertEdge, reset, markSaved } = useNetworkMapDraft(saved)

  const nodeLabels = useMemo(
    () => Object.fromEntries(saved.nodes.map((node) => [node.virtualServerId, node.name])),
    [saved.nodes],
  )
  const nodeById = useMemo(() => new Map(saved.nodes.map((node) => [node.virtualServerId, node])), [saved.nodes])

  const [connectMode, setConnectMode] = useState(false)
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [edgeModal, setEdgeModal] = useState<EdgeModalState | null>(null)
  const [infoDialog, setInfoDialog] = useState<string | null>(null)

  // 미저장 변경이 있으면 라우트 이탈을 막고 폐기 확인을 요청한다(FR-044).
  const blocker = useBlocker(dirty)

  if (groupQuery.isPending || mapQuery.isPending) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loading size="large" />
      </div>
    )
  }
  const error = groupQuery.error ?? mapQuery.error
  if (error !== null) {
    // VSG-API-UI-DIFF-022: 404 → 찾을 수 없음, 403 → 권한, 그 외 → 오류 + 다시 시도
    const kind = classifyVsgError(error)
    if (kind === 'not-found') return <GroupUnavailable message="존재하지 않는 가상서버 그룹입니다." />
    if (kind === 'forbidden') return <GroupUnavailable message="이 가상서버 그룹을 조회할 권한이 없습니다." />
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p role="alert" className="text-[13px] text-red-500">
          {vsgErrorMessage(error)}
        </p>
        <Button
          color="secondary"
          onClick={() => {
            void groupQuery.refetch()
            void mapQuery.refetch()
          }}
        >
          다시 시도
        </Button>
      </div>
    )
  }

  const highlightedEdgeId = contextMenu?.kind === 'edge' ? contextMenu.id : null

  const handleConnect = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) {
      setInfoDialog('자기 자신과는 연결할 수 없습니다.')
      return
    }
    // 같은 방향 간선이 있으면 새로 만들지 않고 기존 간선의 연결 정보를 연다(FR-045). 반대 방향은 별도 간선.
    const existing = draft.edges.find((edge) => edge.sourceId === sourceId && edge.targetId === targetId)
    if (existing !== undefined) {
      setEdgeModal({ edge: existing, isNew: false })
      return
    }
    // VSG-API-UI-DIFF-019: 간선 id는 결정적 `${source}->${target}` — 서버 id는 행(endpoint) 단위로만 존재
    setEdgeModal({ edge: newEdgeSeed(edgeId(sourceId, targetId), sourceId, targetId), isNew: true })
  }

  const handleSave = () => {
    if (saveMap.isPending) return
    saveMap.mutate(draft.edges, {
      onSuccess: markSaved,
    })
  }

  const handleCancel = () => {
    saveMap.reset()
    reset()
  }

  const edgeModalSource = edgeModal === null ? undefined : nodeById.get(edgeModal.edge.sourceId)
  const edgeModalTarget = edgeModal === null ? undefined : nodeById.get(edgeModal.edge.targetId)

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <NetworkMapToolbar
        connectMode={connectMode}
        onConnectModeChange={setConnectMode}
        dirty={dirty}
        onCancel={handleCancel}
        onSave={handleSave}
        isSaving={saveMap.isPending}
      />
      <div className="relative shrink-0 overflow-auto rounded-md border border-gray-75 bg-white">
        {saved.nodes.length === 0 && (
          <p className="absolute left-4 top-4 text-[13px] text-gray-300">소속 가상서버가 없어 표시할 노드가 없습니다.</p>
        )}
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
            // VSG-API-UI-DIFF-018: 노드 수정은 API·디자인 없음 — 안내만
            setInfoDialog('가상서버 노드 수정은 디자인 확정 후 제공됩니다.')
          }}
          onEditEdge={(id) => {
            const edge = draft.edges.find((item) => item.id === id)
            if (edge !== undefined) setEdgeModal({ edge, isNew: false })
          }}
          onDeleteEdge={(id) => removeEdge(id)}
        />
      </div>

      {edgeModal !== null && edgeModalSource !== undefined && edgeModalTarget !== undefined && (
        <EdgeInfoModal
          edge={edgeModal.edge}
          sourceName={edgeModalSource.name}
          targetName={edgeModalTarget.name}
          sourceIp={edgeModalSource.ip}
          targetIp={edgeModalTarget.ip}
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
