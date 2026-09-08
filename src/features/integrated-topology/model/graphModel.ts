import type {
  ComputeLayer,
  DisplayEdge,
  DisplayGroup,
  DisplayNode,
  GraphModel,
  LayerKind,
  LayerVisibility,
  Network,
  NetworkProject,
  PortRow,
  ResourceKind,
  ResourceRef,
  Router,
  SubnetRow,
  TopologyTree,
} from '../types/topology'
import {
  presentAvailability,
  presentHostState,
  presentResourceStatus,
  presentVmStatus,
} from './statusPresentation'
import { nodeSize } from './topologyGeometry'

/**
 * 도메인 트리 → 그래프 모델 (specs/024-integrated-topology/data-model.md §3).
 *
 * TOPOLOGY-API-UI-DIFF-009: 표시 노드 ID는 `${layer}:${경로}`로 조합하고 서버 자원 ID(resourceId)와 분리한다.
 * 같은 자원(예: 게이트웨이가 가리키는 외부 네트워크)이 여러 표시 노드가 되어도 키 충돌이 없고,
 * 선택 강조는 kind+resourceId 일치로 전부 적용한다. 이름만으로 노드를 합치지 않는다.
 * TOPOLOGY-API-UI-DIFF-010: zone·host는 id가 없어 name이 resourceId.
 * TOPOLOGY-API-UI-DIFF-011: 레이어 간 간선은 만들지 않는다. VM↔포트는 vmId 일치 강조만.
 * 간선은 응답 배열 관계(부모→자식)만으로 생성한다(FR-030).
 */

export const GROUP_TITLES = {
  'routers-without-gateway': '외부 게이트웨이 없는 라우터',
  'unconnected-networks': '라우터 미연결 네트워크',
  'external-networks': '외부 네트워크',
  'projects-without-vm': 'VM 없는 프로젝트',
} as const

export const KIND_LABELS: Record<ResourceKind, string> = {
  project: '프로젝트',
  router: '라우터',
  gateway: '외부 게이트웨이',
  network: '네트워크',
  zone: '가용영역',
  host: '물리노드',
  vm: 'VM',
}

export function resourceKey(kind: ResourceKind, resourceId: string): string {
  return `${kind}:${resourceId}`
}

export function displayNodeId(layer: LayerKind, path: string[]): string {
  return `${layer}:${path.join('/')}`
}

export function vmRowId(cardId: string, vmId: string): string {
  return `${cardId}/vm/${vmId}`
}

interface Builder {
  nodes: DisplayNode[]
  edges: DisplayEdge[]
  groups: DisplayGroup[]
  resources: Map<string, ResourceRef>
  selectableIds: Set<string>
}

function addNode(b: Builder, node: Omit<DisplayNode, 'size'>, ref: ResourceRef): DisplayNode {
  const full: DisplayNode = { ...node, size: nodeSize(node) }
  b.nodes.push(full)
  b.selectableIds.add(full.id)
  const key = resourceKey(full.kind, full.resourceId)
  if (!b.resources.has(key)) b.resources.set(key, ref)
  return full
}

function addEdge(b: Builder, sourceId: string, targetId: string, style: DisplayEdge['style']) {
  b.edges.push({ id: `${sourceId}->${targetId}`, sourceId, targetId, style })
}

function networkMeta(network: Network): string[] {
  const meta: string[] = []
  // 0도 값이다 — undefined만 생략(FR-028)
  if (network.mtu !== undefined) meta.push(`MTU ${network.mtu}`)
  if (network.shared === true) meta.push('공유 네트워크')
  if (network.external === true) meta.push('외부 네트워크')
  return meta
}

function toSubnetRows(network: Network): SubnetRow[] {
  return network.subnets.map((subnet) => ({
    id: subnet.id,
    name: subnet.name,
    cidr: subnet.cidr,
    gatewayIp: subnet.gatewayIp,
    // 같은 VM에 포트가 여럿이면 각 포트 행이 유지된다(vmId 동일).
    ports: subnet.ports.map<PortRow>((port) => ({
      portId: port.portId,
      vmId: port.vmId,
      vmName: port.vmName,
      ipAddress: port.ipAddress,
      macAddress: port.macAddress,
      status: presentResourceStatus(port.status),
    })),
  }))
}

function addNetworkCard(b: Builder, network: Network, path: string[], parentId: string, groupId: string | undefined) {
  return addNode(
    b,
    {
      id: displayNodeId('network', [...path, 'network', network.id]),
      layer: 'network',
      kind: 'network',
      resourceId: network.id,
      variant: 'card-network',
      label: KIND_LABELS.network,
      name: network.name,
      status: presentResourceStatus(network.status),
      meta: networkMeta(network),
      parentId,
      groupId,
      subnets: toSubnetRows(network),
      vms: undefined,
    },
    { kind: 'network', data: network },
  )
}

