import type { ExplorerTreeItem, IdentitySource } from '../types/explorer'
import { parseTreeId } from './explorerIdentity'

/**
 * 선택 문맥 — 트리 노드 `type`별 판별 유니언 (query contract §2·§10, FR-031·FR-042).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-002: Figma 계층(역할 > 노드/가상머신(배포영역) > …) ↔ API 계층
 *   (ROLE > PHYSICAL_ROOT > MDC > PHYSICAL_HOST > 카테고리 / ROLE > VM_ROOT > NAMESPACE > INFRA > NODE_GROUP > VIRTUAL_MACHINE > 카테고리)
 *   → API 계층을 그대로 쓰고 조상 체인에서 식별자를 얻는다.
 * 식별자는 트리 응답 **필드**(`roleName`·`mdcId`·`resourceId`·`nsId`·`infraId`·`nodeGroupId`)를 1순위로 쓴다.
 *   `name` 문자열은 어떤 경우에도 파싱하지 않는다. `id` 파싱은 가상머신 계열에 한해 **필드가 없을 때만**(DESIGN-019).
 *   그래도 얻지 못하면 `unsupported(missing-identifier)`로 만들고 요청을 보내지 않는다.
 * RESOURCE-EXPLORER-API-UI-DIFF-031 / RESOURCE-EXPLORER-UI-DESIGN-001 → **DESIGN-019로 개정(2026-09-16)**:
 *   가상머신 계열(nsId·infraId·nodeGroupId)은 계약에 아직 없는 필드다. 서버가 제공하면 그 값을 쓰고(필드 우선),
 *   없으면 트리 `id`를 파싱해 대체한다(`explorerIdentity.parseTreeId`, 계약 api-contract §12 — 사용자 결정 D-57).
 *   파싱까지 실패하면 종전대로 "식별자 미제공" 안내(요청 0건). 물리 노드 계열과 `resourceId`는 여전히 파싱하지 않는다.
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
  | { kind: 'namespace'; roleName: string; nsId: string; areaId: string | null; identitySource: IdentitySource }
  | { kind: 'infra'; roleName: string; nsId: string; infraId: string; identitySource: IdentitySource }
  | { kind: 'nodeGroup'; roleName: string; nsId: string; infraId: string; nodeGroupId: string; unclassified: boolean; identitySource: IdentitySource }
  /** `vmId` = API `nodeId`용 순수 id / `vmResourceId` = 알람 스코프용 트리 resourceId 원형 (섞어 쓰지 않는다) */
  | { kind: 'vm'; roleName: string; nsId: string; infraId: string; vmId: string; vmResourceId: string | null; identitySource: IdentitySource }
  | { kind: 'vmCategory'; roleName: string; nsId: string; infraId: string; vmId: string; vmResourceId: string | null; category: VmCategoryKind; identitySource: IdentitySource }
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

  // ── 가상머신 계열 (VM_ROOT 하위) ──
  // RESOURCE-EXPLORER-UI-DESIGN-019 / research D-58: **필드 우선 · 파싱 대체**.
  //   서버 필드(nsId·infraId·nodeGroupId)가 있으면 항상 그 값을 쓰고, 없을 때만 트리 `id`를 파싱한다(explorerIdentity).
  //   둘 다 없으면 DESIGN-001 그대로 요청 0건 + "식별자 미제공".
  const nsNode = findType(chain, 'NAMESPACE')
  if (nsNode !== undefined) {
    const sources: IdentitySource[] = []
    /** 필드 → 파싱 순으로 값을 고르고 출처를 기록한다. 둘 다 없으면 null. */
    const pick = (field: string | null, parsed: string | null | undefined): string | null => {
      if (field !== null) {
        sources.push('field')
        return field
      }
      if (parsed !== null && parsed !== undefined) {
        sources.push('parsed')
        return parsed
      }
      return null
    }
    const identityOf = (entry: ExplorerTreeItem | undefined) => (entry === undefined ? null : parseTreeId(entry.id))
    // 파싱은 한 번만 하고 재사용한다(같은 노드를 반복 파싱하지 않게)
    const nsParsed = identityOf(nsNode)

    const nsId = pick(nsNode.nsId, nsParsed?.nsId)
    if (nsId === null) return unsupported('missing-identifier')
    const source = (): IdentitySource => (sources.includes('parsed') ? 'parsed' : 'field')
    if (item.type === 'NAMESPACE') return { kind: 'namespace', roleName, nsId, areaId: nsNode.resourceId, identitySource: source() }

    const infraNode = findType(chain, 'INFRA')
    const infraId = infraNode === undefined ? null : pick(infraNode.infraId, identityOf(infraNode)?.infraId)
    if (infraId === null) return unsupported('missing-identifier')
    if (item.type === 'INFRA') return { kind: 'infra', roleName, nsId, infraId, identitySource: source() }

    if (item.type === 'NODE_GROUP' || item.type === 'UNCLASSIFIED') {
      // 계약 C7: 미분류는 서버 규약값(@unclassified)을 쓴다 — 파싱 대상이 아니다
      const nodeGroupId =
        item.type === 'UNCLASSIFIED' ? (item.nodeGroupId ?? UNCLASSIFIED_NODE_GROUP_ID) : pick(item.nodeGroupId, identityOf(item)?.nodeGroupId)
      return nodeGroupId === null
        ? unsupported('missing-identifier')
        : { kind: 'nodeGroup', roleName, nsId, infraId, nodeGroupId, unclassified: item.type === 'UNCLASSIFIED', identitySource: source() }
    }

    // VM은 값이 **두 종류**다 — 섞으면 조용히 깨진다(2026-09-16 실측):
    //   · `vmId`  = `vm/*` API의 `nodeId` 파라미터용 **순수 id**(`openstack-nodegroup-01-1`).
    //       트리 `resourceId` 원형(`TB:ns/infra/vm`)을 넣으면 404 "가상머신을 찾을 수 없습니다"(api-contract §11·§13).
    //       서버가 순수 id를 필드로 주지 않으므로 **여기만은 id 파싱이 1순위**다(필드 우선 예외).
    //   · `vmResourceId` = 알람 스코프(`resourceType=vm&resourceId=…`)용 **트리 `resourceId` 원형**. 이쪽은 원형이라야 매칭된다(§10 실측).
    const vmNode = findType(chain, 'VIRTUAL_MACHINE')
    const vmId = vmNode === undefined ? null : identityOf(vmNode)?.vmId ?? null
    if (vmNode === undefined || vmId === null) return unsupported('missing-identifier')
    sources.push('parsed')
    const vmResourceId = vmNode.resourceId
    if (item.type === 'VIRTUAL_MACHINE') return { kind: 'vm', roleName, nsId, infraId, vmId, vmResourceId, identitySource: source() }
    const vmCategory = VM_CATEGORY_BY_TYPE[item.type]
    if (vmCategory !== undefined) {
      return { kind: 'vmCategory', roleName, nsId, infraId, vmId, vmResourceId, category: vmCategory, identitySource: source() }
    }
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
