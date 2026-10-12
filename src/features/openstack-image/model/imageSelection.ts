/**
 * 목록 선택 상태의 순수 규칙 (specs/030 research R-15, FR-020·023, contracts/ui-contract.md §7).
 * 페이지 컴포넌트의 effect·updater가 이 함수들만 호출하므로 "검색·페이지 전환 후 잘못된 행 강조"
 * 회귀를 node 테스트로 잡을 수 있다(tests/openstack-image/imageSelection.test.ts).
 * 029 `flavorSelection.ts`와 같은 규칙이지만 feature 간 import 금지로 재작성한다(R-12).
 * 세 번째 복제이므로 `shared/` 승격 후보다(plan 「남은 문제」) — 028·029 불변 요구로 이번에는 보류.
 * innogrid `RowSelection`은 `Record<string, boolean>` 형태다(설치본 d.ts 확인).
 */
export type ImageRowSelection = Record<string, boolean>

/** 선택된 첫 ID. 없으면 null */
export function selectedIdOf(rowSelection: ImageRowSelection): string | null {
  return Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
}

/**
 * 선택 ID가 `visibleIds`(검색 필터 결과 **전체**, 현재 페이지 아님)에 없으면 해제한다.
 * 정렬·페이지 이동은 visibleIds를 바꾸지 않으므로 선택이 유지된다(R-15).
 * 변경이 없으면 입력 참조를 그대로 돌려줘 불필요한 재렌더를 막는다.
 */
export function reconcileSelection(
  rowSelection: ImageRowSelection,
  visibleIds: ReadonlySet<string>,
): ImageRowSelection {
  const selectedId = selectedIdOf(rowSelection)
  if (selectedId === null) return rowSelection
  return visibleIds.has(selectedId) ? rowSelection : {}
}

/** 같은 행 재클릭(모두 false가 되는 updater 결과)은 이전 선택을 유지한다(FR-020, 028·029 선례). */
export function keepCurrentIfEmpty(prev: ImageRowSelection, next: ImageRowSelection): ImageRowSelection {
  return Object.values(next).some(Boolean) ? next : prev
}
