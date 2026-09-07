import { CURRENT_USER_NAME, formatDateTime } from '../model/virtualServerGroupPresentation'
import { autoPlaceNode } from '../model/virtualServerGroupSelectors'
import type {
  GroupMembership,
  NetworkMapEdge,
  NetworkMapNode,
  VirtualServer,
  VirtualServerGroup,
} from '../types/virtualServerGroup'
import type {
  VirtualServerGroupRepository,
  VirtualServerGroupSnapshot,
} from './virtualServerGroupRepository'

/**
 * 세션 메모리 fixture 구현 (specs/022 contracts/virtual-server-group-repository.md).
 * - 초기 데이터는 리터럴 → 브라우저 리로드 = 초기화(FR-006). 새로고침 버튼은 여기를 건드리지 않는다.
 * - id는 결정적 카운터(FR-005). Math.random·randomUUID 금지. new Date()는 createGroup만 사용.
 * - 가상서버 컬렉션은 어떤 메서드로도 변하지 않는다(FR-007, SC-006).
 */

const ZONE_A = 'vcenter-43'
const ZONE_B = 'vcenter-44'
const ZONE_C = 'openstack-01'
const CREATED_AT = '2025-10-20 16:52:37'

interface GroupSeed {
  n: number
  zone: string
  name: string
  description?: string
  enabled?: boolean
}

function group(seed: GroupSeed): VirtualServerGroup {
  return {
    id: `vsg-${String(seed.n).padStart(3, '0')}`,
    deploymentZone: seed.zone,
    name: seed.name,
    description: seed.description ?? '',
    enabled: seed.enabled ?? true,
    createdBy: CURRENT_USER_NAME,
    createdAt: CREATED_AT,
  }
}

const INITIAL_GROUPS: VirtualServerGroup[] = [
  group({ n: 1, zone: ZONE_A, name: 'cmp-batch-group', description: 'CMP 배치 처리 그룹' }),
  group({ n: 2, zone: ZONE_A, name: 'o11y-manager-group', description: '관측 매니저' }),
  group({ n: 3, zone: ZONE_A, name: 'web-front-group' }),
  group({ n: 4, zone: ZONE_B, name: 'db-cluster-group', description: 'DB 클러스터', enabled: false }),
  group({ n: 5, zone: ZONE_B, name: 'batch-report-group', description: '보고서 배치' }),
  group({ n: 6, zone: ZONE_B, name: 'empty-group', description: '소속 없음' }),
  group({ n: 7, zone: ZONE_C, name: 'openstack-edge-group' }),
  group({ n: 8, zone: ZONE_C, name: 'api-gateway-group', description: 'API 게이트웨이', enabled: false }),
  group({ n: 9, zone: ZONE_A, name: 'cache-group' }),
  group({ n: 10, zone: ZONE_A, name: 'mq-group', description: '메시지 큐' }),
  group({ n: 11, zone: ZONE_B, name: 'monitoring-group' }),
  group({ n: 12, zone: ZONE_C, name: 'storage-group', description: '스토리지', enabled: false }),
]

interface ServerSeed {
  n: number
  zone: string
  host: string
  name: string
  ips: string[]
  off?: boolean
}

function server(seed: ServerSeed): VirtualServer {
  return {
    id: `vs-${String(seed.n).padStart(3, '0')}`,
    deploymentZone: seed.zone,
    host: seed.host,
    name: seed.name,
    ipAddresses: seed.ips,
    status: seed.off === true ? 'powered-off' : 'powered-on',
    createdAt: CREATED_AT,
  }
}

