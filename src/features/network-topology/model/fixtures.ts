import type { TopologyLinkView, TopologyNodeView, TopologyView } from '../types/topology'

/**
 * 토폴로지 관리 mock fixture (specs/004-network-topology/data-model.md 규약).
 * 화면 표시용 데이터일 뿐 API 계약이 아니며, 지연·비동기·실패 시뮬레이션을
 * 두지 않는다(FR-021). 브라우저 새로고침 시 이 초기값으로 복원된다(FR-019).
 */

/** Figma 1:38727의 그래프 배치를 근사 좌표로 재현한 노드 구성 (5개 유형 전부 포함). */
const SAMPLE_NODES: TopologyNodeView[] = [
  { id: 'n-external', type: 'network-external', label: 'external', position: { x: 160, y: 0 } },
  { id: 'n-instance', type: 'instance', label: null, position: { x: 0, y: 24 } },
  { id: 'n-db', type: 'db', label: null, position: { x: 60, y: 120 } },
  { id: 'n-server', type: 'server', label: null, position: { x: 207, y: 140 } },
  { id: 'n-node', type: 'node', label: null, position: { x: 310, y: 60 } },
]

const SAMPLE_LINKS: TopologyLinkView[] = [
  { id: 'l-1', sourceId: 'n-external', targetId: 'n-instance' },
  { id: 'l-2', sourceId: 'n-external', targetId: 'n-db' },
  { id: 'l-3', sourceId: 'n-external', targetId: 'n-server' },
  { id: 'l-4', sourceId: 'n-external', targetId: 'n-node' },
]

/** 링크 없이 노드만 존재하는 구성 (edge case: 연결 없는 토폴로지). */
const UNLINKED_NODES: TopologyNodeView[] = [
  { id: 'n-web', type: 'server', label: 'web-01', position: { x: 0, y: 0 } },
  { id: 'n-was', type: 'server', label: 'was-01', position: { x: 120, y: 0 } },
  { id: 'n-storage', type: 'db', label: 'storage', position: { x: 60, y: 100 } },
]

function createBulkTopology(index: number): TopologyView {
  const padded = String(index).padStart(2, '0')
  return {
    id: `topology-${padded}`,
    name: `web-service-${padded}`,
    backgroundFileName: index % 3 === 0 ? null : `background-${padded}.png`,
    description: index % 4 === 0 ? null : `web-service-${padded} 구성도`,
    createdAt: `2025-10-${String((index % 28) + 1).padStart(2, '0')} 16:52:37`,
    nodes: [
      { id: 'n-1', type: 'server', label: null, position: { x: 0, y: 0 } },
      { id: 'n-2', type: 'db', label: null, position: { x: 140, y: 80 } },
    ],
    links: [{ id: 'l-1', sourceId: 'n-1', targetId: 'n-2' }],
  }
}

export const TOPOLOGY_FIXTURES: TopologyView[] = [
  {
    id: 'topology-sample',
    name: 'Sample',
    backgroundFileName: 'test',
    description: null,
    createdAt: '2025-10-20 16:52:37',
    nodes: SAMPLE_NODES,
    links: SAMPLE_LINKS,
  },
  {
    id: 'topology-unlinked',
    name: 'standalone-servers',
    backgroundFileName: 'datacenter.png',
    description: '연결 관계가 아직 정의되지 않은 서버 그룹',
    createdAt: '2025-11-03 09:15:02',
    nodes: UNLINKED_NODES,
    links: [],
  },
  {
    id: 'topology-empty',
    name: 'empty-topology',
    backgroundFileName: null,
    description: '요소가 아직 추가되지 않은 토폴로지',
    createdAt: '2025-11-10 18:40:55',
    nodes: [],
    links: [],
  },
  {
    id: 'topology-long-name',
    name: 'very-long-topology-name-for-checking-ellipsis-behavior-in-table-cell',
    backgroundFileName: 'long-background-file-name-for-ellipsis-check.png',
    description:
      '셀 폭보다 긴 설명이 말줄임 처리되는지 확인하기 위한 행이다. 내용이 길어지면 레이아웃을 깨뜨리지 않아야 한다.',
    createdAt: '2025-12-01 08:00:00',
    nodes: [],
    links: [],
  },
  ...Array.from({ length: 22 }, (_, i) => createBulkTopology(i + 1)),
]
