import type { ExplorerTreeItem } from '../types/explorer'

/**
 * 선택 문맥 — 트리 노드 `type`별 판별 유니언 (query contract §2·§10, FR-031·FR-042).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-002: Figma 계층(역할 > 노드/가상머신(배포영역) > …) ↔ API 계층
 *   (ROLE > PHYSICAL_ROOT > MDC > PHYSICAL_HOST > 카테고리 / ROLE > VM_ROOT > NAMESPACE > INFRA > NODE_GROUP > VIRTUAL_MACHINE > 카테고리)
 *   → API 계층을 그대로 쓰고 조상 체인에서 식별자를 얻는다.
 * 식별자는 트리 응답 **필드**(`roleName`·`mdcId`·`resourceId`·`nsId`·`infraId`·`nodeGroupId`)만 사용한다 — `id`·`name` 문자열을 파싱하지 않는다.
 *   필드가 없으면 `unsupported(missing-identifier)`로 만들고 요청을 보내지 않는다.
 * RESOURCE-EXPLORER-API-UI-DIFF-031 / RESOURCE-EXPLORER-UI-DESIGN-001: 가상머신 계열(nsId·infraId·nodeGroupId)은 계약에 아직 없는 필드 —
 *   서버가 제공하면 그대로 동작하고, 없으면 "식별자 미제공" 안내(사용자 결정 2026-09-15, 파싱 금지 유지).
 * RESOURCE-EXPLORER-API-UI-DIFF-005: 초기 선택 = 루트(ROOT).
 * RESOURCE-EXPLORER-UI-DESIGN-014: 조회 API가 없는 type(VM Disk·Process 등, HW_*)만 `unsupported(no-api)`.
 */
export type NodeCategory = 'cpu' | 'fileSystem' | 'gpu' | 'memory' | 'network'
export type VmCategoryKind = 'cpu' | 'memory' | 'network'

export type UnsupportedReason = 'no-api' | 'missing-identifier'

export type ExplorerSelection =
  | { kind: 'root' }
  | { kind: 'role'; roleName: string }
  /** PHYSICAL_ROOT("노드")·VM_ROOT("가상머신") — 전용 API 없음 → 역할 자원 영역 목록 재표시(DESIGN-012) */
  | { kind: 'physicalRoot'; roleName: string }
  | { kind: 'vmRoot'; roleName: string }
  | { kind: 'mdc'; roleName: string; mdcId: string }
  | { kind: 'physicalHost'; roleName: string; mdcId: string | null; nodeId: string }
  | { kind: 'nodeCategory'; roleName: string; nodeId: string; category: NodeCategory }
  | { kind: 'fsMount'; roleName: string; nodeId: string; mountPath: string }
  | { kind: 'gpuDevice'; roleName: string; nodeId: string; gpuId: string }
  /** 가상머신 계열 (DESIGN-002~005) — 식별자는 트리 필드 */
  | { kind: 'namespace'; roleName: string; nsId: string; areaId: string | null }
  | { kind: 'infra'; roleName: string; nsId: string; infraId: string }
  | { kind: 'nodeGroup'; roleName: string; nsId: string; infraId: string; nodeGroupId: string; unclassified: boolean }
  | { kind: 'vm'; roleName: string; nsId: string; infraId: string; vmId: string }
  | { kind: 'vmCategory'; roleName: string; nsId: string; infraId: string; vmId: string; category: VmCategoryKind }
  /** VM GPU(501 구현 전) — 골격만 표시(DESIGN-014) */
  | { kind: 'vmGpu'; treeType: 'GPU_GROUP' | 'GPU_DEVICE' }
  | { kind: 'unsupported'; treeType: string; reason: UnsupportedReason }

/**
 * VM 하위 CPU 카테고리 — RESOURCE-EXPLORER-UI-DESIGN-015.
 * CPU만 요약·목록 API가 있어 개요 탭을 갖는다(Memory·Network는 trend만) → 호출 측 분기를 타입으로 보장한다.
 */
export type VmCpuCategorySelection = Extract<ExplorerSelection, { kind: 'vmCategory' }> & { category: 'cpu' }

export function isVmCpuCategory(selection: ExplorerSelection): selection is VmCpuCategorySelection {
  return selection.kind === 'vmCategory' && selection.category === 'cpu'
}

export type ExplorerTab = 'overview' | 'vms' | 'usage' | 'alarm' | 'logs' | 'monitoring'

