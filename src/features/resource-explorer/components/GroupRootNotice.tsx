import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useRoleAreasQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerTreeItem } from '../types/explorer'
import AreaListSection from './AreaListSection'

interface GroupRootNoticeProps {
  variant: 'physicalRoot' | 'vmRoot'
  roleName: string
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/**
 * PHYSICAL_ROOT("노드")·VM_ROOT("가상머신") 선택 화면 (RESOURCE-EXPLORER-UI-DESIGN-012 — Figma 미정의).
 * 전용 API가 없어 역할 화면의 자원 영역 목록(`role/{roleName}/areas`, 전체 kind)을 안내와 함께 재표시한다.
 * 서버 kind 필터 파라미터가 없어(B-2) 행을 클라이언트에서 걸러내지 않는다 — 부분 페이지 필터는 건수·페이지가 어긋난다.
 */
export default function GroupRootNotice({ variant, roleName, treeItems, onSelectTreeId }: GroupRootNoticeProps) {
  const listState = useListQueryState(SORT_FIELDS.areas)
  const areas = useWidgetQuery(useRoleAreasQuery(roleName, listState.list, true), explorerErrorMessage)
  const resolveAreaTreeId = (areaId: string): string | null =>
    treeItems.find((item) => (item.type === 'MDC' && (item.mdcId === areaId || item.resourceId === areaId)) || (item.type === 'NAMESPACE' && item.resourceId === areaId))?.id ?? null

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="rounded-md border border-gray-75 bg-gray-10 px-4 py-3 text-[13px] font-medium text-gray-600" role="status">
        {variant === 'physicalRoot' ? '노드 그룹(MDC)' : '가상머신 Namespace'} 요약 API가 없어 역할의 자원 영역 목록을 표시합니다. 종류(MDC·Namespace) 컬럼으로 구분해주세요.
      </div>
      <AreaListSection
        variant="areas"
        title="자원 영역"
        page={areas.data}
        status={areas.status}
        listState={listState}
        resolveTreeId={(item) => resolveAreaTreeId(item.areaId)}
        onSelectTreeId={onSelectTreeId}
      />
    </div>
  )
}
