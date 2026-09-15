# Research: GPU 대시보드

**Date**: 2026-08-31 | **Spec**: [spec.md](./spec.md) | **Figma 파일**: `PuiZBVgfA7nUCKunjFessY`

조사 방법 요약: ① Figma MCP `get_design_context`를 루트 노드 3개에 호출 → 3개 모두 컨텍스트 초과로 sparse 메타데이터 반환 → 주요 section 노드 단위로 분할 재조회(임의 구현 없음), ② `get_screenshot`으로 3개 상태 화면 확보, ③ innogrid-ui MCP `list_components` → 후보 16종 `get_component_props`/`get_component_examples`/`get_component_spec` 조회, ④ 설치본 `@innogrid/ui@0.0.54`의 `dist/exports/*.d.ts`·`dist/components/**/*.d.ts`·`dist/types/chart.d.ts` 직접 열람으로 교차 검증, ⑤ 기존 코드(router/AppLayout/menuTree/Header) 열람.

---

## R-001. Figma 노드 조사 기록

### 루트 노드 3개 (모두 1920×2325)

| 노드 | 상태 | 분할 조회한 section |
|---|---|---|
| `1:14127` | 기본 + 유형 드롭다운 열림 + 분포 hover 툴팁 | 필터 행 `1:17985`, 요약 카드 `1:18005`, 분포 카드 `1:18012`, Top5 카드 `1:18090`, 드롭다운 메뉴 `1:18100` |
| `1:19119` | Top5 차트 보기 + 범례형 hover 툴팁(15행) | 구조 동일 — 차트 상태·툴팁(`1:21883`)만 상이 |
| `1:20450` | 임계값 팝업 3종 열림 | 팝업 `1:22994`(활성)·`1:22995`(유휴)·`1:22996`(고활용, 슬라이더 2개) |

### 화면 구조 (공통, 콘텐츠 영역 1672px)

```
브레드크럼 행(h58, px24)  CMP > 대시보드 > GPU 대시보드
페이지 타이틀 "GPU 대시보드" (h28, 이후 콘텐츠 px24)
필터 행(h32): 드롭다운 180×32 ×5 (역할|배포영역|가상머신|유형|기간)
             우측: "자동 갱신" 텍스트 + 토글(42×26, 기본 on) | 세로 구분선 | 새로고침 아이콘(32×32)
요약 카드 행(h145): 자원 탐색기_카드 ×5 (각 315.2×145, gap 12)
구분선(수평)
분포 차트 행(h360): 자원 탐색기_모니터링_그래프_카드 ×2 (각 806×360, gap 12)
구분선(수평)
Top5 그리드: 관측_대시보드_GPU사용_top5_카드 ×6 (각 806×494, 2열 3행, gap 12)
[hidden] 탭_small_세트 + 테이블_좌우 + tertiary button — 3개 노드 모두 hidden → 범위 제외
```

### 주요 section 상세 (reference code에서 확인)