const INITIAL_SERVERS: VirtualServer[] = [
  // vsg-001 소속 5대 (Figma 15:183542)
  server({ n: 1, zone: ZONE_A, host: 'esxi-43-01', name: 'Lim-Cpu-Benchmark', ips: ['10.0.0.245', '10.0.1.245'] }),
  server({ n: 2, zone: ZONE_A, host: 'esxi-43-01', name: 'Ish O11y-Manager-Test-Was', ips: ['10.0.0.11'] }),
  server({ n: 3, zone: ZONE_A, host: 'esxi-43-02', name: 'Jb-Cmp-Batch', ips: ['10.0.0.21', '10.0.1.21'] }),
  server({ n: 4, zone: ZONE_A, host: 'esxi-43-02', name: 'Jb-Cmp-Db', ips: ['10.0.0.31'] }),
  server({ n: 5, zone: ZONE_A, host: 'esxi-43-03', name: 'Lim-Cpu-Benchmark-2', ips: ['10.0.0.246'], off: true }),
  // vcenter-43 후보
  server({ n: 6, zone: ZONE_A, host: 'esxi-43-03', name: 'Web-Front-01', ips: ['10.0.2.11'] }),
  server({ n: 7, zone: ZONE_A, host: 'esxi-43-03', name: 'Web-Front-02', ips: ['10.0.2.12'] }),
  server({ n: 8, zone: ZONE_A, host: 'esxi-43-04', name: 'Cache-Redis-01', ips: ['10.0.3.11'], off: true }),
  server({ n: 9, zone: ZONE_A, host: 'esxi-43-04', name: 'Mq-Rabbit-01', ips: ['10.0.3.21'] }),
  // vcenter-44
  server({ n: 10, zone: ZONE_B, host: 'esxi-44-01', name: 'Db-Primary', ips: ['10.1.0.11'] }),
  server({ n: 11, zone: ZONE_B, host: 'esxi-44-01', name: 'Db-Replica', ips: ['10.1.0.12'] }),
  server({ n: 12, zone: ZONE_B, host: 'esxi-44-02', name: 'Report-Batch-01', ips: ['10.1.1.11'], off: true }),
  server({ n: 13, zone: ZONE_B, host: 'esxi-44-02', name: 'Monitoring-Prom', ips: ['10.1.2.11'] }),
  server({ n: 14, zone: ZONE_B, host: 'esxi-44-03', name: 'Monitoring-Grafana', ips: ['10.1.2.12'] }),
  // openstack-01
  server({ n: 15, zone: ZONE_C, host: 'compute-01', name: 'Edge-Proxy-01', ips: ['10.2.0.11'] }),
  server({ n: 16, zone: ZONE_C, host: 'compute-01', name: 'Api-Gateway-01', ips: ['10.2.0.21', '10.2.1.21'] }),
  server({ n: 17, zone: ZONE_C, host: 'compute-02', name: 'Storage-Ceph-01', ips: ['10.2.2.11'], off: true }),
  server({ n: 18, zone: ZONE_C, host: 'compute-02', name: 'Storage-Ceph-02', ips: ['10.2.2.12'] }),
]

function member(groupId: string, virtualServerId: string): GroupMembership {
  return { groupId, virtualServerId }
}

const INITIAL_MEMBERSHIPS: GroupMembership[] = [
  member('vsg-001', 'vs-001'),
  member('vsg-001', 'vs-002'),
  member('vsg-001', 'vs-003'),
  member('vsg-001', 'vs-004'),
  member('vsg-001', 'vs-005'),
  member('vsg-002', 'vs-002'), // 다중 그룹 소속(Clarification Q4)
  member('vsg-003', 'vs-006'),
  member('vsg-003', 'vs-007'),
  member('vsg-004', 'vs-010'),
  member('vsg-004', 'vs-011'),
  member('vsg-005', 'vs-012'),
  member('vsg-007', 'vs-015'),
  member('vsg-008', 'vs-016'),
  member('vsg-011', 'vs-013'),
  member('vsg-011', 'vs-014'),
  member('vsg-012', 'vs-017'),
  member('vsg-012', 'vs-018'),
]

function node(groupId: string, virtualServerId: string, x: number, y: number): NetworkMapNode {
  return { groupId, virtualServerId, position: { x, y } }
}

