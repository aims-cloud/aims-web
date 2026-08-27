# Contract: 레이아웃 컴포넌트 인터페이스

**디자인 시스템 계약 (Constitution Principle I)**: 이 기능의 UI는 `innogrid-ui@0.0.26`에 실재하는 컴포넌트를 우선 사용한다. 사용 대상과 직접 구현 사유는 [plan.md](../plan.md)의 "Figma → innogrid-ui Component Mapping"에 확정되어 있다. 이 문서에서 `<button>`·`<img>`·Tailwind로 기술된 부분은 모두 대응 컴포넌트 부재가 MCP·타입 정의로 확인된 항목이다.

이 기능이 노출하는 UI 계약이다. 다른 기능은 아래 두 가지만 알면 된다 — 라우트를 `AppLayout`의 자식으로 등록하는 방법, 그리고 메뉴 트리에 항목을 추가하는 방법.

## AppLayout

`src/shared/components/layout/AppLayout.tsx`

```ts
function AppLayout(): JSX.Element
```

Props 없음. 라우터의 부모 라우트 `element`로만 사용한다.

**구조 (R-007)**

```text
div  h-screen overflow-hidden flex flex-col
├── Header            shrink-0, 높이 60px
└── div               flex-1 min-h-0 flex
    ├── Navigation    shrink-0, 폭 248px, overflow-y-auto
    └── main          flex-1 min-h-0 overflow-y-auto  →  <Outlet />
```

**보장 사항**
- 라우트 전환 시 언마운트되지 않는다 — Header와 Navigation의 DOM과 Navigation 스크롤 위치, 펼침 상태가 유지된다(FR-006, SC-005).
- 문서(body) 세로 스크롤이 발생하지 않는다(FR-018).
- 콘텐츠는 `<main>` 안에만 렌더링되며 Header/Navigation 영역을 침범할 수 없다(FR-005).

**후속 기능의 사용법**: `src/app/router.tsx`의 `children` 배열에 라우트를 추가하기만 하면 된다. Header/Navigation 관련 작업은 필요 없다(SC-004).

## Header

`src/shared/components/layout/Header.tsx`

```ts
function Header(): JSX.Element
```

Props 없음. FR-016의 요소를 Figma 순서대로 배치한다. **표시 전용이다** — 클릭 핸들러, 열림 상태, 데이터 연동이 없다(FR-011).

**디자인 시스템 사용 (필수)**

| Header 요소 | 구현 |
|---|---|
| 메뉴 검색창 | `SearchInput` from `innogrid-ui` — `size={{ width: 220, height: 32 }}`. `onSearch`는 연결하지 않는다(FR-011). 동등한 Tailwind 마크업을 남겨두지 않는다 |
| 버전 뱃지 | `Badge` from `innogrid-ui` — `variant='outline'`, `color='neutral'` |
| 접기 토글·앱 그리드·액션 아이콘 4개 | `<button>` + Figma SVG. `IconButton`은 `icon` union에 해당 글리프가 없어 사용 불가(research.md R-009) |
| 솔루션 로고·프로필 | `<img>`/`<span>` + Figma SVG. 대응 컴포넌트 없음 |

Header 내부의 좌·중·우 배치는 Tailwind flex로 구성한다 — 구조적 레이아웃이므로 Principle I가 허용하는 범위다(research.md R-011).

접기 토글 아이콘은 렌더링되지만 동작하지 않는다(FR-015). `onClick`을 붙이지 않으며 비활성 처리도 하지 않는다 — Figma에 `disabled` 상태 정의가 없다.

## Navigation

`src/features/navigation/components/Navigation.tsx`

```ts
function Navigation(): JSX.Element
```

Props 없음. `menuTree` 상수와 `useMenuActivation()`을 직접 사용한다. 상단에 `PlatformSelector`(높이 58px, 표시 전용, FR-017)를 두고 그 아래 메뉴 목록을 렌더링한다.

`ExpandedGroups` 지역 상태를 소유한다(data-model.md).

## NavigationItem

`src/features/navigation/components/NavigationItem.tsx`

```ts
type NavigationItemProps = {
  item: MenuItem
  isActive: boolean
  isExpanded: boolean
  isAncestor: boolean
  onToggle: (path: string) => void
}
```

`item.children` 유무에 따라 렌더링이 갈린다.

| 구분 | 요소 | 동작 |
|---|---|---|
| 그룹 | `<button>` | `onToggle(item.path)`. chevron 표시, `isExpanded`에 따라 회전 |
| 리프 | `<Link to={item.path}>` | 라우터 이동. chevron 없음 |

**직접 구현 근거**: `MultiAccordion`의 innogrid-ui 명세가 "전체 화면 탐색·긴 폼 입력 등 지속 스크롤이 주된 목적일 때"를 비권장으로 규정하고, `Tree`는 설치본 0.0.26에 존재하지 않는다(research.md R-002, R-010). 따라서 이 컴포넌트는 Principle I의 예외 조항에 따른 직접 구현이다.

1depth 메뉴 아이콘은 `src/shared/assets/icons/menu/`의 SVG를 정적 `import`해 `<img>`로 렌더링한다. `dangerouslySetInnerHTML`은 사용하지 않는다(research.md R-012).

`item.depth`가 높이·좌측 패딩·인디케이터를 결정한다(research.md R-003). 3depth는 텍스트 앞에 `8×1.5px` 대시를 렌더링한다.

`isActive`는 리프에만 `true`가 될 수 있다. 그룹은 항상 `false`다(R-005).

**상태 우선순위**: `click` > `hover` > `normal`. 값은 research.md R-004에 확정되어 있다.

리프와 그룹의 `click` 표현이 다르다 — 리프는 `#E8E8E8` 배경 + `#A53FF4` Bold, 그룹은 배경 없이 `#1A1A1A` Bold다. 그룹의 `click`은 `ancestorPaths`에 포함될 때 적용한다.

## useMenuActivation

`src/features/navigation/hooks/useMenuActivation.ts`

```ts
function useMenuActivation(): {
  activePath: string | null
  ancestorPaths: Set<string>
}
```

`useLocation()`을 읽어 data-model.md의 계산 규칙을 적용한다. 브라우저 뒤로/앞으로, 새로고침, 주소 직접 입력에서 동일하게 동작한다 — 경로만을 입력으로 삼기 때문이다(FR-010).

세그먼트 경계 검사를 반드시 포함한다. `pathname === item.path || pathname.startsWith(item.path + '/')`.

## menuTree

`src/features/navigation/model/menuTree.ts`

```ts
export const menuTree: MenuItem[]
```

[contracts/routes.md](./routes.md)의 트리를 그대로 옮긴 상수다. **이 상수와 `router.tsx`의 라우트 목록은 같은 출처에서 파생되어야 한다** — 리프 경로가 어긋나면 활성 표시가 조용히 실패한다(SC-003). 라우트 배열을 `menuTree`에서 생성하는 것을 권장한다.