/** 계약 C7: 미분류 NodeGroup 식별자 */
export const UNCLASSIFIED_NODE_GROUP_ID = '@unclassified'

const CATEGORY_BY_TYPE: Record<string, NodeCategory> = {
  CPU: 'cpu',
  FILE_SYSTEM: 'fileSystem',
  GPU_GROUP: 'gpu',
  MEMORY: 'memory',
  NETWORK: 'network',
}

const VM_CATEGORY_BY_TYPE: Record<string, VmCategoryKind> = {
  CPU: 'cpu',
  MEMORY: 'memory',
  NETWORK: 'network',
}

export type TreeIndex = ReadonlyMap<string, ExplorerTreeItem>

export function indexTree(items: readonly ExplorerTreeItem[]): TreeIndex {
  return new Map(items.map((item) => [item.id, item]))
}

/** 자기 자신부터 루트 방향의 조상 체인(자기 포함) */
export function ancestorChain(item: ExplorerTreeItem, index: TreeIndex): ExplorerTreeItem[] {
  const chain: ExplorerTreeItem[] = []
  let current: ExplorerTreeItem | undefined = item
  const guard = new Set<string>()
  while (current !== undefined && !guard.has(current.id)) {
    guard.add(current.id)
    chain.unshift(current)
    current = current.parentId === null ? undefined : index.get(current.parentId)
  }
  return chain
}

const findType = (chain: ExplorerTreeItem[], type: string) => chain.find((entry) => entry.type === type)

export function resolveSelection(treeId: string, index: TreeIndex): ExplorerSelection | null {
  const item = index.get(treeId)
  if (item === undefined) return null
  const chain = ancestorChain(item, index)
  const roleNode = findType(chain, 'ROLE')
  const roleName = roleNode?.roleName ?? roleNode?.resourceId ?? null
  const unsupported = (reason: UnsupportedReason): ExplorerSelection => ({ kind: 'unsupported', treeType: item.type, reason })

  if (item.type === 'ROOT') return { kind: 'root' }
  if (roleName === null) return unsupported('missing-identifier')
  if (item.type === 'ROLE') return { kind: 'role', roleName }
  if (item.type === 'PHYSICAL_ROOT') return { kind: 'physicalRoot', roleName }
  if (item.type === 'VM_ROOT') return { kind: 'vmRoot', roleName }

  // ── 가상머신 계열 (VM_ROOT 하위) — DESIGN-001: 식별자 필드 없으면 요청 없이 안내 ──
  const nsNode = findType(chain, 'NAMESPACE')
  if (nsNode !== undefined) {
    const nsId = nsNode.nsId
    if (nsId === null) return unsupported('missing-identifier')
    if (item.type === 'NAMESPACE') return { kind: 'namespace', roleName, nsId, areaId: nsNode.resourceId }
    const infraNode = findType(chain, 'INFRA')
    const infraId = infraNode?.infraId ?? null
    if (infraNode === undefined || infraId === null) return unsupported('missing-identifier')
    if (item.type === 'INFRA') return { kind: 'infra', roleName, nsId, infraId }
    if (item.type === 'NODE_GROUP' || item.type === 'UNCLASSIFIED') {
      const nodeGroupId = item.type === 'UNCLASSIFIED' ? (item.nodeGroupId ?? UNCLASSIFIED_NODE_GROUP_ID) : item.nodeGroupId
      return nodeGroupId === null
        ? unsupported('missing-identifier')
        : { kind: 'nodeGroup', roleName, nsId, infraId, nodeGroupId, unclassified: item.type === 'UNCLASSIFIED' }
    }
    const vmNode = findType(chain, 'VIRTUAL_MACHINE')
    const vmId = vmNode?.resourceId ?? null
    if (vmNode === undefined || vmId === null) return unsupported('missing-identifier')
    if (item.type === 'VIRTUAL_MACHINE') return { kind: 'vm', roleName, nsId, infraId, vmId }
    const vmCategory = VM_CATEGORY_BY_TYPE[item.type]
    if (vmCategory !== undefined) return { kind: 'vmCategory', roleName, nsId, infraId, vmId, category: vmCategory }
    if (item.type === 'GPU_GROUP' || item.type === 'GPU_DEVICE') return { kind: 'vmGpu', treeType: item.type }
    // Disk·Disk I/O·Process·Process status·Swap·System 등 — 조회 API 없음
    return unsupported('no-api')
  }

  // ── 물리 노드 계열 ──
  if (item.type === 'MDC') {
    const mdcId = item.mdcId ?? item.resourceId
    return mdcId === null ? unsupported('missing-identifier') : { kind: 'mdc', roleName, mdcId }
  }
  if (item.type === 'PHYSICAL_HOST') {
    if (item.resourceId === null) return unsupported('missing-identifier')
    const mdc = findType(chain, 'MDC')
    return { kind: 'physicalHost', roleName, mdcId: mdc?.mdcId ?? mdc?.resourceId ?? null, nodeId: item.resourceId }
  }

  const host = findType(chain, 'PHYSICAL_HOST')
  const nodeId = host?.resourceId ?? null
  if (host !== undefined && nodeId === null) return unsupported('missing-identifier')

  if (host !== undefined && nodeId !== null) {
    const category = CATEGORY_BY_TYPE[item.type]
    if (category !== undefined) return { kind: 'nodeCategory', roleName, nodeId, category }
    if (item.type === 'GPU_DEVICE') {
      return item.resourceId === null ? unsupported('missing-identifier') : { kind: 'gpuDevice', roleName, nodeId, gpuId: item.resourceId }
    }
    // File system 카테고리 하위 leaf = 마운트. mountPath는 resourceId 필드에서만 얻는다(A-2 가정, name 파싱 금지)
    if (item.parentId !== null && index.get(item.parentId)?.type === 'FILE_SYSTEM') {
      return item.resourceId === null ? unsupported('missing-identifier') : { kind: 'fsMount', roleName, nodeId, mountPath: item.resourceId }
    }
  }
  return unsupported('no-api')
}