function routerMeta(router: Router): string[] {
  const meta: string[] = []
  if (router.staticRouteCount !== undefined) meta.push(`정적 경로 ${router.staticRouteCount}`)
  if (router.adminStateUp !== undefined) meta.push(`관리 상태 ${router.adminStateUp ? '활성' : '비활성'}`)
  return meta
}

function addRouterSubtree(
  b: Builder,
  router: Router,
  path: string[],
  parentId: string,
  groupId: string | undefined,
  edgeStyle: DisplayEdge['style'],
) {
  const routerPath = [...path, 'router', router.id]
  const routerNode = addNode(
    b,
    {
      id: displayNodeId('network', routerPath),
      layer: 'network',
      kind: 'router',
      resourceId: router.id,
      variant: 'node',
      label: KIND_LABELS.router,
      name: router.name,
      status: presentResourceStatus(router.status),
      meta: routerMeta(router),
      parentId,
      groupId,
      subnets: undefined,
      vms: undefined,
    },
    { kind: 'router', data: router },
  )
  addEdge(b, parentId, routerNode.id, edgeStyle)

  // TOPOLOGY-API-UI-DIFF-008: 그룹 소속은 배열 위치로 결정했다. routers[] 항목의 gateway가 null이면
  // 게이트웨이 노드만 생략한다(계약 모순은 api-ui-differences에 기록).
  if (router.externalGateway !== null) {
    const gw = router.externalGateway
    const gwNode = addNode(
      b,
      {
        id: displayNodeId('network', [...routerPath, 'gateway', gw.networkId]),
        layer: 'network',
        kind: 'gateway',
        resourceId: gw.networkId,
        variant: 'node',
        label: KIND_LABELS.gateway,
        name: gw.networkName,
        status: undefined,
        meta: gw.ipAddress === '' ? [] : [gw.ipAddress],
        parentId: routerNode.id,
        groupId,
        subnets: undefined,
        vms: undefined,
      },
      { kind: 'gateway', data: gw },
    )
    addEdge(b, routerNode.id, gwNode.id, 'solid')
  }

  for (const network of router.networks) {
    const card = addNetworkCard(b, network, routerPath, routerNode.id, groupId)
    addEdge(b, routerNode.id, card.id, 'solid')
  }
}

function addGroup(b: Builder, group: DisplayGroup) {
  b.groups.push(group)
}

function buildNetworkLayer(b: Builder, projects: NetworkProject[]) {
  projects.forEach((project, index) => {
    // 동명 프로젝트가 있어도 id 경로가 다르므로 충돌 없음. id까지 같으면 인덱스로 분리한다.
    const path = ['proj', project.id, String(index)]
    const projectNode = addNode(
      b,
      {
        id: displayNodeId('network', path),
        layer: 'network',
        kind: 'project',
        resourceId: project.id,
        variant: 'node',
        label: KIND_LABELS.project,
        name: project.name,
        status: undefined,
        meta: [],
        parentId: undefined,
        groupId: undefined,
        subnets: undefined,
        vms: undefined,
      },
      { kind: 'project', data: project },
    )

    for (const router of project.routers) {
      addRouterSubtree(b, router, path, projectNode.id, undefined, 'solid')
    }

    if (project.routersWithoutGateway.length > 0) {
      const groupId = displayNodeId('network', [...path, 'group', 'routers-without-gateway'])
      const childIds: string[] = []
      for (const router of project.routersWithoutGateway) {
        const before = b.nodes.length
        addRouterSubtree(b, router, [...path, 'nogw'], groupId, groupId, 'dashed')
        childIds.push(b.nodes[before].id)
      }
      addGroup(b, {
        id: groupId,
        layer: 'network',
        kind: 'routers-without-gateway',
        title: GROUP_TITLES['routers-without-gateway'],
        parentNodeId: projectNode.id,
        childNodeIds: childIds,
      })
      addEdge(b, projectNode.id, groupId, 'dashed')
    }

    if (project.unconnectedNetworks.length > 0) {
      const groupId = displayNodeId('network', [...path, 'group', 'unconnected-networks'])
      const childIds = project.unconnectedNetworks.map((network) => {
        const card = addNetworkCard(b, network, [...path, 'unconnected'], groupId, groupId)
        addEdge(b, groupId, card.id, 'dashed')
        return card.id
      })
      addGroup(b, {
        id: groupId,
        layer: 'network',
        kind: 'unconnected-networks',
        title: GROUP_TITLES['unconnected-networks'],
        parentNodeId: projectNode.id,
        childNodeIds: childIds,
      })
      addEdge(b, projectNode.id, groupId, 'dashed')
    }

    if (project.externalNetworks.length > 0) {
      const groupId = displayNodeId('network', [...path, 'group', 'external-networks'])
      const childIds = project.externalNetworks.map((network) => {
        const card = addNetworkCard(b, network, [...path, 'external'], groupId, groupId)
        addEdge(b, groupId, card.id, 'dashed')
        return card.id
      })
      addGroup(b, {
        id: groupId,
        layer: 'network',
        kind: 'external-networks',
        title: GROUP_TITLES['external-networks'],
        parentNodeId: projectNode.id,
        childNodeIds: childIds,
      })
      addEdge(b, projectNode.id, groupId, 'dashed')
    }
  })
}

