# Contract: 레이아웃 컴포넌트 인터페이스

**Feature**: 002-layout-redesign

이 문서는 이번 기능이 만들거나 사용하는 UI 경계만 정의한다. 서버 API는 없다.

## A. 디자인 시스템에서 가져다 쓰는 컴포넌트

설치본 `@innogrid/ui@0.0.54`에서 확인한 시그니처만 적는다. 여기 없는 prop은 쓰지 않는다.

### `MainContainer`

```ts
{ children: ReactNode; className?: string }
```

`grid-template-columns: 248px minmax(0,1fr)` / `rows: 60px 1fr` / `height: 100vh`. 자식은 `MainHeader`·`MainNav`·`MainContent`만 두며 중간 래퍼로 감싸지 않는다(`LAY-SYS-MAIN-COMPOSITION`).

### `MainHeader`

```ts
{ children?: ReactNode; className?: string }
```

`height:60px; padding-left:14px; padding-right:16px; justify-content:space-between`. 배경은 지정하지 않으므로 `className`으로 GNB 다크 배경을 준다.

### `MainNav`

```ts
{ children?: ReactNode; className?: string }
```

`border-right:1px solid #e8e8e8; overflow-y:auto; height:100%`. 배경은 `className`으로 준다.

### `MainContent`

```ts
{ children: ReactNode; className?: string; breadcrumb?: ReactNode; title?: ReactNode }
```

`overflow-y:auto`. `breadcrumb`/`title` 미전달 시에도 58px + 28px 영역이 유지된다.

### `SearchInput`

```ts
{
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  variant?: 'default' | 'err'
  size?: 'small' | 'medium' | 'large'
  customSize?: { width?: number | string; height?: number | string }
  onSearch?: (value: string) => void
  errMessage?: string
  description?: string
  disabled?: boolean
} // + native input props, className·style 제외
```

이번 사용: `size="medium"`, `customSize={{ width: 220 }}`, controlled `value`/`onChange`. `onSearch` 미연결.

### `Badge`

```ts
{
  children: React.ReactNode
  color?: 'important' | 'error' | 'warning' | 'normal' | 'neutral' | 'purple' | 'pink'
} // + span props, className·style 제외
```

이번 사용: `color="neutral"`.

## B. 이번 기능이 만드는 컴포넌트

### `AppLayout`

```tsx
function AppLayout(): JSX.Element
```

props 없음. 라우터의 부모 라우트 `element`로만 쓴다.

```tsx
<MainContainer>
  <MainHeader className="…">  <Header />        </MainHeader>
  <MainNav    className="…">  <Navigation />    </MainNav>
  <MainContent>               <Outlet />        </MainContent>
</MainContainer>
```

자식 라우트가 바뀌어도 이 컴포넌트는 언마운트되지 않는다 → Navigation의 펼침 상태·스크롤 위치가 보존된다(FR-003).

### `Header`

```tsx
function Header(): JSX.Element
```

props 없음. 검색 입력값만 지역 상태로 가진다. 좌/중/우 3블록은 `MainHeader`의 `space-between`이 배치한다.

표시 전용이다 — 아이콘 클릭 핸들러를 붙이지 않는다. Figma에 클릭 후 열리는 패널·이동 대상·hover 상태가 정의되어 있지 않다.

### `Navigation`

```tsx
function Navigation(): JSX.Element
```

props 없음. 보유 상태는 `expandedGroups: Set<string>` 하나다(data-model 4).

### `NavigationItem`

```tsx
type NavigationItemProps = {
  item: MenuItem
  isActive: boolean      // leaf에만 true가 될 수 있다
  isExpanded: boolean    // 그룹이 펼쳐졌는지
  isAncestor: boolean    // 현재 경로의 조상 그룹인지
  onToggle: (path: string) => void
}
```

렌더 규칙:

- 그룹(`children` 있음) → `<button aria-expanded>`. 클릭 시 `onToggle`만 호출하고 이동하지 않는다(FR-009).
- leaf → `<Link to={item.path} aria-current={isActive ? 'page' : undefined}>`.

### `PlatformSelector`

```tsx
function PlatformSelector({ platform }: { platform: Platform }): JSX.Element
```

(2026-09-30 증분으로 변경) 현재 플랫폼의 `navLabel`과 상태 점 색을 표시한다. **여전히 표시 전용**이다 — 전환 조작은 Header의 `PlatformSwitcher`에서만 일어난다(FR-030). 상세는 [platform-switch.md](./platform-switch.md) §3.

### `PlatformSwitcher` (증분 2026-09-30)

Header 좌측 앱 버튼을 트리거로 하는 플랫폼 전환 UI. 디자인 시스템 `DropdownMenu`로 구성한다. 계약 전문은 [platform-switch.md](./platform-switch.md) §1.

## C. 라우터 계약

```tsx
createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <PlaceholderPage /> },
      ...flattenLeafItems().map((item) => ({ path: item.path.slice(1), element: <PlaceholderPage /> })),
      { path: '*', element: <PlaceholderPage /> },
    ],
  },
])
```

라우트 목록은 `menuTree`의 leaf에서 파생시킨다. 두 목록을 손으로 따로 관리하면 활성 표시가 조용히 어긋난다.