// Figma 15:183542 배치(캔버스 1624 기준 상대 좌표)
const INITIAL_NODE_POSITIONS: NetworkMapNode[] = [
  node('vsg-001', 'vs-001', 640, 240),
  node('vsg-001', 'vs-002', 490, 390),
  node('vsg-001', 'vs-003', 790, 390),
  node('vsg-001', 'vs-004', 1080, 390),
  node('vsg-001', 'vs-005', 640, 520),
  node('vsg-002', 'vs-002', 80, 80),
  node('vsg-003', 'vs-006', 80, 80),
  node('vsg-003', 'vs-007', 240, 80),
  node('vsg-004', 'vs-010', 80, 80),
  node('vsg-004', 'vs-011', 240, 80),
  node('vsg-005', 'vs-012', 80, 80),
  node('vsg-007', 'vs-015', 80, 80),
  node('vsg-008', 'vs-016', 80, 80),
  node('vsg-011', 'vs-013', 80, 80),
  node('vsg-011', 'vs-014', 240, 80),
  node('vsg-012', 'vs-017', 80, 80),
  node('vsg-012', 'vs-018', 240, 80),
]

function edge(
  n: number,
  groupId: string,
  sourceId: string,
  targetId: string,
  sourceIp: string,
  targetIp: string,
  targetPort = 80,
): NetworkMapEdge {
  return {
    id: `edge-${String(n).padStart(3, '0')}`,
    groupId,
    sourceId,
    targetId,
    style: { color: '#525252', width: 1, lineType: 'solid', shape: 'straight', arrow: 'forward' },
    endpoints: [{ sourceIp, sourcePort: 40000 + n, targetIp, targetPort }],
  }
}

const INITIAL_EDGES: NetworkMapEdge[] = [
  edge(1, 'vsg-001', 'vs-001', 'vs-002', '10.0.0.245', '10.0.0.11'),
  edge(2, 'vsg-001', 'vs-001', 'vs-003', '10.0.0.245', '10.0.0.21'),
  edge(3, 'vsg-001', 'vs-001', 'vs-005', '10.0.0.245', '10.0.0.246'),
  edge(4, 'vsg-001', 'vs-003', 'vs-004', '10.0.0.21', '10.0.0.31', 3306),
  edge(5, 'vsg-001', 'vs-004', 'vs-003', '10.0.0.31', '10.0.0.21', 8080), // 양방향(FR-045)
  edge(6, 'vsg-004', 'vs-010', 'vs-011', '10.1.0.11', '10.1.0.12', 5432),
]

let snapshot: VirtualServerGroupSnapshot = {
  groups: INITIAL_GROUPS,
  virtualServers: INITIAL_SERVERS,
  memberships: INITIAL_MEMBERSHIPS,
  nodePositions: INITIAL_NODE_POSITIONS,
  edges: INITIAL_EDGES,
}
let groupCounter = INITIAL_GROUPS.length
let edgeCounter = INITIAL_EDGES.length
const listeners = new Set<() => void>()

function emit(next: Partial<VirtualServerGroupSnapshot>) {
  snapshot = { ...snapshot, ...next }
  listeners.forEach((listener) => listener())
}

function memberCount(groupId: string): number {
  return snapshot.memberships.filter((m) => m.groupId === groupId).length
}

/** 다음 간선 id — 맵 페이지가 신규 간선 seed를 만들 때 사용한다(결정적 카운터). */
export function nextEdgeId(): string {
  edgeCounter += 1
  return `edge-${String(edgeCounter).padStart(3, '0')}`
}