- **요약 카드** (`1:18005`): white bg, border `#dedede`, radius 6. 헤더(pt14 px14): 16px 아이콘 + 13px Medium 제목 + 우측 20×20 filter형 아이콘(임계값 트리거, 카드 1~3만). 본문(우측 정렬): 28px Bold 값 + 13px `#999` 보조 설명(`GPU Util > 10%` 등). 카드 4·5는 트리거 아이콘 없음, 보조 표기(783.3/1920GB, VM 01) 추가.
- **분포 차트 카드** (`1:18012`): 헤더 h52 px16, 제목 14px SemiBold. 차트 영역: Y축 레이블 "VRAM Utilization"(rotate-90, 12px `#999`), X축 레이블 "GPU Utilization", 축선은 border(`#dedede`). 하단 범례(px20 pb20): 10px 색 원 + 12px 라벨. 카드1 범례 [VM], 카드2 범례 [PassThrough, MIG, vGPU]. Figma 자체에는 데이터 포인트 없음(빈 차트 상태).
- **Top5 카드 리스트 보기** (`1:18090`): 헤더 h52(pl16 pr10): 14px SemiBold 제목 + 우측 아이콘 묶음(bg `#f2f2f2` radius 4, 32×32 아이콘 2개 = 리스트/그래프). 행(border `#dedede` radius 6, px16 py14): 좌측 14px SemiBold 이름(+ GPU 할당 단위 카드는 유형 Badge), 하단 13px `#999` 메타 "역할: … | 배포영역: … | 가상머신: …"(세로 구분선), 우측 24px SemiBold 값. **미수집 행**: bg `#f9f9f9`, border `#f2f2f2`, h74, 중앙 "미수집" 14px `#b8b8b8`.
- **Top5 카드 차트 보기** (`1:19119` 스크린샷): 시간축(12:08~12:13) 라인 차트, Y 0~100, 하단 색 원+라벨 범례 5개(항목 1~5). hover 툴팁: 제목 + [색 원, 라벨, 우측 정렬 값] 15행 2열(범례스타일_02).
- **필터 드롭다운** (`1:17985`): 180×32, radius 4, 내부 좌측 13px `#999` 라벨 → 값 영역: placeholder "선택해주세요."(`#b8b8b8`) 또는 "**N**(파랑 #06f SemiBold) 선택됨". active 상태 border `#525252`. 우측 16px arrow.
- **드롭다운 메뉴** (`1:18100`): white, border `#525252`, radius 4, shadow. 상단 구분 영역(p6, border-b `#e8e8e8`): "전체 유형" 체크 행. 본문(p6): 체크박스(16px, 체크 시 bg `#268eff`) + 13px 라벨 행(h36, hover bg `#f2f2f2`). 항목: PassThrough, MIG, vGPU, …
- **임계값 팝업** (`1:22994~96`): 380px 폭, white, border `#cfcfcf`, radius 4, drop-shadow. 헤더(pt14 pl16 pr12): 13px SemiBold 제목 + 20×20 close 아이콘. 본문(p24): 섹션(12px SemiBold 제목 "GPU Utilization 임계값" + 값 배지(슬라이더 썸 위 20px 높이 박스) + 슬라이더(track 4px, fill #06f, thumb 12px) + 규칙 문구 11px `#999`). 고활용(`1:22996`, h327)은 섹션 2개. 푸터(pb24 pt16): secondary "취소" + primary "적용" (h32, radius 4).
- **차트 hover 툴팁** (`1:18053`): white 카드, 제목 행(13px) + 본문 행들("라벨: 값"). VM: `vm 01 / GPU: 4개 (PassThrough 3 / MIG 1) / GPU Utilization: 70% / VRAM Utilization: 80%`. GPU: `gpu 01 (MIG) / 가상머신: vm01 / …`.

### 디자인 토큰 (get_design_context 반환)

| 토큰 | 값 | 프로젝트 `src/index.css` 보유 여부 |
|---|---|---|
| Gray/10, 50, 75, 200, 300, 500, 600, 900 | #F9F9F9 … #1A1A1A | ✅ `--color-gray-*` 존재 |
| Gray/25 | #F2F2F2 | ❌ 추가 필요 |
| Gray/100 | #CFCFCF | ❌ 추가 필요 |
| status/positive1 | #0066FF | ❌ 추가 필요 (선택 수 강조·슬라이더 fill) |
| cloudit/primary | #268EFF | ✅ `--color-brand` |
| 폰트 | Pretendard (Medium/SemiBold/Bold, 11~28px) | `--font-sans` 정의됨 |

### Figma asset 목록과 저장 계획

`get_design_context`가 반환한 asset URL은 **약 7일 후 만료**되므로 코드에 남기지 않는다.
구현 시 Figma MCP `download_assets`(또는 asset URL curl 다운로드)로 원본 SVG를 받아
`src/features/gpu-dashboard/assets/`에 커밋한다. 단, innogrid-ui `IconButton`/`Icon`의
글리프와 **시각적으로 일치**하는 아이콘은 컴포넌트를 사용하고 다운로드하지 않는다
(일치 여부는 구현 시 스크린샷 대조로 판정, 이름 일치만으로 판정 금지).

| asset | Figma 위치 | 처리 |
|---|---|---|
| 요약 카드 좌측 아이콘 5종 (16px) | `1:18005~18009` 내 `자원 탐색기_카드_아이콘` | download_assets → 커밋 |
| 임계값 트리거 아이콘 (20×20 filter형) | 카드 헤더 우측 | IconButton `filter_sm` 글리프 대조 → 불일치 시 다운로드 |
| 리스트/그래프 토글 (32×32 ×2) | Top5 카드 헤더 | IconButton `list`/`graph` 글리프 대조 → 불일치 시 다운로드 |
| 새로고침 (32×32) | 필터 행 우측 | IconButton `refresh` 사용 (글리프 대조) |
| 팝업 close (20×20) | 임계값 팝업 헤더 | IconButton `close_sm` 글리프 대조 → 불일치 시 다운로드 |
| 드롭다운 arrow (16px) | 필터 트리거 | 커스텀 트리거이므로 다운로드 |
| 범례 색 원(10px)·세로/수평 구분선 | 각처 | 아이콘이 아닌 단순 도형 — CSS(border, rounded-full bg)로 표현 |

---

## R-002. 기존 코드 조사

- **라우터** `src/app/router.tsx`: 라우트를 `flattenLeafItems()`(menuTree 리프 22개)에서 파생, 전부 `<PlaceholderPage />` 렌더. `/dashboard/gpu` 리프가 **이미 존재** → 메뉴 데이터 추가 불필요.
- **AppLayout** `src/shared/components/layout/AppLayout.tsx`: `MainContainer/MainHeader/MainNav/MainContent` 셸 + `<Outlet />`. breadcrumb·title prop은 의도적으로 미전달(002 research R-012-3). **변경하지 않는다** — 사용자 지시(절차 5) 및 002 spec과 일치.
- **Navigation** `src/features/navigation/`: menuTree 기반, `/dashboard/gpu` 진입 시 활성 표시 동작 확인됨(useMenuActivation).
- **상태 규칙** `.claude/rules/state-management.md`: Filter·Tab은 URL Search Params 우선 검토.
- **검증 스크립트** `package.json`: `lint`(eslint), `build`(tsc -b && vite build). `typecheck`/`test` 스크립트 없음.
- **TanStack Query/Zustand**: 사용처 0건. 이번 기능도 사용하지 않음(spec FR-014 — mock 공급 계층은 동기 함수+로컬 상태로 충분, 임의 Query 생성 금지).

---

## R-003. innogrid-ui MCP ↔ 설치본 교차 검증

MCP 문서(스냅샷 2026-08-27, 46개 컴포넌트)와 설치본 d.ts를 대조한 결과:

| 항목 | MCP 문서 | 설치본 0.0.54 | 판정 |
|---|---|---|---|
| BreadCrumb | items/onNavigate, BRC-* | `BreadCrumbProps{items: Crumb[], onNavigate?}` | 일치 — 사용 |
| Select 다중선택 | **칩 방식**(SEL-LAYOUT-MULTI-CHIP), 체크박스 메뉴·"N 선택됨" 없음 | react-select 기반 `IsMulti` generic | Figma와 불일치 → 필터에 부적합 |
| DropdownMenu | 체크형 항목 공식 지원(DDM-LAYOUT-CHECKBOX, indeterminate) | export 확인 | 일치 — 필터 메뉴로 사용 |
| Switch | checked/onCheckedChange, 라벨 미내장, 크기 고정 | 시그니처 일치, className/style Omit | 일치 — 사용 |
| IconButton | icon union에 refresh·list·graph·filter·close 포함, 크기 고정, className/style 없음 | union 일치 | 일치 — 사용 |
| Badge | color 7종, className/style 없음, 단일 크기 | `BadgeProps` 일치 | 일치 — 사용 |
| Button | color primary/secondary/…, size s/m/l | 일치 | 일치 — 팝업 버튼 |
| Slider | `value:number[]`(단일값=길이1), showTooltip, valueFormatter, onValueCommit | 일치 (+`marker`,`showMarker`) | 일치 — 임계값 |
| LineChart | `@innogrid/ui/charts`, data/categoryKey/valueKeys, customTooltip/customLegend | `LineChartProps` 일치, `CustomTooltipProps.data:{label,value,color}[]` | 일치 — Top5 차트 |
| ScatterChart | **문서 없음** (목록·검색 0건) | `/charts`에 export 존재(Props 완비) | **충돌 → clarify로 해소: 사용 안 함** |
| Popover | 문서 없음 | export 존재하나 `iconPath` 트리거 고정 | 임계값 팝업에 부적합 → 미사용 |
| Tooltip | content ReactNode, trigger hover 등 | 일치 | 필요 시 사용 가능 |
| Loading/Skeleton | 인라인 스피너/단일 박스 | 일치 | 이번 범위 미사용(spec: 로딩 UI 없음) |
| Tabs/Table/Pagination | 정상 문서화 | 일치 | hidden 영역 전용 → 범위 제외 |
| Card류 | **없음** (46개 목록에 카드 없음) | 없음 | 직접 구현 |

공통 제약: **Badge·IconButton·Switch·Slider는 `className`/`style`을 타입에서 제외** →
크기·배경 조정은 래퍼 요소(Tailwind)로만 처리한다(컴포넌트 스타일 덮어쓰기 금지와도 부합).

---

## R-004. 결정 기록

### D-1. 산점도 차트: echarts 직접 구현

- **Decision**: 분포 차트 2개는 `echarts`(core)로 직접 구현한다. 소형 React 래퍼(init/setOption/resize/dispose)를 feature 내부에 둔다. `echarts`를 프로젝트 직접 의존성으로 추가한다(@innogrid/ui가 `echarts@^6`을 이미 사용하므로 동일 major로 추가 — 번들 중복 없음).
- **Rationale**: clarify 세션(2026-08-31) 사용자 결정. MCP 문서에 ScatterChart가 없어 constitution I의 "MCP 미검증 컴포넌트 사용 금지"에 걸리고, 사용자가 미문서화 설치본 사용 대신 직접 구현을 선택했다.
- **Alternatives**: 설치본 ScatterChart(미문서화 — 기각, 사용자 결정), LineChart 전용(산점도 표현 불가 — 기각).
- 색·폰트는 `@innogrid/ui/charts`의 `CHART_COLORS` 상수와 프로젝트 토큰을 사용해 LineChart와 시각 일관성을 맞춘다.

### D-2. 필터 드롭다운: DropdownMenu + 커스텀 트리거

- **Decision**: 체크박스 메뉴는 `DropdownMenu`(`menus[].checked/onCheckedChange`, `hasSeparator`)로, "라벨 + N 선택됨/placeholder + arrow" 트리거(180×32)는 직접 구현한다. "전체 유형" 행은 indeterminate 체크 항목 + separator. 단일 선택 드롭다운(역할·배포영역·기간)도 동일 트리거 외형이 필요하므로 같은 트리거 + 비체크형 메뉴로 구성한다.
- **Rationale**: MCP 명세상 Select 다중선택은 칩 방식이라 Figma(체크박스 메뉴, 필드 내 "N 선택됨")와 불일치. DropdownMenu는 체크형 항목을 공식 지원(DDM-LAYOUT-CHECKBOX)하고 트리거가 children으로 완전 커스텀 가능.
- **Alternatives**: Select isMulti(명세상 칩 UI — Figma와 다름, 기각), 전체 직접 구현(DropdownMenu가 있는데 재구현 — constitution I 위반, 기각).
- 유의: Select를 단일 선택에 쓰는 대안도 있으나 트리거 외형(라벨+placeholder 폭 배분)이 Figma와 다르고 5개 드롭다운의 외형 통일이 필요해 트리거를 하나로 통일한다. 이 판단은 "구현에 영향을 주지 않는 사소한 차이의 합리적 처리"(spec-driven rule)로 기록한다.

### D-3. 임계값 팝업: 직접 구현 컨테이너 + Slider/Button

- **Decision**: 팝업 컨테이너(앵커 팝오버, 380px, shadow)는 직접 구현하고 내부는 `Slider`(단일값 `[v]`, `showTooltip`, `valueFormatter`, `onValueCommit`)와 `Button`(secondary 취소/primary 적용), `IconButton`(close)으로 구성한다.
- **Rationale**: MCP에 Popover 문서가 없고, 설치본 Popover는 `iconPath` 고정 트리거(정보 아이콘용)라 카드 헤더 앵커 팝업에 부적합. Modal은 중앙 오버레이라 Figma의 카드 하단 앵커 배치와 불일치.
- **Alternatives**: Modal(배치 불일치 — 기각), 설치본 Popover(문서 없음+트리거 제약 — 기각).

### D-4. 필터 상태: URL Search Params / 나머지: 로컬 상태

- **Decision**: 조회 조건 5종은 `useSearchParams`로 관리(`role`, `zone`, `vms`, `types`, `period`; 다중값은 콤마 구분). 임계값·Top5 보기 모드·자동 갱신 토글은 컴포넌트 로컬 상태(useState).
- **Rationale**: `.claude/rules/state-management.md`가 Filter는 URL 우선 검토를 명시. 새로고침·URL 공유 시 조건 유지. 임계값은 spec상 세션 한정이고 여러 페이지 공유가 없어 Zustand 불필요.
- **Alternatives**: 전부 useState(URL 규칙 위반 — 기각), Zustand(전역 공유 필요 없음 — 기각).

### D-5. mock 공급 계층: 동기 provider 함수 + 훅

- **Decision**: `features/gpu-dashboard/model/fixtures.ts`(원시 fixture, UI 미참조) → `model/getGpuDashboardData.ts`(`(filter, thresholds) => GpuDashboardViewModel` 순수 함수, 필터·임계값 기준 집계) → `hooks/useGpuDashboardData.ts`(페이지가 사용하는 유일한 진입점, 새로고침 트리거 포함). 페이지·컴포넌트는 fixture를 직접 import하지 않는다.
- **Rationale**: spec FR-014(교체 가능한 분리)와 사용자 지시(절차 12). API 연동 시 훅 내부만 TanStack Query 호출로 교체하면 된다. TanStack Query를 지금 쓰지 않는 것은 spec의 명시 제약("임의의 Query 생성 금지").
- **Alternatives**: 컴포넌트 내 fixture 상수(교체 불가 — 기각), 지금 Query 도입(spec 위반 — 기각).

### D-6. breadcrumb·페이지 타이틀: 라우트 handle + AppLayout 최소 확장 (구현 중 개정)

- **Decision(개정, 2026-08-31 구현 단계 사용자 결정)**: 라우트 `handle`(`AppRouteHandle`)로
  breadcrumb 라벨·타이틀을 선언하고, AppLayout이 `useMatches`로 읽어 `MainContent`의
  breadcrumb/title 슬롯에 렌더한다. handle이 없는 라우트는 기존과 동일하게 동작한다.
- **Rationale**: 구현 중 `MainContent`가 breadcrumb/title 슬롯(110px = Figma 58+28+24)을
  **props 전달 여부와 무관하게 항상 렌더**함을 확인했다. 페이지 내부 렌더(원안)는 빈 슬롯이
  중복되어 Figma와 어긋나므로 사용자에게 충돌을 보고했고, "AppLayout 최소 확장"이 선택됐다.
  이는 디자인 시스템 계약(슬롯 사용)과도 부합하며 002 research R-012-3이 보류한 지점의 해소다.
- **Alternatives**: 페이지 내부 렌더 + 빈 슬롯 감수(Figma 불일치 — 기각), portal(해키 — 기각).

### D-7. 라우트 연결: router.tsx에 경로별 element 오버라이드

- **Decision**: `router.tsx`의 leafRoutes 파생 로직에 `pageElements: Partial<Record<path, ReactElement>>` 매핑을 추가해 `/dashboard/gpu`만 `GpuDashboardPage`를 렌더하고 나머지는 기존 PlaceholderPage를 유지한다.
- **Rationale**: menuTree 파생 구조(활성 표시 정합성)를 보존하는 최소 수정. 이후 페이지가 늘 때마다 매핑에 한 줄 추가.
- **Alternatives**: leafRoutes 뒤 별도 라우트 추가(동일 path 중복 정의 — 혼동 유발, 기각), menuTree에 element 필드 추가(모델이 뷰에 의존 — 계층 규칙 위반, 기각).

### D-8. Top5 시계열 차트: LineChart + customTooltip/customLegend

- **Decision**: Top5 차트 보기는 `@innogrid/ui/charts`의 `LineChart` 사용. 툴팁은 `customTooltip`으로 Figma 범례형 툴팁(색 원+라벨+우측 값)을, 범례는 기본 bottom 범례(필요 시 customLegend)로 구현. 높이는 래퍼 div로 지정.
- **Rationale**: MCP 문서화 컴포넌트(LNC-*)이며 데이터·툴팁 형태가 Figma 요구와 일치.

### D-9. 부족 토큰 추가

- **Decision**: `src/index.css` `@theme`에 `--color-gray-25: #F2F2F2`, `--color-gray-100: #CFCFCF`, `--color-status-positive: #0066FF`를 추가한다.
- **Rationale**: styling rule "임의 값(`bg-[#...]`) 지양, 토큰 우선". Figma 토큰 이름 체계(Primitive/Gray, status/positive1)를 기존 `--color-gray-*` 명명에 맞춰 확장.

---

## R-005. Figma → innogrid-ui 매핑표

| 화면 영역 | Figma node ID | 치수와 상태 | innogrid-ui 컴포넌트 | Props/Variant/Size | MCP feature/spec ID | 기존 코드 재사용 | 직접 구현 여부와 근거 |
|---|---|---|---|---|---|---|---|
| 공통 레이아웃 셸 | (002 범위) | — | MainContainer 등 | — | LAY-SYS-MAIN-COMPOSITION | ✅ AppLayout 그대로 | 불필요 |
| Breadcrumb | 1:17981 | 193×18, 마지막 항목 현재 위치 | BreadCrumb | `items: [{label:'CMP'},{label:'대시보드'},{label:'GPU 대시보드'}]` (path 없음=비이동) | BRC-LAYOUT-CURRENT, BRC-INTERACTION-NAVIGATE | ❌ 첫 사용 | 불필요 |
| 페이지 타이틀 | 1:17983 | 115×28 | — (텍스트) | — | — | ❌ | 텍스트 요소 — 컴포넌트 불필요 |
| 필터 드롭다운 트리거 ×5 | 1:17988~17992 | 180×32, placeholder/N 선택됨/active border | (직접) + DropdownMenu 조합 | 트리거는 DropdownMenu의 children | DDM-LAYOUT-TRIGGER | ❌ | **직접**: Select 다중선택은 칩 방식(SEL-LAYOUT-MULTI-CHIP)이라 Figma "N 선택됨" 표현 불가 (D-2) |
| 드롭다운 체크 메뉴 | 1:18100 | 180폭, 체크박스+전체선택+separator | DropdownMenu | `menus[].{label,checked,onCheckedChange}`, `hasSeparator`, indeterminate | DDM-LAYOUT-CHECKBOX, DDM-INTERACTION-CHECK | ❌ | 불필요 |
| 자동 갱신 토글 | 1:18000 | 42×26, 기본 on | Switch | `checked`, `onCheckedChange`; 라벨은 외부 `<label htmlFor>` | SWH-LAYOUT-TRACK, SWH-SYS-A11Y | ❌ | 라벨 배치만 직접(컴포넌트 라벨 미내장) |
| 새로고침 버튼 | 1:18002 | 32×32 | IconButton | `icon="refresh"`, `tooltip` | ICO union 검증 | ❌ | 불필요 (크기 고정 — 32px 강제 불가하나 근사) |
| 요약 지표 카드 ×5 | 1:18005~18009 | 315.2×145, 카드1~3 설정 아이콘 | (직접) | — | 카드 컴포넌트 부재 (46개 목록 확인) | ❌ | **직접**: 디자인 시스템에 Card 없음 |
| 임계값 트리거 아이콘 | 카드 헤더 내 | 20×20 filter형 | IconButton(글리프 일치 시) | `icon="filter_sm"` 후보 | — | ❌ | 글리프 불일치 시 asset 다운로드+직접 버튼 |
| 임계값 팝업 ×3 | 1:22994~22996 | 380×238/238/327, 열림/닫힘 | Slider, Button, IconButton | Slider `value:[v]` `showTooltip` `valueFormatter` `onValueCommit`; Button `color="secondary"/"primary"` `size="medium"`(h32) | SLD-*, BTN-FEEDBACK-LOADING | ❌ | **컨테이너 직접**: MCP에 Popover 없음, 설치본 Popover는 iconPath 트리거 고정 (D-3) |
| 분포 산점도 카드 ×2 | 1:18012, 1:18029 | 806×360, 빈 상태/hover 툴팁 | (직접 — echarts) | echarts scatter, `CHART_COLORS` 색상 | ScatterChart MCP 문서 없음(검색 0건) | ❌ | **직접**: clarify 결정(D-1) |
| 분포 hover 툴팁 | 1:18053, 1:18070 | 232/166×130 | (직접 — echarts tooltip formatter) | — | — | ❌ | echarts 툴팁 커스텀 |
| Top5 카드 골격 ×6 | 1:18090~18097 | 806×494, 리스트/차트/미수집 | (직접) + IconButton | 토글 `icon="list"`/`icon="graph"` | 카드 부재 | ❌ | **직접**: 카드·순위 리스트 컴포넌트 부재 |
| Top5 유형 Badge | 행 내 | PassThrough/MIG/vGPU | Badge | `color` — PassThrough=`normal`, MIG=`neutral`, vGPU=`purple` (잠정, 구현 시 Figma 색 대조) | BDG-SYS-NONACT | ❌ | 불필요 |
| Top5 시계열 차트 | 1:19119 내 | 시간축, 5계열, 범례, 툴팁 | LineChart (`@innogrid/ui/charts`) | `data/categoryKey/valueKeys`, `valueConfig{name,color}`, `customTooltip`, `valueDomain:[0,100]`(Util 카드) | LNC-LAYOUT-DATA | ❌ | 불필요 |
| 차트형 툴팁(범례형) | 1:21883 | 240×375, 15행 | LineChart `customTooltip` | `(props:{data:{label,value,color}[]}) => ReactNode` | — | ❌ | 툴팁 내용 마크업만 직접 |
| 미수집 빈 행 | 1:18090 내 | h74, bg #f9f9f9 | (직접) | — | — | ❌ | 단순 표시 요소 |
| 탭+테이블+페이지네이션 | 1:18102 등 | **hidden** | (Tabs/Table 가용) | — | — | — | **범위 제외** (spec Assumptions) |

---

## R-006. 해소된 NEEDS CLARIFICATION

Technical Context의 미지 항목은 본 문서에서 전부 해소되었다:
성능 목표(mock 단계 — 해당 없음, 초기 렌더 정합성만), 테스트 도구(스크립트 부재 → lint+build 게이트),
차트 기술(D-1, D-8), 상태 배치(D-4), mock 계층(D-5), 라우팅(D-7), 자산 처리(R-001), 토큰(D-9).

---

# Phase 2 Research: API 연동 준비 (2026-09-15)

## R-007. 조사 실행 기록

### R-007a. Figma 488:78069 재확인 (`get_metadata` + `get_screenshot`)

- Section 8 안에 `tab` 프레임 3개(1:14126 · 1:19118 · 1:20449). 각각 Phase 1 루트 1:14127 · 1:19119 · 1:20450을 담고, **1:20449 안에 신규 프레임 `386:75572`** 가 추가되어 있다.
- `386:75572` 스크린샷 판독: 임계값 팝업 3종(활성·유휴·고활용) 열림 + Top5 6장이 **모두 차트 보기(빈 축 0~100, 12:09~12:13, 범례 항목 1~5)** 인 상태 조합. 필터 행·요약 카드·분포 카드·Top5 카드의 구조와 치수는 1:20450과 동일(필터 드롭다운 5×180, 숨김 드롭다운 110 + 검색창 220, 자동 갱신 토글 42×26 + 새로고침 32).
- **결론**: Phase 1 판독(R-001)이 그대로 유효하다. 신규 프레임은 새 요구가 아니라 상태 조합 예시다.

### R-007b. Swagger 재조회 (`/v3/api-docs` 직접 조회, 태그 `GPU 대시보드`)

- 12 endpoint(계약 상세는 contracts/api-contract.md). 통합 endpoint `GET /api/v1/dashboards/gpu`가 "대시보드 최초 로딩에 필요한 데이터를 통합 조회"라고 명시.
- 필터 파라미터는 모두 `string[]`. `metric` enum = `GPU_UTILIZATION|VRAM_UTILIZATION|VRAM_USED|PEAK_VRAM`, `limit` 기본 5. trends만 `from/to` required.
- 임계치는 `idleGpuUtilization`·`highGpuUtilization`·`highVramUtilization` 3필드 — **활성(active) 기준 없음**. 요약 첫 필드는 `allocatedGpuCount`.
- 분포는 `distributions/vms`(VM별)와 `distributions/types`(**유형별**) — 개별 GPU 할당 단위 목록 endpoint 없음.
- 순위 항목은 `projectName`·`credentialName`·`vmId`·`gpuType`·`allocationType`·`unit`을 가진다. 필터 옵션에는 `gpuTypes`와 `allocationTypes`가 **둘 다** 있으나 필터 파라미터는 `gpuTypes`만.
- 오류 응답 선언 없음(200만), `required`·`nullable` 표기 없음.

### R-007c. 공통 기반·프로젝트 규칙 확인

- `src/shared/api/index.ts`: `apiClient.get/put`(envelope `data` 반환, `success=false` → `ApiError`), Bearer 주입·GET 인증 재시도는 client 책임.
- `src/shared/api/types.ts`: `QueryParams = Record<string, string | number | boolean | undefined>` — **배열 미지원**, `buildUrl`이 `URLSearchParams.set`을 사용해 반복 키를 만들 수 없다 → DIFF-002.
- `src/shared/notification/mutationToast.ts`: `mutationToast({ success, failure })`·`toastMessages.updated()` — 임계치 PUT에만 적용. 조회에는 토스트 없음(규칙).
- 상태 규칙: 서버 상태 = TanStack Query(현재 GPU 대시보드는 사용처 0건 — 신규 도입), 필터 = URL(Phase 1 D-4 유지).
- 선례: 007·017·021 `api/*Api·*Mapper·*Queries` + `hooks/use*Queries` 구조, `shouldRetry`·`classify*Error`.

### R-007d. innogrid-ui 확인

- Phase 1 R-003 검증 컴포넌트 유지(DropdownMenu·Switch·IconButton·Slider·Button·LineChart·BreadCrumb). `Switch`는 `disabled` prop을 지원한다(DIFF-018 토글 비활성에 사용).
- 추가 확인: `Loading`(size·color) · `Skeleton`(width·height·borderRadius·opacity) 문서 존재 → 로딩 표현에 사용. `DateField`(react-datepicker) 존재 — Figma 기간이 프리셋 드롭다운이라 미사용(기간을 달력 입력으로 바꾸는 것은 디자인 변경).

### R-007e. 실측 시도와 결과

- 인증 세션이 있는 Chrome MCP 탭(977709555)에서 `Runtime.evaluate`가 45초 timeout으로 반복 실패(렌더러 무응답, 스크린샷도 실패). 새 탭(977709830)은 sessionStorage 미공유로 로그인 화면 — 자격 증명 입력은 수행하지 않음. Swagger MCP `invoke`는 403(토큰 없음).
- 따라서 **실서버 응답 실측은 미수행**. 계약 문면만으로 결정 가능한 항목은 결정했고, 값·형식이 필요한 항목은 미확인으로 남긴다(api-contract §8·§9).

## R-008. Phase 2 결정 (Decision / Rationale / Alternatives)

### R-008a. 조회 구성 (D-10)

- **Decision**: 최초·필터 변경 = `GET /dashboards/gpu` 1회 + `GET /rankings/gpus` 2회(VRAM_USED·PEAK_VRAM). 시계열은 카드 차트 전환 시 지연 조회. 필터 옵션·임계치는 별도 쿼리(옵션 staleTime 5분).
- **Rationale**: 통합 endpoint가 최초 로딩용으로 명시되어 있고 Top5 ⑤⑥과 시계열만 빠진다. 시계열을 6장 모두 선조회하면 12건 요청이 되므로 지연 조회.
- **Alternatives**: 개별 endpoint 9건 병렬 — 요청 수만 늘어 기각. 시계열 선조회 — 기본 리스트 보기에서 쓰이지 않아 기각.

### R-008b. 카드1 할당 GPU 수 (D-11)

- **Decision**: 카드1 = `allocatedGpuCount`, 제목 "할당 GPU 수", 임계값 설정 아이콘·팝업 제거.
- **Rationale**: 임계치 API에 활성 기준이 없고 개별 GPU 사용률 목록도 없어 클라이언트 계산이 불가능하다. 활성 팝업을 남기면 동작하지 않는 Mock이 된다(사용자 지시 위반).
- **Alternatives**: 유휴 임계치의 여집합(전체 − 유휴)을 활성으로 표시 — 계약이 정의하지 않은 지표를 만드는 것이라 기각.

### R-008c. 임계값 서버 저장 (D-12)

- **Decision**: `GET /thresholds`로 초기값, `PUT /thresholds`로 저장(3필드 전체), 성공 시 통합/요약 invalidate, 공통 토스트 `updated`. **Clarify 2026-09-15**: 공용 정책으로 취급 — 팝업 안 안내 1줄, 확인 다이얼로그 없음.
- **Rationale**: 계약이 영속 저장이며 집계도 서버가 임계치로 수행한다. Phase 1 "세션 한정" 가정은 계약과 충돌하므로 개정.
- **Alternatives**: 로컬 상태 유지 + 표시만 — 서버 집계값과 규칙 문구가 어긋나 기각.

### R-008d. 카드2 유형별 집계 분포 (D-13)

- **Decision**: `distributions/types`를 그대로 표시 — 점 1개 = 유형, 툴팁 = 유형명·GPU N개·GPU/VRAM Util. 개별 GPU 포인트는 제공하지 않는다.
- **Rationale**: 개별 단위 목록 API가 없다. 순위 Top N으로 산점도를 채우면 상위 5개만 그려져 "전체 분포"가 아닌데 그렇게 보여 오해를 만든다.
- **Alternatives**: 순위 Top N 재활용 — 위 이유로 기각. 카드 숨김 — Figma 구성 훼손이라 기각(디자인 확인 Q-7).

### R-008e. 배열 파라미터 (D-14)

- **Decision**: 공통 `QueryParams`에 `string[]`을 허용하고 `buildUrl`에서 배열은 `append`(반복 키)로 직렬화한다. 서버가 콤마만 받으면 join으로 전환.
- **Rationale**: 계약 타입이 array. 공통 계층 변경은 최소(타입 확장 + 분기 1개)이며 다른 feature에 영향 없음(기존 값 타입은 그대로).
- **Alternatives**: feature 안에서 쿼리 문자열을 직접 조립 — 공통 client 우회로 인증·base URL 규칙 위반, 기각.

### R-008f. 기간 프리셋 → from/to (D-15)

- **Decision**: 프리셋(1h·6h·24h·7d)을 유지하고 요청 시점에 `to = now`, `from = now − preset`을 ISO 8601로 계산한다. 계산은 필터 변경·새로고침 시점에 상태로 고정해 query key 흔들림을 막는다. **Clarify 2026-09-15**: 기간은 "최근 1시간" 프리셋을 선택 상태로 시작해 모든 조회가 같은 `from/to`를 쓴다(trends 필수 충족). 나머지 4개 필터는 미선택 시작.
- **Rationale**: Figma가 프리셋 드롭다운, 계약이 date-time. 두 요구를 변환으로 잇는 것은 데이터 생성이 아니다.
- **Alternatives**: `DateField` 범위 입력 — 디자인 변경이라 기각.

### R-008g. 자동 갱신 (D-16)

- **Decision(개정, Clarify 2026-09-15)**: 자동 갱신 **60초**, 기본 켜짐. 토글 ON → `refetchInterval: 60_000`, `refetchIntervalInBackground: false`; OFF → 폴링 중지. 수동 새로고침은 항상 활성.
- **Rationale**: 사용자 확정값. Figma 기본 켜짐과 일치하며 통합 1 + 순위 2 요청이 분당 1회로 부하가 낮다.
- **Alternatives**: 임의 60초 — 근거 없는 운영 정책 확정이라 기각(Q-3).

### R-008h. 로딩·오류 표현 (D-17)

- **Decision**: 카드 값 영역 `Skeleton`, 차트는 빈 축 유지 + 로딩 문구, 실패는 섹션 단위 문구(재시도 = 새로고침). 조회 토스트 없음.
- **Rationale**: Figma 미정의이나 실패 은폐 금지. innogrid 제공 컴포넌트 우선(Constitution I).
- **Alternatives**: 전면 오버레이 Loading — Figma 레이아웃을 가려 기각.

## R-009. 미확인 항목 (실측·확인 필요)

| ID | 항목 | 해소 방법 |
|----|------|-----------|
| U-1 | `gpuTypes`/`allocationTypes` 값 집합(전송 축은 gpuTypes로 확정 — Clarify) | filter-options 실측 |
| ~~U-2~~ | 배열 파라미터 직렬화(Q-5) | **해소** — 실측 둘 다 200, 반복 키 채택(2026-09-15) |
| ~~U-3~~ | `from/to` 시간대 표기 | **해소** — `Z`·`+00:00` 모두 200, `Z` 채택 |
| U-4 | 집계 시점(요약·분포·순위가 `from/to` 구간 평균인지 최신 스냅샷인지) — 기본 구간은 "최근 1시간"으로 확정 | 백엔드 확인 |
| U-5 | `unit` 값 집합, 소수 자리 | rankings 실측 |
| U-6 | `dataSource` 의미 | 실측값 `"THANOS"`(미표시). 의미는 백엔드 확인 |
| ~~U-7~~ | 자동 갱신 주기 — 60초로 확정(Clarify 2026-09-15) | — |
| U-8 | 개별 GPU 분포 API 계획(Q-4), Peak VRAM 대상 VM(Q-6) | 백엔드 |
| U-9 | 임계치 저장 범위(전 사용자 공유 여부) | 백엔드 |
| U-10 | 응답 null 분포·빈 배열 | 실측 시 서버 데이터 없음(전부 `[]`·`0`) — 실데이터 유입 후 재실측 |
| U-12 | 요청 검증 실패(미지 metric·from/to 누락)가 403 빈 body로 옴 — 권한 오류와 구분 불가(실측 2026-09-15) | 백엔드 확인(B-9). 프론트는 요청을 항상 계약대로 구성 |
| U-11 | GPU 개수 기준(물리/할당 단위), 판정 경계(`<` vs `≤`), high의 AND 여부, VM 평균 집계·결측, Peak VRAM 대상·기간, 순위↔시계열 일치, 시간대·수집 간격, 임계값 사용자별/전역 (spec B-1~B-8) | 백엔드 확인 — 문구·해석에만 영향, 구현 차단 아님 |

## R-010. Phase 2 계획 단계 결정 (2026-09-15, /speckit-plan)

### R-010a. 자동 갱신 = 페이지 타이머로 기간 이동 (D-18)

- **Decision**: 60초 `setInterval` 1개를 페이지에 두고 tick마다 `applyRange(now)`로 `AppliedRange`를 갱신한다. 모든 쿼리 key에 range가 포함되어 함께 재조회된다. hidden 탭에서는 tick을 건너뛰고, 언마운트 시 cleanup. `refetchInterval`은 쓰지 않는다.
- **Rationale**: 상대 기간("최근 1시간")은 갱신마다 `from/to`가 이동해야 한다. `refetchInterval`은 key가 고정되어 같은 구간을 반복 조회한다. 사용자 지시(타이머 정리·중복 요청·비활성 탭·화면 이탈)를 한 지점에서 만족한다. 중복 요청은 TanStack의 in-flight dedupe로 방지.
- **Alternatives**: `refetchInterval` + queryFn 내부에서 `Date.now()` 계산 — key가 안 바뀌어 늦은 응답 덮어쓰기 격리가 깨지고 캐시 의미가 흐려져 기각.

### R-010b. 늦은 응답 격리 = key에 range 포함 (D-19)

- **Decision**: `dashboard/ranking/trends` key에 정규화 필터 + `AppliedRange`를 넣는다.
- **Rationale**: 빠른 필터 변경·연속 새로고침 시 구 key의 늦은 응답은 구 캐시에만 기록되어 최신 화면을 덮지 않는다. 다중 선택은 정렬·중복 제거로 순서 차이에 의한 재조회를 막는다.
- **Alternatives**: 응답에 요청 ID를 붙여 비교 — TanStack가 이미 제공하는 격리를 재구현, 기각.

### R-010c. 갱신 실패 시 이전 데이터 유지 + 표시 (D-20)

- **Decision**: `isError && data`이면 이전 값을 유지하고 섹션 헤더에 "마지막 갱신 HH:mm · 갱신 실패" 배지(`Badge neutral`)를 표시한다. 최초 실패(`!data`)는 오류 문구 + 다시 시도.
- **Rationale**: 사용자 지시("이전 데이터를 유지한다면 오래된 데이터임을 표시"). 대시보드는 마지막 정상 값이 가치가 있다.
- **Alternatives**: 실패 즉시 빈 화면 — 대시보드 용도에 부적합, 기각.

### R-010d. 통합 endpoint 채택, 개별 요약·분포·VM 순위 endpoint 미사용 (D-21)

- **Decision**: `GET /dashboards/gpu` + `GET /rankings/gpus` ×2. `/summary`·`/distributions/*`·`/rankings/vms`는 호출하지 않는다.
- **Rationale**: 통합 응답이 동일 필드를 제공하고 Swagger가 최초 로딩용으로 명시. 요청 수 3건.
- **Alternatives**: 위젯별 개별 endpoint — 요청 9건, 위젯 간 기간·필터 불일치 위험, 기각.

### R-010e. 시계열 지연 조회는 TopRankCard 내부 훅 (D-22)

- **Decision**: `useGpuTrendsQuery(..., enabled: view === 'chart')`를 카드 안에서 호출한다.
- **Rationale**: 리스트 보기 카드는 요청 0건이 구조적으로 보장된다(021 D-15와 동형). 카드가 페이지 필터·range를 props로 받아 같은 구간을 쓴다.

### R-010f. 표시 변환 공통 계층 (D-23)

- **Decision**: `model/gpuDashboardFormat.ts`에 `formatGb(mb)`, `formatPercent(v)`, `formatHm(unixSec)`, `displayNumber(v|null)`를 두고 컴포넌트·mapper에 산술을 두지 않는다.
- **Rationale**: 사용자 지시(단위 변환·반올림을 공통 계층에서). 1024 vs 1000(A-5)이 바뀌어도 1곳 수정.

### R-010g. 물리 GPU·할당 단위 합산 금지 (D-24)

- **Decision**: 모든 개수·합계는 서버 응답 값을 그대로 표시한다. 클라이언트에서 분포·순위 항목을 합산해 요약값을 만들지 않는다.
- **Rationale**: 물리 GPU와 MIG/vGPU가 같은 응답에 섞여 있을 수 있어(B-1 미확인) 클라이언트 합산은 중복 계산 위험. 요약 endpoint가 집계를 제공한다.
