# Contract: 플랫폼 전환 UI·상태 (증분 2026-09-30)

**Source of Truth**: Figma `593:79754`(전환 UI 닫힘 `591:78969` / 열림 `591:78970` + 패널 이미지 `591:78971`), `591:78891`(LNB CMP `591:78892` / Openstack `591:78943`). 디자인 시스템 근거는 research R-015-5(`DropdownMenu`), 상태 모델은 data-model 7~10.

관련 FR: FR-023~FR-035. 검증: quickstart P-1~P-14.

---

## 1. `PlatformSwitcher` — Header 좌측 앱 버튼 + 전환 패널

```tsx
// src/features/navigation/components/PlatformSwitcher.tsx (가칭)
function PlatformSwitcher(): JSX.Element
```

props 없음. 내부에서 `usePlatform()`과 `useNavigate()`를 쓴다.

> `Header.tsx`는 `shared/`에 있어 `features/`를 import할 수 없다(architecture 규칙, `AuthenticatedShell` 주석). 따라서 **`Header`가 `platformSwitcher?: ReactNode` 슬롯(또는 동등한 주입 수단)을 받고 `AuthenticatedShell`(app 계층)이 `<PlatformSwitcher />`를 주입**한다 — `onLogout` 주입과 같은 방식(specs/023 FR-013). 슬롯이 비어 있으면 현재처럼 동작 없는 앱 버튼을 렌더한다.

### 구성 (설치본 `DropdownMenu`)

```tsx
<DropdownMenu
  side="bottom"
  align="start"
  menus={[
    {
      label: '플랫폼',                              // DDM-LAYOUT-GROUP 그룹 제목
      groupItems: PLATFORMS.map((p) => ({
        label: p.label,                            // 'CMP' | 'Openstack'
        checked: p.id === current.id,              // DDM-LAYOUT-CHECKBOX — 현재 플랫폼 선택 표시
        onCheckedChange: () => {                   // DDM-INTERACTION-CHECK
          if (p.id !== current.id) navigate(p.entryPath)
        },
      })),
    },
  ]}
>
  <button type="button" aria-label="플랫폼 전환" aria-haspopup="menu" className="flex size-[32px] …">
    <img src={appIcon} alt="" aria-hidden className="size-[32px]" />
  </button>
</DropdownMenu>
```

| 항목 | 값 | 근거 |
|---|---|---|
| 트리거 | 기존 앱 버튼 마크업 그대로(32px, `gnb-app.svg`) | `DDM-LAYOUT-TRIGGER`; Figma 열림/닫힘 상태의 아이콘 동일(R-015-1) |
| 트리거 `aria-label` | `플랫폼 전환` (기존 `앱`에서 변경) | 동작이 생겼으므로 목적을 라벨에 반영 |
| 패널 위치 | 트리거 아래(`bottom`), 시작 정렬(`start`) | Figma 이미지: 앱 버튼 아래 좌측 정렬 |
| 그룹 제목 | `플랫폼` | Figma 이미지 상단 텍스트 |
| 항목 | `CMP`, `Openstack` 순 | Figma 이미지 순서; 사용자 확정 2개(FR-025) |
| 선택 표시 | `checked` → 설치본 `[data-state=checked]` (`#06f` 글자, `#f5f9ff` 배경) | `DDM-FEEDBACK-CHECKED`; 이미지의 파란 Bold + 연파랑 배경과 같은 계열 |
| 항목 아이콘 | 없음 | 래스터 이미지에만 존재, 벡터 자산 없음(R-015-5) |
| 열림/닫힘 | 비제어 기본. 항목 선택·바깥 클릭·Esc·트리거 재클릭으로 닫힘 | `DDM-INTERACTION-OPEN` |
| `zIndex` | 필요 시에만 지정. 기본은 미지정 | `DDM-SYS-LAYER` — 헤더 위에 떠야 하며 실측 후 결정 |
| `modal` | 미지정(false) | 배경 조작 허용이 기본 |

### 동작 규칙

