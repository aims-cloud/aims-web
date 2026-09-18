import type { CategoryScope } from '../api/resourceExplorerApi'
import type { ExplorerSelection } from './explorerSelection'

/**
 * 선택 문맥 → 카테고리 조회 스코프 (RESOURCE-EXPLORER-UI-DESIGN-020).
 *
 * 화면 컴포넌트가 `nodeId`·`nsId`·`vmId` 같은 스코프 필드명을 몰라도 되도록 변환을 이 한 곳에 모은다.
 * RESOURCE-EXPLORER-API-UI-DIFF-055: 노드와 VM의 카테고리 응답 schema가 동일해 화면을 공유할 수 있게 된 것이 전제다.
 *
 * `vmId`는 **순수 id**다(api-contract §13) — 트리 `resourceId` 원형을 넣으면 404가 된다.
 * 알람 스코프용 `vmResourceId`는 이 변환에 포함하지 않는다(용도가 다른 값이라 섞지 않는다).
 */
export function categoryScopeOf(selection: ExplorerSelection): CategoryScope | null {
  switch (selection.kind) {
    case 'nodeCategory':
    case 'fsMount':
    case 'gpuDevice':
      return { kind: 'node', nodeId: selection.nodeId }
    case 'physicalHost':
      return { kind: 'node', nodeId: selection.nodeId }
    case 'vm':
    case 'vmCategory':
    case 'vmFsMount':
      return { kind: 'vm', roleName: selection.roleName, nsId: selection.nsId, infraId: selection.infraId, vmId: selection.vmId }
    default:
      return null
  }
}

/** 스코프 종류별 라벨 — 빈 상태·오류 문구에서 대상을 밝힐 때 쓴다 */
export function scopeLabel(scope: CategoryScope): string {
  return scope.kind === 'node' ? '노드' : '가상머신'
}