/** kind별 탭 구성(query contract §2·§10). 빈 배열 = 탭 없음. */
export function tabsFor(selection: ExplorerSelection): ExplorerTab[] {
  switch (selection.kind) {
    case 'mdc':
      return ['overview', 'alarm']
    case 'physicalHost':
      return ['overview', 'vms', 'usage', 'alarm', 'logs']
    case 'nodeCategory':
      // DESIGN-008: Memory·Network는 요약 API가 없어 모니터링 탭만
      return selection.category === 'memory' || selection.category === 'network' ? ['monitoring'] : ['overview', 'monitoring']
    case 'fsMount':
    case 'gpuDevice':
      return ['overview', 'monitoring']
    case 'namespace':
      // DESIGN-002: 알람 스코프 areaId = NAMESPACE.resourceId(A-1 실측). areaId 없으면 알람 탭 제외
      return selection.areaId === null ? ['overview'] : ['overview', 'alarm']
    case 'infra':
    case 'nodeGroup':
      // RESOURCE-EXPLORER-API-UI-DIFF-036: Infra·NodeGroup 알람 스코프 미정의 → 알람 탭 없음
      return ['overview']
    case 'vm':
      // RESOURCE-EXPLORER-UI-DESIGN-017 · DIFF-041: 알람 스코프 resourceType=vm + resourceId(트리 resourceId, A-1 규칙) — 010 패널 재사용
      return ['overview', 'monitoring', 'alarm']
    case 'vmCategory':
      // RESOURCE-EXPLORER-UI-DESIGN-015 · DIFF-039: CPU만 요약·목록 API가 있어 개요 탭 추가. Memory·Network는 trend만(DESIGN-008)
      return selection.category === 'cpu' ? ['overview', 'monitoring'] : ['monitoring']
    default:
      return []
  }
}

export function defaultTabFor(selection: ExplorerSelection): ExplorerTab | null {
  const tabs = tabsFor(selection)
  return tabs.length === 0 ? null : tabs[0]
}

export const TAB_LABELS: Record<ExplorerTab, string> = {
  overview: '개요',
  vms: '가상머신',
  usage: '자원 사용 현황',
  alarm: '알람',
  // RESOURCE-EXPLORER-API-UI-DIFF-018: Figma 10:47347 탭명 "로그" → "로그/트레이스"
  logs: '로그/트레이스',
  monitoring: '모니터링',
}

export function isExplorerTab(value: string | null | undefined): value is ExplorerTab {
  return value !== null && value !== undefined && value in TAB_LABELS
}

/** 우측 헤더 경로 = 조상 `name` 체인(루트·자기 자신 제외) — DIFF-002 */
export function headerPathFor(treeId: string, index: TreeIndex): string[] {
  const item = index.get(treeId)
  if (item === undefined) return []
  return ancestorChain(item, index)
    .filter((entry) => entry.type !== 'ROOT' && entry.id !== item.id)
    .map((entry) => entry.name)
}

