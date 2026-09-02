import { useMemo } from 'react'
import { createTreeAdapter, Tree, type TreeNodeIconProps } from '@innogrid/ui'
import type { ExplorerTreeItem } from '../types/explorer'
import { EXPLORER_TREE_ITEMS } from '../model/fixtures'
import iconAll from '../assets/tree-all.svg'
import iconCpu from '../assets/tree-cpu.svg'
import iconDisk from '../assets/tree-disk.svg'
import iconDiskIo from '../assets/tree-disk-io.svg'
import iconFileSystem from '../assets/tree-file-system.svg'
import iconGpu from '../assets/tree-gpu.svg'
import iconGpuGroup from '../assets/tree-gpu-group.svg'
import iconMemory from '../assets/tree-memory.svg'
import iconNetwork from '../assets/tree-network.svg'
import iconNode from '../assets/tree-node.svg'
import iconNodeGroup from '../assets/tree-node-group.svg'
import iconProcess from '../assets/tree-process.svg'
import iconProcessStatus from '../assets/tree-process-status.svg'
import iconRole from '../assets/tree-role.svg'
import iconSwap from '../assets/tree-swap.svg'
import iconSystem from '../assets/tree-system.svg'
import iconVm from '../assets/tree-vm.svg'
import iconVmGroup from '../assets/tree-vm-group.svg'

/** iconKey → Figma 원본 asset (research R-10) */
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

function renderTreeIcon({ node }: TreeNodeIconProps<ExplorerTreeItem>) {
  const iconKey = node.metadata?.iconKey
  const src = iconKey === undefined ? undefined : TREE_ICONS[iconKey]
  if (src === undefined) return null
  return <img src={src} alt="" className="size-5" />
}

interface ExplorerTreePanelProps {
  selectedId: string
  onSelect: (id: string) => void
}

/**
 * 좌측 자원 트리 (Figma 10:44119) — innogrid-ui Tree 사용 (research R-02).
 * - selectMode 'all': 역할·그룹·카테고리 등 부모 노드도 선택 대상(FR-005)
 * - autoCollapseOthers false: 노드/가상머신 형제 동시 펼침(Figma 초기 상태)
 * - 검색은 Tree 내장 기능으로 충족(FR-006 — 일치 항목+조상 필터링)
 */
export default function ExplorerTreePanel({ selectedId, onSelect }: ExplorerTreePanelProps) {
  const adapter = useMemo(
    () =>
      createTreeAdapter<ExplorerTreeItem>({
        id: 'id',
        label: 'label',
        parentId: 'parentId',
        metadata: (item) => item,
      }),
    [],
  )

  return (
    <Tree
      adapter={adapter}
      data={EXPLORER_TREE_ITEMS}
      title="자원"
      selectedId={selectedId}
      onChangeSelect={(id) => {
        // 재클릭 해제(null)는 무시한다 — 우측 컨텍스트는 항상 선택 대상을 가진다.
        if (id !== null) onSelect(id)
      }}
      treeNodeIcon={renderTreeIcon}
      config={{
        selectMode: 'all',
        autoCollapseOthers: false,
        defaultExpandDepth: 10,
        searchPlaceholder: '검색어를 입력해주세요.',
      }}
      customSize={{ width: 340, height: '100%' }}
    />
  )
}
