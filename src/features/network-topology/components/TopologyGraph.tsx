import nodeDbIcon from '../assets/node-db.svg'
import nodeInstanceIcon from '../assets/node-instance.svg'
import nodeNetworkExternalIcon from '../assets/node-network-external.svg'
import nodeNodeIcon from '../assets/node-node.svg'
import nodeServerIcon from '../assets/node-server.svg'
import type { TopologyLinkView, TopologyNodeType, TopologyNodeView } from '../types/topology'

interface TopologyGraphProps {
  nodes: TopologyNodeView[]
  links: TopologyLinkView[]
  /** 접근성 라벨용 토폴로지명. */
  topologyName: string
}

/** Figma 1:38727 기준 노드 원형 배경 크기. */
const NODE_SIZE = 40
/** 라벨 영역(gap 4px + 13px 텍스트 라인) 여유 높이. */
const LABEL_SPACE = 24

const NODE_ICONS: Record<TopologyNodeType, string> = {
  instance: nodeInstanceIcon,
  db: nodeDbIcon,
  'network-external': nodeNetworkExternalIcon,
  node: nodeNodeIcon,
  server: nodeServerIcon,
}

/** 유형별 아이콘 실측 크기 — Figma 1:38727의 inset 정의를 px로 환산한 값. */
const NODE_ICON_SIZE_CLASSES: Record<TopologyNodeType, string> = {
  instance: 'h-[21px] w-[21px]',
  db: 'h-[22px] w-[18px]',
  'network-external': 'h-[21px] w-5',
  node: 'h-[21px] w-5',
  server: 'h-5 w-5',
}

/**
 * 토폴로지 구성 그래프 — 직접 구현 (specs/004-network-topology/research.md §3.1).
 * innogrid-ui에 그래프/캔버스 컴포넌트가 없음을 MCP·설치본에서 확인했다.
 * mock 좌표 고정 배치의 정적 표시만 담당하며 인터랙션은 없다(FR-013).
 * 연결선은 SVG 레이어, 노드는 절대 배치 HTML로 그린다(contracts/ui-contract.md).
 */
export default function TopologyGraph({ nodes, links, topologyName }: TopologyGraphProps) {
  const nodeById = new Map(nodes.map((node) => [node.id, node]))
  const width = Math.max(0, ...nodes.map((node) => node.position.x + NODE_SIZE))
  const height = Math.max(0, ...nodes.map((node) => node.position.y + NODE_SIZE + LABEL_SPACE))

  return (
    <div
      role="img"
      aria-label={`${topologyName} 토폴로지 구성도`}
      data-testid="topology-graph"
      className="relative"
      style={{ width, height }}
    >
      <svg className="absolute inset-0" width={width} height={height} aria-hidden="true">
        {links.map((link) => {
          const source = nodeById.get(link.sourceId)
          const target = nodeById.get(link.targetId)
          if (source === undefined || target === undefined) return null
          return (
            <line
              key={link.id}
              x1={source.position.x + NODE_SIZE / 2}
              y1={source.position.y + NODE_SIZE / 2}
              x2={target.position.x + NODE_SIZE / 2}
              y2={target.position.y + NODE_SIZE / 2}
              stroke="var(--color-gray-75)"
              strokeWidth={1}
            />
          )
        })}
      </svg>
      {nodes.map((node) => (
        <div
          key={node.id}
          data-testid={`topology-node-${node.id}`}
          className="absolute flex flex-col items-center gap-1"
          style={{ left: node.position.x, top: node.position.y }}
        >
          <div className="flex size-10 items-center justify-center rounded-full bg-gray-25">
            <img
              src={NODE_ICONS[node.type]}
              alt={node.type}
              className={NODE_ICON_SIZE_CLASSES[node.type]}
            />
          </div>
          {node.label !== null && (
            <span className="whitespace-nowrap text-[13px] font-medium text-gray-900">
              {node.label}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