/** 트리 `type`별 아이콘 키(assets 매핑은 ExplorerTreePanel) */
export function iconKeyFor(type: string): string {
  const table: Record<string, string> = {
    ROOT: 'all',
    ROLE: 'role',
    PHYSICAL_ROOT: 'node-group',
    MDC: 'node-group',
    PHYSICAL_HOST: 'node',
    VM_ROOT: 'vm-group',
    NAMESPACE: 'vm-group',
    INFRA: 'vm-group',
    NODE_GROUP: 'vm-group',
    UNCLASSIFIED: 'vm-group',
    VIRTUAL_RESOURCE_GROUP: 'vm-group',
    VIRTUAL_MACHINE: 'vm',
    VIRTUAL_RESOURCE: 'vm',
    CPU: 'cpu',
    MEMORY: 'memory',
    DISK: 'disk',
    DISK_IO: 'disk-io',
    FILE_SYSTEM: 'file-system',
    NETWORK: 'network',
    PROCESS: 'process',
    SERVICE_STATUS: 'process-status',
    SWAP: 'swap',
    SYSTEM: 'system',
    GPU_GROUP: 'gpu-group',
    GPU_DEVICE: 'gpu',
  }
  return table[type] ?? 'system'
}

/**
 * RESOURCE-EXPLORER-UI-DESIGN-011: 트리 `monitoringStatus`(계약 enum 4종) 표식. COLLECTING·누락은 표식 없음.
 */
export interface MonitoringStatusMark {
  label: string
  /** Tailwind 점 색 클래스 */
  dotClass: string
  badgeColor: 'neutral' | 'warning' | 'error'
}

export function monitoringStatusMark(status: string | null | undefined): MonitoringStatusMark | null {
  switch (status) {
    case 'NOT_CONFIGURED':
      return { label: '수집 미설정', dotClass: 'bg-gray-300', badgeColor: 'neutral' }
    case 'NO_DATA':
      return { label: '수집 데이터 없음', dotClass: 'bg-status-warning', badgeColor: 'warning' }
    case 'UNAVAILABLE':
      return { label: '수집 불가', dotClass: 'bg-red-500', badgeColor: 'error' }
    default:
      return null
  }
}

/** 목록 행(nodeId·mountPath·gpuId·infraId·nodeGroupId·vmId) → 트리 항목 id. 매칭 실패 시 null(링크 대신 텍스트) — DIFF-012 */
export function findTreeIdByResource(
  items: readonly ExplorerTreeItem[],
  type: string,
  resourceId: string,
  parentNodeId?: string,
): string | null {
  const index = indexTree(items)
  const match = items.find((item) => {
    if (item.type !== type || item.resourceId !== resourceId) return false
    if (parentNodeId === undefined) return true
    return ancestorChain(item, index).some((entry) => entry.type === 'PHYSICAL_HOST' && entry.resourceId === parentNodeId)
  })
  return match?.id ?? null
}

/** 가상머신 계열 목록 행 → 트리 항목(필드 기준: nsId/infraId/nodeGroupId, VM은 resourceId) — 조상 체인이 같은 항목만 */
export function findVmTreeId(
  items: readonly ExplorerTreeItem[],
  match: { type: 'INFRA'; nsId: string; infraId: string } | { type: 'NODE_GROUP'; nsId: string; infraId: string; nodeGroupId: string } | { type: 'VIRTUAL_MACHINE'; nsId: string; infraId: string; vmId: string },
): string | null {
  const index = indexTree(items)
  const found = items.find((item) => {
    if (match.type === 'NODE_GROUP') {
      if (match.nodeGroupId === UNCLASSIFIED_NODE_GROUP_ID) {
        if (item.type !== 'UNCLASSIFIED') return false
      } else if (item.type !== 'NODE_GROUP' || item.nodeGroupId !== match.nodeGroupId) return false
    } else if (match.type === 'INFRA') {
      if (item.type !== 'INFRA' || item.infraId !== match.infraId) return false
    } else if (item.type !== 'VIRTUAL_MACHINE' || item.resourceId !== match.vmId) return false
    const chain = ancestorChain(item, index)
    const ns = chain.find((entry) => entry.type === 'NAMESPACE')
    if (ns?.nsId !== match.nsId) return false
    if (match.type === 'INFRA') return true
    const infra = chain.find((entry) => entry.type === 'INFRA')
    return infra?.infraId === match.infraId
  })
  return found?.id ?? null
}
