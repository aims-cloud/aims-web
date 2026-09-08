import { GROUP_HEADER_HEIGHT } from '../../model/layoutConstants'
import type { PositionedGroup } from '../../types/topology'

interface GroupBoxProps {
  group: PositionedGroup
}

/** 별도 그룹 박스 3+1종 (FR-011·FR-015). 캡처의 "그룹 · 라우터 미연결 네트워크" 헤더를 따른다. */
export default function GroupBox({ group }: GroupBoxProps) {
  return (
    <div
      data-testid={`topology-group-${group.id}`}
      aria-label={`그룹 ${group.title} (${group.childNodeIds.length})`}
      className="absolute rounded border border-dashed border-gray-200 bg-gray-10/60"
      style={{ left: group.x, top: group.y, width: group.width, height: group.height }}
    >
      <div className="flex items-center gap-2 px-3 text-[12px] text-gray-600" style={{ height: GROUP_HEADER_HEIGHT }}>
        <span className="text-gray-300">그룹</span>
        <span className="truncate font-medium" title={group.title}>
          {group.title}
        </span>
        <span className="text-gray-300">{group.childNodeIds.length}</span>
      </div>
    </div>
  )
}
