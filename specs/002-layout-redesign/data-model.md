# Phase 1 Data Model: 공통 레이아웃 재구현

**Feature**: 002-layout-redesign | **Date**: 2026-08-31

서버 데이터가 없는 기능이다. 아래 모델은 모두 클라이언트 정적 데이터 또는 파생 상태다.

## 1. MenuItem — 메뉴 항목

`src/features/navigation/types/menu.ts`

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `path` | `string` | 예 | 절대 경로. 트리 전체에서 고유하며 React key로 쓴다. 그룹(1depth)은 라우트로 등록되지 않고 자식 경로의 접두어 역할만 한다. |
| `label` | `string` | 예 | Figma에 정의된 표시 문구 |
| `depth` | `MenuDepth` | 예 | 렌더링 규격 결정. `1` = 44px 행 + 아이콘 + chevron, `2` = 40px 행 + `pl 40` |
| `icon` | `string` | 아니오 | 1depth에만 존재하는 24px 아이콘 자산 URL(정적 import 결과) |
| `children` | `MenuItem[]` | 아니오 | 존재하면 그룹, 없으면 leaf |

```ts
export type MenuDepth = 1 | 2
```

**변경점**: 이전 모델의 `MenuDepth = 1 | 2 | 3`에서 `3`이 제거된다. 새 Figma LNB에 3depth가 없다(research R-002).

### 검증 규칙

- `depth === 1`인 항목만 `icon`을 가진다.
- `children`이 있으면 `depth === 1`이다(2depth는 항상 leaf).
- 모든 자식의 `path`는 부모 `path` + `/` 로 시작한다 — 이 불변식이 깨지면 `useMenuActivation`의 조상 판정이 조용히 실패한다.
- `path`는 소문자 하이픈 영문만 사용한다(FR-022).

## 2. MenuTree — 메뉴 트리 (정적 데이터)

`src/features/navigation/model/menuTree.ts` — `MenuItem[]`

새 Figma CMP variant 기준으로 1depth 8개 / 2depth 22개. 전체 라벨·경로 대응은 [contracts/routes.md](./contracts/routes.md).

파생 함수:

- `flattenLeafItems(): MenuItem[]` — 라우트 생성용 leaf 평탄화. 라우터가 이 목록으로 라우트를 만든다.

## 3. MenuActivation — 현재 위치 파생 상태

`src/features/navigation/hooks/useMenuActivation.ts`

| 필드 | 타입 | 설명 |
|---|---|---|
| `activePath` | `string \| null` | 선택 상태로 표시할 leaf 경로. 매칭 실패 시 `null` |
| `ancestorPaths` | `Set<string>` | `activePath`의 모든 조상 그룹 경로. 자동 펼침 대상 |

입력은 `useLocation().pathname` 하나뿐이다. 따라서 메뉴 클릭·주소 직접 입력·새로고침·브라우저 뒤/앞 이동에서 동일하게 동작한다(FR-011, FR-012).

### 판정 규칙 (승계, research R-011)

1. leaf 항목만 후보로 수집한다. 그룹은 선택 대상이 아니다.
2. 경로 일치는 `pathname === item.path || pathname.startsWith(item.path + '/')` — 세그먼트 경계에서만 성립한다. 단순 `startsWith`는 `/asset`이 `/assets-report`의 접두어라고 오판한다.
3. 후보가 여럿이면 `path` 길이가 가장 긴 하나만 선택한다.
4. 후보가 없으면 `activePath = null`, `ancestorPaths`는 빈 집합이다(FR-014).

## 4. ExpandedGroups — 그룹 펼침 상태

`Navigation` 컴포넌트의 지역 상태 `Set<string>`. 여러 페이지가 공유하지 않으므로 Zustand에 두지 않는다(Constitution IV).

### 상태 전이

| 계기 | 전이 |
|---|---|
| 최초 마운트 | `new Set(ancestorPaths)` — 현재 위치의 조상만 펼침, 나머지 전부 접힘(FR-013) |
| 그룹 행 클릭 | 해당 경로를 토글. 다른 그룹은 건드리지 않는다(FR-010) |
| 경로 변경 | 새 `ancestorPaths`를 **합집합으로** 더한다. 대입이 아니어야 사용자가 펼쳐 둔 그룹이 접히지 않는다(FR-010 + FR-012) |
| `AppLayout` 유지 | 자식 라우트만 교체되므로 `Navigation`이 언마운트되지 않아 상태가 보존된다(FR-003, SC-007) |

