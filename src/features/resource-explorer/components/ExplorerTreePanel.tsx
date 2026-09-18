import { useCallback, useMemo, useRef } from 'react'
import { Button, createTreeAdapter, Tree, type TreeNodeIconProps } from '@innogrid/ui'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import { iconKeyFor, indexTree, isExpandOnlyTreeNode, monitoringStatusMark } from '../model/explorerSelection'
import type { ExplorerTreeItem } from '../types/explorer'
import iconAll from '../assets/tree-all.svg'
import iconCpu from '../assets/tree-cpu.svg'
import iconDisk from '../assets/tree-disk.svg'
import iconDiskIo from '../assets/tree-disk-io.svg'
import iconEllipse from '../assets/tree-ellipse.svg'
import iconFileSystem from '../assets/tree-file-system.svg'
import iconGpu from '../assets/tree-gpu.svg'
import iconGpuGroup from '../assets/tree-gpu-group.svg'
import iconMemory from '../assets/tree-memory.svg'
import iconNetwork from '../assets/tree-network.svg'
import iconNode from '../assets/tree-node.svg'
import iconNodeGroup from '../assets/tree-node-group.svg'
import iconClosed from '../assets/tree-closed.svg'
import iconOpened from '../assets/tree-opened.svg'
import iconProcess from '../assets/tree-process.svg'
import iconProcessStatus from '../assets/tree-process-status.svg'
import iconRole from '../assets/tree-role.svg'
import iconSwap from '../assets/tree-swap.svg'
import iconSystem from '../assets/tree-system.svg'
import iconVm from '../assets/tree-vm.svg'
import iconVmGroup from '../assets/tree-vm-group.svg'

/** iconKey → Figma 원본 asset (research R-10). type→iconKey는 explorerSelection.iconKeyFor */
const TREE_ICONS: Record<string, string> = {
  all: iconAll,
  role: iconRole,
  'node-group': iconNodeGroup,
  node: iconNode,
  cpu: iconCpu,
  'file-system': iconFileSystem,
  memory: iconMemory,
  network: iconNetwork,
  'gpu-group': iconGpuGroup,
  gpu: iconGpu,
  'vm-group': iconVmGroup,
  vm: iconVm,
  disk: iconDisk,
  'disk-io': iconDiskIo,
  process: iconProcess,
  'process-status': iconProcessStatus,
  swap: iconSwap,
  system: iconSystem,
}

/**
 * RESOURCE-EXPLORER-UI-DESIGN-011: innogrid Tree는 노드 텍스트 커스텀 prop이 없어(MCP 확인) 아이콘 영역에 `monitoringStatus` 상태 점 + 툴팁.
 * COLLECTING·필드 누락은 표식 없음.
 *
 * 펼침 표식은 펼침 `tree-opened.svg` / 접힘 `tree-closed.svg` asset을 겹쳐 두고 회전+페이드로 전환한다(0.2s).
 * 설치본 Tree는 `treeNodeIcon`이 주어지면 기본 펼침 화살표(자식 있음)·점(잎)까지 대체된다.
 * Figma 10:44119의 행 구성 `[펼침 표식 16px] [유형 아이콘 20px] [라벨]`을 맞추기 위해 표식을 직접 렌더한다.
 */
function renderTreeIcon(
  { node, isExpanded, hasChildren }: TreeNodeIconProps<ExplorerTreeItem>,
  onToggle: (id: string) => void,
) {
  const type = node.metadata?.type
  const src = type === undefined ? undefined : TREE_ICONS[iconKeyFor(type)]
  const mark = monitoringStatusMark(node.metadata?.monitoringStatus)
  return (
    <span className="flex items-center gap-0.5">
      {hasChildren ? (
        <button
          type="button"
          aria-label={isExpanded ? '접기' : '펼치기'}
          tabIndex={-1}
          className="relative flex size-4 shrink-0 items-center justify-center"
          onClick={(event) => {
            // 행 클릭(선택)과 분리한다 — 화살표는 펼침/접힘만 수행(FR-007).
            event.stopPropagation()
            onToggle(node.id)
          }}
        >
          <img
            src={iconClosed}
            alt=""
            className={`absolute size-4 transition-all duration-200 ease-out ${isExpanded ? 'rotate-90 opacity-0' : 'rotate-0 opacity-100'}`}
          />
          <img
            src={iconOpened}
            alt=""
            className={`absolute h-[5px] w-[9px] transition-all duration-200 ease-out ${isExpanded ? 'rotate-0 opacity-100' : '-rotate-90 opacity-0'}`}
          />
        </button>
      ) : (
        <span className="flex size-4 shrink-0 items-center justify-center">
          <img src={iconEllipse} alt="" className="size-[5px]" />
        </span>
      )}
      {src !== undefined && (
        <span className="relative inline-flex size-5 shrink-0" title={mark?.label}>
          <img src={src} alt="" className="size-5" />
          {mark !== null && <span aria-label={mark.label} className={`absolute -bottom-0.5 -right-0.5 size-2 rounded-full border border-white ${mark.dotClass}`} />}
        </span>
      )}
    </span>
  )
}