export const fixtureVirtualServerGroupRepository: VirtualServerGroupRepository = {
  getSnapshot() {
    return snapshot
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },

  createGroup(input) {
    groupCounter += 1
    const created: VirtualServerGroup = {
      id: `vsg-${String(groupCounter).padStart(3, '0')}`,
      deploymentZone: input.deploymentZone,
      name: input.name.trim(),
      description: input.description.trim(),
      enabled: input.enabled,
      createdBy: CURRENT_USER_NAME,
      createdAt: formatDateTime(new Date()),
    }
    emit({ groups: [...snapshot.groups, created] })
    return created
  },

  updateGroup(id, input) {
    const existing = snapshot.groups.find((g) => g.id === id)
    if (existing === undefined) return undefined
    // 2차 방어(FR-025): 소속이 있으면 배포영역 변경을 무시하고 기존 값을 유지한다(UI가 1차 비활성).
    const zoneLocked = memberCount(id) > 0
    const updated: VirtualServerGroup = {
      ...existing,
      deploymentZone: zoneLocked ? existing.deploymentZone : input.deploymentZone,
      name: input.name.trim(),
      description: input.description.trim(),
      enabled: input.enabled,
    }
    emit({ groups: snapshot.groups.map((g) => (g.id === id ? updated : g)) })
    return updated
  },

  removeGroup(id) {
    if (!snapshot.groups.some((g) => g.id === id)) return
    // 가상서버는 남는다(FR-024). 소속·좌표·간선만 연쇄 제거.
    emit({
      groups: snapshot.groups.filter((g) => g.id !== id),
      memberships: snapshot.memberships.filter((m) => m.groupId !== id),
      nodePositions: snapshot.nodePositions.filter((n) => n.groupId !== id),
      edges: snapshot.edges.filter((e) => e.groupId !== id),
    })
  },

  addMembers(groupId, virtualServerIds) {
    if (!snapshot.groups.some((g) => g.id === groupId)) return
    const existingIds = new Set(
      snapshot.memberships.filter((m) => m.groupId === groupId).map((m) => m.virtualServerId),
    )
    const validIds = new Set(snapshot.virtualServers.map((s) => s.id))
    const toAdd = [...new Set(virtualServerIds)].filter(
      (vsId) => validIds.has(vsId) && !existingIds.has(vsId),
    )
    if (toAdd.length === 0) return
    const groupNodes = snapshot.nodePositions.filter((n) => n.groupId === groupId)
    const newNodes: NetworkMapNode[] = toAdd.map((vsId, index) => ({
      groupId,
      virtualServerId: vsId,
      position: autoPlaceNode(groupNodes, index),
    }))
    emit({
      memberships: [...snapshot.memberships, ...toAdd.map((vsId) => member(groupId, vsId))],
      nodePositions: [...snapshot.nodePositions, ...newNodes],
    })
  },

  removeMembers(groupId, virtualServerIds) {
    if (!snapshot.groups.some((g) => g.id === groupId)) return
    const ids = new Set(virtualServerIds)
    emit({
      memberships: snapshot.memberships.filter(
        (m) => !(m.groupId === groupId && ids.has(m.virtualServerId)),
      ),
      nodePositions: snapshot.nodePositions.filter(
        (n) => !(n.groupId === groupId && ids.has(n.virtualServerId)),
      ),
      // 끊어진 간선 참조를 남기지 않는다(FR-034)
      edges: snapshot.edges.filter(
        (e) => !(e.groupId === groupId && (ids.has(e.sourceId) || ids.has(e.targetId))),
      ),
    })
  },

  saveNetworkMap(groupId, input) {
    if (!snapshot.groups.some((g) => g.id === groupId)) return
    const memberIds = new Set(
      snapshot.memberships.filter((m) => m.groupId === groupId).map((m) => m.virtualServerId),
    )
    // 비소속 참조는 버린다(contract §2)
    const nodes = input.nodes
      .filter((n) => memberIds.has(n.virtualServerId))
      .map((n) => ({ ...n, groupId }))
    const edges = input.edges
      .filter((e) => memberIds.has(e.sourceId) && memberIds.has(e.targetId) && e.sourceId !== e.targetId)
      .map((e) => ({ ...e, groupId }))
    emit({
      nodePositions: [...snapshot.nodePositions.filter((n) => n.groupId !== groupId), ...nodes],
      edges: [...snapshot.edges.filter((e) => e.groupId !== groupId), ...edges],
    })
  },
}
