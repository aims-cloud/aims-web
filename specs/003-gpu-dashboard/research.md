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
