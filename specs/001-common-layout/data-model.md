# Phase 1 Data Model: 공통 레이아웃

**Date**: 2026-08-26 | **Plan**: [plan.md](./plan.md)

이번 기능에는 서버 데이터·영속 저장소가 없다. 모델은 모두 클라이언트 상수와 파생 상태다.

## MenuItem

Navigation 트리의 단위. `src/features/navigation/types/menu.ts`

| 필드 | 타입 | 설명 |
|---|---|---|
| `path` | `string` | 절대 경로. **고유 식별자**이며 React key로 사용한다. 그룹 항목에서는 자식 경로의 접두어 역할만 한다(R-005) |
| `label` | `string` | Figma에 정의된 표시 텍스트 |
| `depth` | `1 \| 2 \| 3` | 렌더링 규격(높이·패딩·인디케이터)을 결정한다 |
| `icon` | `ComponentType` (optional) | 1depth에만 존재. Figma 1depth 메뉴 아이콘 `24px` |
| `children` | `MenuItem[]` (optional) | 하위 항목. 존재하면 그룹, 없으면 리프 |

**규칙**
- `children`이 있으면 그룹이다 → 라우트를 등록하지 않고, chevron을 표시하며, 클릭 시 펼침/접힘을 토글한다.
- `children`이 없으면 리프다 → 라우트를 등록하고, 클릭 시 이동한다.
- `depth`는 `children` 중첩 깊이와 항상 일치한다.
- `icon`은 `depth === 1`에서만 지정한다. 2depth·3depth에는 Figma상 아이콘이 없다.
- 형제 간 `label` 중복은 없으나 트리 전체에서는 중복이 존재한다(routes.md 참조). 따라서 `label`을 키로 쓰지 않는다.

전체 인스턴스 데이터는 [contracts/routes.md](./contracts/routes.md)에 정의되어 있고, `src/features/navigation/model/menuTree.ts`에 `MenuItem[]` 상수로 선언한다.

## MenuActivation (파생 상태)

현재 경로로부터 계산되는 값. 저장하지 않는다. `useMenuActivation` 훅이 반환한다.

| 필드 | 타입 | 설명 |
|---|---|---|
| `activePath` | `string \| null` | 선택 상태로 표시할 항목의 경로. 매칭 실패 시 `null` |
| `ancestorPaths` | `Set<string>` | `activePath`의 모든 조상 그룹 경로. 자동 펼침 대상(FR-014) |

**계산 규칙 (FR-008)**

1. 트리의 모든 **리프** 항목을 순회한다.
2. 현재 경로(`useLocation().pathname`)가 항목 경로와 같거나, 항목 경로 뒤에 `/`가 이어지는 형태로 시작하면 후보다.
   - 세그먼트 경계 확인이 필수다. `/asset`은 `/asset/physical`의 접두어이지만 `/assets-report`의 접두어는 아니다. 단순 `startsWith`는 오판한다.
3. 후보 중 경로가 가장 긴 것 **하나**를 `activePath`로 삼는다.
4. 후보가 없으면 `activePath`는 `null`이며 어떤 항목도 선택 상태가 아니다(spec Edge Cases).
5. `ancestorPaths`는 `activePath`를 가진 항목의 조상 그룹 경로들이다.

그룹은 활성 계산 대상이 아니다. 그룹이 선택 상태로 표시되는 일은 없으며 자동 펼침만 적용된다.

## ExpandedGroups (지역 상태)

사용자가 펼친 그룹의 경로 집합. `Navigation` 컴포넌트의 `useState<Set<string>>`.

**규칙 (FR-009, FR-014)**
- 초기값은 `ancestorPaths`다 — 진입 시 현재 위치의 조상이 펼쳐져 있어야 한다.
- 그룹 항목 클릭은 해당 경로를 집합에서 토글한다. 다른 그룹에 영향을 주지 않는다(다중 펼침).
- 경로가 바뀌어 `ancestorPaths`가 달라지면 새 조상을 집합에 **합집합으로 추가**한다. 사용자가 직접 펼친 그룹을 접지 않기 위해 대입이 아닌 합집합이어야 한다.
- 그룹의 펼침 여부 = `expandedGroups.has(group.path)`.

`AppLayout` 하위에서만 쓰이고 다른 페이지와 공유되지 않으므로 `useState`가 적절하다(CLAUDE.md 6장).

## HeaderElement

Header 구성 요소는 데이터 모델이 아니라 정적 마크업이다. FR-016이 정의한 요소를 Figma 순서대로 배치하며, 상태를 갖지 않는다. 클릭 동작이 없으므로(FR-011) 핸들러도 없다.