1. 다른 플랫폼 항목 선택 → `navigate(entryPath)`(push). 패널 닫힘은 라이브러리 기본.
2. 현재 플랫폼 항목 선택 → 이동 없음. 패널 닫힘.
3. 콜백은 `onCheckedChange`를 쓴다. 구현 중 `onSelect`도 함께 호출되는지 실측해 중복 이동이 없도록 한다(R-015-10).
4. 이 컴포넌트는 플랫폼 상태를 **저장하지 않는다**. 선택 = 경로 이동이 전부다.

## 2. `usePlatform` — 현재 플랫폼 파생

```ts
// src/features/navigation/hooks/usePlatform.ts (가칭)
function usePlatform(): { platform: Platform }
function resolvePlatform(pathname: string): Platform   // 순수 함수, 테스트 가능
```

| 입력 `pathname` | 결과 |
|---|---|
| `/openstack` | openstack |
| `/openstack/compute/keypair` | openstack |
| `/openstackx` | **cmp** (세그먼트 경계 불일치) |
| `/`, `/dashboard/gpu`, `/unknown` | cmp |

기본값 cmp(FR-026). 알고리즘은 `useMenuActivation.matchesPrefix`와 동일한 경계 규칙.

## 3. `PlatformSelector` — LNB 상단 플랫폼 영역 (표시 전용)

```tsx
function PlatformSelector({ platform }: { platform: Platform }): JSX.Element
```

| 플랫폼 | 표기 | 점 색 | Figma |
|---|---|---|---|
| cmp | `CMP` | `#2AE3D4` (`--color-platform-active`, 기존) | `591:78893` |
| openstack | `OPENSTACK` | `#FF7500` (신규 토큰 `--color-platform-openstack`) | `591:78944` |

높이 58px·`px 25`·하단 보더·13px `gray/300` 라벨 `플랫폼`·10px 점·14px SemiBold `gray/900` — 기존 규격 불변(R-002). 클릭 동작 없음(FR-030).

## 4. `Navigation` — 플랫폼별 트리

```tsx
function Navigation(): JSX.Element   // 내부: const { platform } = usePlatform()
```

- `renderItems(platform.menuTree)`; `PlatformSelector platform={platform}`.
- `useMenuActivation`은 `platform.menuTree`를 대상으로 판정한다(FR-031). 시그니처 예: `useMenuActivation(platform.menuTree)`.
- `expandedGroups`는 유지(플랫폼 전환 시 초기화 없음, data-model 9).
- **빈 그룹(`children: []`)**: 기존 `Boolean(item.children)` 판정으로 그룹 렌더. 펼치면 자식 없는 `<ul>`. `NavigationItem` 변경 없음.
- **배포영역 드롭다운(R-015-4, D-1 확정 2026-09-30)**: `platform.id === 'openstack'`일 때만 `PlatformSelector` 아래에 렌더한다.

  ```tsx
  <div className="w-full border-b border-gray-50 p-[8px]">          {/* 591:78946: 48px, p 8, 하단 보더 gray/50 */}
    <Select size="medium" customSize={{ width: '100%' }} options={[]} isDisabled
            placeholder="배포영역을 선택해주세요." value={null} onChange={() => {}} />
  </div>
  ```

  표시 전용. API 호출·옵션·선택 동작 없음. `SelectProps`의 `isDisabled`·`placeholder`·`customSize`·`options`는 구현 시 설치본 `.d.ts`에서 재확인한다(specs/010·027 선례). 비활성 placeholder 색이 Figma `gray/200 #B8B8B8`과 다르면 컴포넌트 기본값을 따르고 R-015-10에 기록한다.

## 5. 라우터

```tsx
const cmpLeafRoutes = flattenLeafItems(menuTree).map(/* 기존 그대로: pageElements ?? PlaceholderPage, pageHandles */)
const openstackLeafRoutes = flattenLeafItems(openstackMenuTree).map((item) => ({
  path: item.path.slice(1),
  element: <NotImplementedPage />,     // pageElements 미조회 (FR-032), handle 없음 (FR-033)
}))

children: [
  { index: true, element: <Navigate to="/dashboard/gpu" replace /> },   // 기존
  ...cmpLeafRoutes,                                                       // 기존
  ...기존 상세 라우트,                                                     // 기존
  { path: 'openstack', element: <NotImplementedPage /> },                // 진입 경로 (FR-028)
  ...openstackLeafRoutes,
  { path: 'openstack/*', element: <NotImplementedPage /> },              // Openstack 폴백
  { path: '*', element: <PlaceholderPage /> },                            // 기존
]
```