// TOPOLOGY-API-UI-DIFF-018: 캡처에 컴퓨트 노드 형태가 없어 네트워크 카드 규격을 준용한다(VM은 카드 내부 행).
function buildComputeLayer(b: Builder, compute: ComputeLayer) {
  compute.zones.forEach((zone, zoneIndex) => {
    const zonePath = ['zone', zone.name, String(zoneIndex)]
    const zoneNode = addNode(
      b,
      {
        id: displayNodeId('compute', zonePath),
        layer: 'compute',
        kind: 'zone',
        resourceId: zone.name,
        variant: 'node',
        label: KIND_LABELS.zone,
        name: zone.name,
        status: presentAvailability(zone.available),
        meta: [`물리노드 ${zone.hosts.length}`],
        parentId: undefined,
        groupId: undefined,
        subnets: undefined,
        vms: undefined,
      },
      { kind: 'zone', data: zone },
    )

    for (const host of zone.hosts) {
      const hostPath = [...zonePath, 'host', host.name]
      const hostNode = addNode(
        b,
        {
          id: displayNodeId('compute', hostPath),
          layer: 'compute',
          kind: 'host',
          resourceId: host.name,
          variant: 'node',
          label: KIND_LABELS.host,
          name: host.name,
          status: presentHostState(host.state),
          meta: [],
          parentId: zoneNode.id,
          groupId: undefined,
          subnets: undefined,
          vms: undefined,
        },
        { kind: 'host', data: host },
      )
      addEdge(b, zoneNode.id, hostNode.id, 'solid')

      for (const project of host.projects) {
        const cardId = displayNodeId('compute', [...hostPath, 'project', project.id])
        const card = addNode(
          b,
          {
            id: cardId,
            layer: 'compute',
            kind: 'project',
            resourceId: project.id,
            variant: 'card-project-vms',
            label: KIND_LABELS.project,
            name: project.name,
            status: undefined,
            meta: [],
            parentId: hostNode.id,
            groupId: undefined,
            subnets: undefined,
            vms: project.vms.map((vm) => ({
              displayId: vmRowId(cardId, vm.id),
              id: vm.id,
              name: vm.name,
              status: presentVmStatus(vm.status),
            })),
          },
          { kind: 'project', data: project },
        )
        addEdge(b, hostNode.id, card.id, 'solid')
        for (const vm of project.vms) {
          b.selectableIds.add(vmRowId(cardId, vm.id))
          const key = resourceKey('vm', vm.id)
          if (!b.resources.has(key)) b.resources.set(key, { kind: 'vm', data: vm })
        }
      }
    }
  })

  if (compute.projectsWithoutVm.length > 0) {
    const groupId = displayNodeId('compute', ['group', 'projects-without-vm'])
    const childIds = compute.projectsWithoutVm.map((project, i) => {
      const node = addNode(
        b,
        {
          id: displayNodeId('compute', ['novm', project.id, String(i)]),
          layer: 'compute',
          kind: 'project',
          resourceId: project.id,
          variant: 'node',
          label: KIND_LABELS.project,
          name: project.name,
          status: undefined,
          meta: ['VM 없음'],
          parentId: groupId,
          groupId,
          subnets: undefined,
          vms: undefined,
        },
        { kind: 'project', data: project },
      )
      addEdge(b, groupId, node.id, 'dashed')
      return node.id
    })
    addGroup(b, {
      id: groupId,
      layer: 'compute',
      kind: 'projects-without-vm',
      title: GROUP_TITLES['projects-without-vm'],
      parentNodeId: undefined,
      childNodeIds: childIds,
    })
  }
}

/**
 * visibility는 어떤 레이어를 모델에 포함할지만 결정한다 — 데이터 재조회와 무관(FR-017).
 */
export function buildGraphModel(tree: TopologyTree, visibility: LayerVisibility): GraphModel {
  const b: Builder = { nodes: [], edges: [], groups: [], resources: new Map(), selectableIds: new Set() }
  if (visibility.network) buildNetworkLayer(b, tree.network.projects)
  if (visibility.compute) buildComputeLayer(b, tree.compute)
  return b
}

export function isTreeEmpty(tree: TopologyTree): boolean {
  return (
    tree.network.projects.length === 0 && tree.compute.zones.length === 0 && tree.compute.projectsWithoutVm.length === 0
  )
}