경로 변경 반영은 이펙트가 아니라 렌더 중에 수행한다. 이펙트에서 `setState`하면 조상 그룹이 한 프레임 접힌 채 먼저 그려진다.

## 5. 표시 상태 (파생, 저장하지 않음)

`NavigationItem`이 props에서 계산한다.

| 상태 | 조건 | Figma 표현 |
|---|---|---|
| normal | 그 외 | 배경 없음, 13px Medium, `gray/600` |
| selected (leaf) | `!isGroup && path === activePath` | 배경 `gray/50`, Bold, `#268EFF`, ellipsis |
| expanded-ancestor (group) | `isGroup && ancestorPaths.has(path)` | Bold, `gray/900`, chevron `open` |
| expanded (group) | `expandedGroups.has(path)` | chevron `open` |

Figma에 hover·focus·disabled 상태 정의가 없어 만들지 않는다(research R-012-4, R-012-6).

주의: 선행 명세 001의 R-004에는 LNB hover(`gray/50` 배경)가 있으나, 그것은 이전 Figma
파일(TabCloudit `K3qRxU9stf6u004snUry8c`)의 근거이며 이 명세로 이월하지 않는다.

---

## 6. NavigationItem 인터랙션 상태 (증분 R-014)

새 엔티티도, 새 저장 상태도 만들지 않는다. hover와 press는 **CSS 의사 클래스(`:hover` / `:active`)로만** 표현하며 React state로 올리지 않는다.

| 상태 | 출처 | 저장 위치 |
|---|---|---|
| `active` | `useMenuActivation().activePath` | 파생 (기존) |
| `ancestor` | `useMenuActivation().ancestorPaths` | 파생 (기존) |
| `expanded` | `Navigation`의 `expandedGroups` | 지역 state (기존) |
| `hover` | 브라우저 `:hover` | **없음** |
| `pressed` | 브라우저 `:active` | **없음** |

`useState`로 hover를 추적하면 행 22+8개가 포인터 이동마다 리렌더된다. CSS로 충분한 표현에 상태를 만들지 않는다(Constitution III·V).

`NavigationItemProps`는 변경되지 않는다.

### 그룹 자식의 마운트 규칙 변경

접힘 애니메이션을 위해 자식 `<ul>`은 접힌 상태에서도 DOM에 남는다(R-014-6). 접근성 등가성은 래퍼의 `inert`로 유지한다.

| | 변경 전 | 변경 후 |
|---|---|---|
| 접힌 그룹의 자식 | 언마운트 | 마운트 + `inert` + `grid-template-rows:0fr` |
| 탭 포커스 도달 | 불가 | 불가 (`inert`) |
| 접근성 트리 노출 | 안 됨 | 안 됨 (`inert`) |



---

## 7. Platform — 플랫폼 (증분 R-015, 2026-09-30)

`src/features/navigation/model/platform.ts` (가칭)

정적 상수다. 서버 조회·영속 저장이 없다(FR-025, FR-027).

```ts
export type PlatformId = 'cmp' | 'openstack'

export type Platform = {
  id: PlatformId
  /** 전환 UI 라벨 (Figma 593:79754 이미지: `CMP`, `Openstack`) */
  label: string
  /** LNB 플랫폼 영역 표기 (Figma 591:78893 `CMP`, 591:78944 `OPENSTACK`) */
  navLabel: string
  /** LNB 상태 점 색 토큰 (CMP `--color-platform-active` #2AE3D4, Openstack 신규 #FF7500) */
  dotColorClass: string
  /** 경로 접두어. CMP는 '' (기존 경로 보존), Openstack은 '/openstack' */
  pathPrefix: '' | '/openstack'
  /** 전환 UI에서 선택했을 때 이동하는 경로. CMP '/', Openstack '/openstack' */
  entryPath: string
  menuTree: MenuItem[]
}
```