## 6. `NotImplementedPage` — 미구현 안내 자리표시

```tsx
// src/pages/NotImplementedPage.tsx (가칭)
function NotImplementedPage(): JSX.Element
```

- Openstack 라우트 전용. 기존 `PlaceholderPage`(빈 div)와 분리하는 이유: 사용자가 "화면이 비었다"가 아니라 "아직 준비되지 않았다"를 알 수 있어야 하고, CMP 폴백(`*`)의 동작은 바꾸지 않기 위해서다.
- 내용: 안내 문구 1줄(예: `준비 중인 화면입니다.`). Figma 정의가 없어 최소 표현이며 디자이너 확정 시 교체(R-015-9-4). 디자인 시스템 컴포넌트 사용 여부는 문구 확정 후 판단(빈 상태 컴포넌트가 MCP 목록에 없다 — `list_components` 46종 중 Empty/NoData 없음).
- handle 없음 → `MainContent`의 breadcrumb·title 슬롯이 비어 있다(FR-033).

## 7. 디자인 토큰

| 토큰 | 값 | 출처 | 상태 |
|---|---|---|---|
| `--color-platform-active` | `#2AE3D4` | CMP 점 | 기존 |
| `--color-platform-openstack` | `#FF7500` | Openstack 점 (`I591:78944;4861:17711;4861:17680`, raw hex — 변수 바인딩 없음) | **신규** |

전환 패널 색(`#06f`, `#f5f9ff`, `#525252` 테두리)은 설치본 CSS가 제공하므로 토큰을 추가하지 않는다.

## 8. 자산

| 자산 | 처리 |
|---|---|
| `menu/compute.svg`, `menu/storage.svg`, `menu/system-infra.svg` | Figma에서 내려받아 신규 저장(24px, `#666666` 단색) |
| `menu/network.svg` | 재사용(path 동일 확인, R-015-3) |
| `gnb-app.svg` | 재사용(열림/닫힘 동일) |
| 플랫폼 컬러 아이콘 | 없음(래스터만 존재) |

## 9. 수락 조건 요약 (FR ↔ 시나리오)

| 조건 | FR | quickstart |
|---|---|---|
| 기본 CMP: `/` 진입·로그인 직후 → CMP 메뉴, 기존과 동일 | FR-026 | P-1 |
| 앱 버튼 → 패널 열림, `플랫폼` 제목 + CMP(선택)·Openstack | FR-023, FR-025 | P-2 |
| 바깥 클릭·Esc·재클릭 → 닫힘, 플랫폼 불변 | FR-024 | P-3 |
| Openstack 선택 → `/openstack`, Openstack 메뉴·`OPENSTACK`·주황 점, 미구현 안내 | FR-028, FR-029, FR-030, FR-032 | P-4 |
| Openstack 리프 클릭 → 이동·선택 상태·`컴퓨트` 펼침·미구현 안내·breadcrumb 없음 | FR-031, FR-032, FR-033 | P-5 |
| 빈 그룹 클릭 → 펼침/접힘만, 이동 없음 | FR-029 | P-6 |
| 새로고침(Openstack 리프) → 동일 상태 | FR-027 | P-7 |
| 직접 URL(`/openstack/compute/image`) → Openstack 메뉴 + 선택 | FR-027 | P-8 |
| 뒤로/앞으로 (CMP ↔ Openstack 경로) → 메뉴가 경로에 따라 바뀜 | FR-027 | P-9 |
| CMP 재선택 → `/` → `/dashboard/gpu`, CMP 메뉴 | FR-028 | P-10 |
| Openstack에서 로그아웃 → `/login`; 재로그인 → `returnTo`의 Openstack 경로 복귀 | FR-035 | P-11, P-12 |
| CMP 회귀 없음(라벨·순서·element·handle) | FR-026, SC-011 | P-13 |
| `/openstack/unknown` → Openstack 메뉴, 선택 없음, 미구현 안내 | FR-014 확장 | P-14 |