interface ExplorerTreePanelProps {
  items: ExplorerTreeItem[] | undefined
  status: WidgetStatus
  selectedId: string | null
  expandedIds: string[]
  onChangeExpanded: (ids: string[]) => void
  onSelect: (id: string) => void
}

/**
 * 좌측 자원 트리 (Figma 10:44119) — innogrid-ui Tree 사용 (research R-02).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-002: 데이터 = `GET /tree` 평면화 결과, 라벨 = 서버 `name`("(배포영역: …)" 병기 없음), 아이콘 = `type` 매핑.
 * RESOURCE-EXPLORER-API-UI-DIFF-003: 검색은 Tree 내장(클라이언트) — 서버 검색 미사용. 펼침은 제어(`expandedIds`)로 URL 복원·링크 이동 시 조상 펼침.
 * RESOURCE-EXPLORER-API-UI-DIFF-004 → DESIGN-011: `monitoringStatus`는 아이콘 상태 점으로 표시(Phase 3), `status`는 미표시.
 * - selectMode 'all': 부모 노드도 선택 대상(FR-005) · autoCollapseOthers false · 화살표 클릭은 선택을 바꾸지 않음(FR-007)
 */
export default function ExplorerTreePanel({ items, status, selectedId, expandedIds, onChangeExpanded, onSelect }: ExplorerTreePanelProps) {
  /**
   * 설치본 Tree는 `selectMode: 'all'`에서 행 클릭 한 번에 펼침 토글과 선택을 함께 실행한다(한 번 클릭 → 두 동작).
   * 펼침 상태는 제어 상태이므로, Tree가 올리는 펼침 변경 중 "같은 클릭에서 선택이 뒤따르는 것"(행 클릭)만 취소한다.
   * → 행 클릭은 선택만, 화살표 클릭은 펼침/접힘만 수행한다(FR-007).
   */
  const pendingExpandRef = useRef<string[] | null>(null)
  const handleChangeExpanded = useCallback(
    (ids: string[]) => {
      pendingExpandRef.current = ids
      queueMicrotask(() => {
        const next = pendingExpandRef.current
        pendingExpandRef.current = null
        if (next !== null) onChangeExpanded(next)
      })
    },
    [onChangeExpanded],
  )
  const index = useMemo(() => indexTree(items ?? []), [items])
  const handleChangeSelect = useCallback(
    (id: string | null) => {
      /**
       * 펼침 전용 노드(트리 `DISK` 그룹)는 우측 컨텍스트를 바꾸지 않고 **펼침/접힘만** 한다 — 사용자 요청(2026-09-18).
       * 위 취소 로직보다 **먼저** 빠져나가야 한다: `pendingExpandRef`를 비우면 Tree가 올린 펼침 변경까지 취소돼
       * 클릭이 아무 동작도 하지 않게 된다. 여기서 그냥 반환하면 예약된 펼침이 그대로 적용된다.
       */
      if (id !== null && isExpandOnlyTreeNode(id, index)) return
      pendingExpandRef.current = null
      // 재클릭 해제(null)는 무시한다 — 우측 컨텍스트는 항상 선택 대상을 가진다.
      if (id === null) return
      onSelect(id)
    },
    [index, onSelect],
  )
  // 화살표 클릭은 Tree를 거치지 않고 제어 상태를 직접 바꾼다(위 취소 로직의 영향을 받지 않는다).
  const handleToggle = useCallback(
    (id: string) => {
      pendingExpandRef.current = null
      onChangeExpanded(expandedIds.includes(id) ? expandedIds.filter((entry) => entry !== id) : [...expandedIds, id])
    },
    [expandedIds, onChangeExpanded],
  )
  const treeNodeIcon = useCallback((props: TreeNodeIconProps<ExplorerTreeItem>) => renderTreeIcon(props, handleToggle), [handleToggle])

  const adapter = useMemo(
    () =>
      createTreeAdapter<ExplorerTreeItem>({
        id: 'id',
        label: 'name',
        parentId: 'parentId',
        metadata: (item) => item,
      }),
    [],
  )

  if (status.isError && items === undefined) {
    return (
      <div className="flex h-full w-[340px] flex-col items-center justify-center gap-3 rounded-md border border-gray-75 bg-white p-4" role="alert">
        <p className="text-center text-[13px] font-medium text-gray-300">{status.errorMessage}</p>
        <Button size="small" color="secondary" onClick={status.retry} isLoading={status.isFetching}>
          다시 시도
        </Button>
      </div>
    )
  }

  return (
    <Tree
      adapter={adapter}
      data={items ?? []}
      isLoading={status.isPending}
      title="자원"
      selectedId={selectedId}
      onChangeSelect={handleChangeSelect}
      expandedIds={expandedIds}
      onChangeExpanded={handleChangeExpanded}
      treeNodeIcon={treeNodeIcon}
      config={{
        selectMode: 'all',
        autoCollapseOthers: false,
        searchPlaceholder: '검색어를 입력해주세요.',
      }}
      customSize={{ width: 340, height: '100%' }}
    />
  )
}