| id | label | navLabel | pathPrefix | entryPath | menuTree |
|---|---|---|---|---|---|
| `cmp` | CMP | CMP | `''` | `/` (→ 기존 `Navigate to /dashboard/gpu`) | 기존 `menuTree` **그대로** |
| `openstack` | Openstack | OPENSTACK | `/openstack` | `/openstack` | `openstackMenuTree` (contracts/routes.md §Openstack) |

### 검증 규칙

- `PLATFORMS` 배열 순서 = 전환 UI 표시 순서 = Figma 이미지 순서(CMP → Openstack).
- Openstack 트리의 모든 `path`는 `'/openstack/'`로 시작한다. CMP 트리의 어떤 `path`도 `/openstack`으로 시작하지 않는다(접두어 충돌 금지 — 깨지면 플랫폼 판정이 어긋난다).
- 기본 플랫폼 = `cmp`. 판정 함수가 어떤 접두어에도 맞지 않으면 `cmp`를 돌려준다.

## 8. CurrentPlatform — 현재 플랫폼 (파생 상태)

`src/features/navigation/hooks/usePlatform.ts` (가칭)

| 필드 | 타입 | 설명 |
|---|---|---|
| `platform` | `Platform` | `pathname === '/openstack' \|\| pathname.startsWith('/openstack/')` 이면 openstack, 아니면 cmp. 세그먼트 경계 규칙은 `useMenuActivation`의 `matchesPrefix`와 동일 |

입력은 `useLocation().pathname`뿐이다. 따라서 전환 UI 선택·주소 직접 입력·새로고침·뒤로/앞으로·로그인 복귀(`returnTo`)에서 동일하게 동작한다(FR-027, research R-015-6). **저장하지 않는다** — Zustand·sessionStorage 사용 안 함.

## 9. 기존 엔티티에 미치는 변경

| 엔티티 | 변경 |
|---|---|
| `MenuItem` (1) | 타입 변경 없음. **`children: []`(빈 배열)를 허용**하고 의미를 "하위 미확인 그룹"으로 정의한다 — 그룹으로 렌더(chevron·펼침/접힘), 라우트 없음, 펼쳐도 자식 없음. `Boolean(item.children)`이 이미 빈 배열을 그룹으로 판정하므로 코드 변경 없이 성립한다. `flattenLeafItems`는 빈 그룹을 리프로 만들지 않는다(`children ? flatten(children) : [item]` → 빈 배열 반환) |
| `MenuTree` (2) | CMP 트리 변경 없음(FR-026). Openstack 트리 신설. `flattenLeafItems(items)`는 이미 인자를 받으므로 그대로 재사용 |
| `MenuActivation` (3) | 입력에 **현재 플랫폼의 트리**가 추가된다(`useMenuActivation(platform.menuTree)` 형태 또는 훅 내부에서 `usePlatform()` 호출). 알고리즘 불변. 다른 플랫폼 항목은 후보에 들어가지 않는다(FR-031) |
| `ExpandedGroups` (4) | 변경 없음. 두 플랫폼의 경로가 접두어로 분리돼 집합이 충돌하지 않는다. 플랫폼 전환 시 초기화하지 않는다 |
| 표시 상태 (5) | 변경 없음 |
| `PlatformSelector` 표시 | props 없음 → `platform: Platform`을 받아 `navLabel`·점 색을 렌더. 여전히 표시 전용(FR-030) |

## 10. PlatformSwitcher 상태 (전환 UI)

| 상태 | 출처 | 저장 위치 |
|---|---|---|
| 열림/닫힘 | `DropdownMenu` 비제어(`defaultOpen` 없음) 또는 제어 `open`/`onOpenChange` | 컴포넌트 지역(필요 시 `useState`). 전역화하지 않는다 |
| 현재 선택 항목 | `usePlatform().platform.id` | 파생 — `checked: item.id === current.id` |

전이:

| 계기 | 동작 |
|---|---|
| 앱 버튼 클릭 | 열림 토글(라이브러리 기본) |
| 다른 플랫폼 항목 선택 | `navigate(platform.entryPath)` → 경로 변경 → `usePlatform`이 새 플랫폼 파생 → Navigation 트리 교체. 패널은 라이브러리 기본으로 닫힘 |
| 현재 플랫폼 항목 선택 | 이동 없음. 패널 닫힘 |
| 바깥 클릭 / Esc | 닫힘(`DDM-INTERACTION-OPEN`) |
