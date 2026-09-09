import { DropdownMenu, type DropdownMenuData } from '@innogrid/ui'

export type ContextMenuState =
  | { kind: 'node'; id: string; x: number; y: number }
  | { kind: 'edge'; id: string; x: number; y: number }

interface NetworkMapContextMenuProps {
  menu: ContextMenuState | null
  onClose: () => void
  onEditNode: (virtualServerId: string) => void
  onEditEdge: (edgeId: string) => void
  onDeleteEdge: (edgeId: string) => void
}

/**
 * 노드·간선 컨텍스트 메뉴 (Figma 15:183754 — 드롭다운 메뉴 리스트).
 * innogrid DropdownMenu는 트리거 자식이 필수라 우클릭 좌표에 0x0 트리거를 두고 open을 제어한다
 * (research R-4, 003 FilterDropdown 제어 모드 선례). 캔버스 부모는 relative여야 한다.
 * VSG-API-UI-DIFF-018: "가상서버 노드 수정"은 대응 API·디자인이 없어 후속 동작을 열지 않는다(안내만).
 */
export default function NetworkMapContextMenu({
  menu,
  onClose,
  onEditNode,
  onEditEdge,
  onDeleteEdge,
}: NetworkMapContextMenuProps) {
  if (menu === null) return null

  const menus: DropdownMenuData[] =
    menu.kind === 'node'
      ? [{ label: '가상서버 노드 수정', onSelect: () => onEditNode(menu.id) }]
      : [
          { label: '연결 정보 수정', onSelect: () => onEditEdge(menu.id) },
          { label: '간선 삭제', color: 'negative', onSelect: () => onDeleteEdge(menu.id) },
        ]

  return (
    <DropdownMenu
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      menus={menus}
      modal={false}
      side="bottom"
      align="start"
    >
      <div
        aria-hidden="true"
        className="absolute size-0"
        style={{ left: menu.x, top: menu.y }}
      />
    </DropdownMenu>
  )
}
