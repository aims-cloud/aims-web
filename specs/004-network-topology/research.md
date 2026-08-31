# Research: 네트워크 토폴로지 관리 페이지

**Date**: 2026-08-31 | **Feature**: [spec.md](./spec.md)

조사 방법: Figma MCP `get_design_context`를 3개 루트 노드에 직접 호출(모두 성공 — timeout 없어 section 분할 불필요), 파일 전체 `get_metadata`로 형제 프레임 전수 탐색, `get_screenshot`으로 인접 프레임 5개 판별, innogrid-ui MCP(`list_components`, `get_component_props` ×10, `get_component_examples` ×2, `get_component_spec` ×1, `search_docs`), `node_modules/@innogrid/ui/dist/*.d.ts` 타입 교차 검증, 기존 코드베이스 전수 조사.

---

## 1. Figma 조사 결과

### 1.1 화면 구성 (get_design_context 완료)

| 화면 | node ID | 구조 |
|---|---|---|
| 메인 (목록) | `1:33659` | LNB(참고용) + 콘텐츠: breadcrumb(58px 행) → 페이지 타이틀(20px Bold) → 툴바 → 테이블 → 페이징 바 |
| 생성 모달 | `1:38670` | 480px 프롬프트 모달: 타이틀 "토폴로지 생성", 토폴로지 명\*(텍스트 필드 32px), 배경화면\*(파일 업로드 tertiary 버튼), 설명(80px textarea), 취소(secondary 36px)/생성(primary, 미충족 시 disabled 색 `#d4e8ff`) |
| 상세 뷰어 모달 | `1:38727` | 1000px 모달: 타이틀 = 토폴로지명, 본문 545px 중앙에 정적 그래프(노드 5종 + 실선 연결), 하단 버튼 없음 |

**메인 툴바 상세** (좌→우): 생성(primary 32px) · 편집(secondary) · 삭제(secondary) · 동작(secondary + 드롭다운 화살표, 80px) · 세로 구분선(28px) · 검색창(240×32px, placeholder "검색어를 입력해주세요.") ··· 우측 끝 새로고침 아이콘 버튼(32px).

**테이블 상세**: 헤더 42px(SemiBold 13px + 정렬 아이콘), 행 42px. 컬럼: 토폴로지명(링크 색 `#06f`) · 배경화면 · 설명(`-` 가능) · 생성 일시(`YYYY-MM-DD HH:mm:ss`) · 요소 추가(행별 tertiary "추가" 버튼 28px). 페이징 바: 크기 셀렉트(기본 10) + "전체 326" + 페이지 입력(1)/전체(58) + prev/next 32px 버튼.

**뷰어 그래프 상세**: 노드 = 40px 원형(`#f2f2f2` 배경, radius 20px) + 유형 아이콘, 일부 노드 하단 라벨(13px Medium, 예: "external"). 노드 유형 5종: `instance`, `db`, `network (외부)`, `node`, `server`. 연결선 = 가는 실선 SVG(방향 화살표 없음). 상태는 `guide` 단일 variant — hover/selected 등 상태 variant 없음.

### 1.2 디자인 토큰

- Gray 계열: 10 `#F9F9F9` / 25 `#F2F2F2` / 50 `#E8E8E8` / 75(input·tertiary border) `#DEDEDE` / 100 `#CFCFCF` / 200 `#B8B8B8` / 300 `#999` / 600 `#525252` / 900 `#1A1A1A`
- Primary(cloudit): normal `#268EFF`, disabled `#D4E8FF` / 링크(positive1): `#0066FF` / required 마크: red `#DC4646`
- 뷰어 노드 아이콘 보조색: neutral 25 `#EBEDEF` / 200 `#A5ABB6` / 300 `#89919F` / 400 `#6E7787`, instance 큐브 `#4d3bc2`/`#6f5af4`/`#a496ff`
- 폰트: Pretendard (Medium 13px 본문 / SemiBold 13px 헤더·버튼 / Bold 20px 타이틀)
- → 전부 innogrid-ui 컴포넌트가 자체 토큰으로 제공하므로 페이지 코드에서 색상 하드코딩 불필요. 직접 구현 영역(그래프)만 위 값 참조.

### 1.3 상태 정의

- 생성 버튼: 필수 미충족 시 disabled(`#d4e8ff`), 충족 시 primary — Figma에 두 상태 모두 존재.
- 그 외 hover/selected/empty/loading/error 상태 디자인 없음 (파일 전수 탐색으로 확인). 테이블 상태는 innogrid-ui Table 내장 표현 사용 (TBL-FEEDBACK-SWITCH: 로딩 → 오류 → 빈 데이터 → 검색 결과 없음 → 정상 우선순위).

### 1.4 Asset (다운로드하여 커밋 필요 — 원격 URL 7일 만료)

뷰어 그래프 노드 아이콘 5종 (Figma SVG asset, `src/features/network-topology/assets/`에 커밋):

| 아이콘 | Figma 원본 소스 노드 |
|---|---|
| server | `1:40128` (Group 40923) |
| instance | `1:39638` (색상 큐브 3개 — SVG 없이 div 3개로도 재현 가능하나 asset 다운로드를 기본으로 함) |
| network(외부) | `1:39597` (Group 40941) |
| db | `1:39065` (Group 40947) |
| node | `1:38973` (Group 40927) |

연결선은 asset이 아니라 단순 실선이므로 코드에서 SVG `<line>`으로 그린다. 툴바 아이콘(검색·새로고침·드롭다운 화살표·정렬)은 innogrid-ui 컴포넌트 내장이므로 다운로드 불필요.

### 1.5 Annotation

Figma 파일에 designer annotation 없음. 섹션 라벨 프레임("페이지", "화면 설명" `1:33666`)은 `[CMP] @네트워크` 분류 표기만 담고 있음.

### 1.6 형제 프레임 판별 (범위 경계 확인)

같은 행(y=8001)의 인접 프레임은 네트워크 구역(`1:40443`, 생성 모달 `1:41004`), 서브넷(`1:45439`, `1:45537`), IP 주소(`3:57269`) — **별도 기능**. 토폴로지 관리 디자인은 위 3개 노드가 전부.

---

## 2. 기존 코드베이스 조사

- **레이아웃**: `src/shared/components/layout/AppLayout.tsx`가 `@innogrid/ui`의 `MainContainer/MainHeader/MainNav/MainContent` 조합. MainContent의 breadcrumb/title 슬롯은 라우트 `handle`(`AppRouteHandle`, `src/shared/types/route.ts`)을 `useMatches()`로 읽어 채움. **슬롯은 셸 직계 자식이어야 하며 중간 래퍼 금지** (그리드 `248px minmax(0,1fr)` × `60px 1fr`).
- **라우터**: `src/app/router.tsx` — 라우트는 `menuTree` 리프에서 자동 파생. 페이지 연결은 `pageElements`·`pageHandles` 두 맵에 항목 추가 방식. `/network/topology`는 **이미 존재**하고 현재 `PlaceholderPage` 렌더. 메뉴(`src/features/navigation/model/menuTree.ts`)도 "네트워크 > 토폴로지 관리"로 이미 정의 — **메뉴/레이아웃 수정 불필요**.
- **표준 feature 구조**: `src/features/gpu-dashboard/`의 `components/ hooks/ model/ types/ assets/` + 얇은 `src/pages/GpuDashboardPage.tsx` (`<div className="px-6 pb-6">` 래퍼). mock은 `model/fixtures.ts`.
- **기존 topology asset**: LNB 아이콘 `topology.svg`/`network.svg`(24px)뿐. 그래프용 코드·아이콘 없음.
- **의존성**: `@innogrid/ui`(file:./innogrid-ui-0.0.54.tgz), `@tanstack/react-query`, `echarts ^6.1.0`, `react ^19`, `react-router-dom ^7`, `zustand`(미사용), Tailwind v4. **그래프 라이브러리 없음**.

## 3. 기술 결정

### 3.1 토폴로지 그래프 렌더링

- **Decision**: `TopologyGraph` 컴포넌트를 **직접 구현** — 상대 위치 컨테이너 안에 (a) 연결선은 절대 배치된 단일 `<svg>` 레이어의 `<line>`(노드 중심 좌표 연결, stroke `#dedede` 1px), (b) 노드는 절대 배치된 HTML 요소(40px 원형 배경 + 커밋한 아이콘 `<img>` + 하단 라벨). 좌표는 mock ViewModel의 `position {x, y}` 고정값.
- **Rationale** (사용자 지정 분석 축):
  - *innogrid-ui 대응 컴포넌트*: **없음 확인** — MCP `list_components` 46종에 그래프류 없음, `search_docs("topology graph canvas diagram flow")` 0건, 설치본 export 전수 확인(가장 가까운 SankeyChart는 MCP 미문서화 → constitution I에 따라 사용 금지, Tree는 계층 목록용). Constitution I의 "직접 구현 허용" 전제 충족.
  - *기존 프로젝트 그래프 구현*: 없음. 유일한 선례는 gpu-dashboard의 echarts 직접 구현(ScatterChart).
  - *현재 의존성으로 가능한 동작*: 요구 동작이 "고정 좌표의 정적 노드+실선"(FR-013)뿐이므로 React + SVG만으로 충분.
  - *상호작용 복잡도*: 없음(선택·드래그·줌 전부 범위 제외). 복잡도가 0이므로 그래프 엔진이 불필요.
  - *접근성*: 정적 이미지 성격 — 컨테이너에 `role="img"` + 토폴로지명 기반 `aria-label`, 노드 아이콘 `<img alt>`에 유형·라벨 표기.
  - *직접 구현 vs 라이브러리*: 직접 구현. HTML 노드라서 Figma 충실도(원형 배경, 라벨 타이포)가 가장 높고 번들 증가 0.
- **Alternatives considered**:
  - **echarts `graph` 시리즈** (설치됨): layout 'none' + symbol image로 가능하나, 캔버스 렌더라 노드 라벨·아이콘 스타일 제어가 우회적이고 툴팁/줌 등 불필요 기능이 딸려옴. 정적 표시에는 과잉. *향후 줌/드래그/노드 선택이 요구되면 1순위 재검토 대상.*
  - **외부 라이브러리(reactflow, cytoscape, vis-network)**: 편집·자동배치급 요구에서만 정당화됨. 현 요구에 불필요 + constitution III(설치 승인 필요) → 도입 안 함. plan.md Complexity Tracking에 기록.

### 3.2 목록 상태 관리

- **Decision**: feature 훅 `useTopologyList`에서 `useState`로 목록 보관, 초기값은 `model/fixtures.ts`. "생성"은 이 상태에 행 추가(세션 한정, FR-019). TanStack Query·Zustand 미사용.
- **Rationale**: 서버 없음 → 서버 상태 아님(constitution IV의 상태 배치 규칙). 단일 페이지 지역 상태이므로 useState가 적정. gpu-dashboard의 훅 패턴(`useGpuDashboardData`)과 일관.
- **Alternatives**: TanStack Query + queryFn=fixtures — 가짜 비동기 계층이 되어 spec의 "API 호출 흉내 금지"와 충돌, 기각. Zustand — 페이지 밖 공유 없음, 기각.

### 3.3 검색·정렬·페이지네이션

- **Decision**: innogrid-ui Table 내장 기능 사용 — `globalFilter/setGlobalFilter`(검색, SearchInput의 `onSearch`로 확정 입력), `sorting/setSorting` + `useTableSort`(클라이언트 정렬), `useClientPagination` + `pagination/setPagination`(클라이언트 페이징, 기본 10). "요소 추가" 컬럼은 `enableSorting: false`.
- **Rationale**: MCP TableProps로 전부 검증됨. 별도 필터 로직·Pagination 단독 조립 불필요(usePagination 기본 true). 상태 표시도 TBL-FEEDBACK-SWITCH 내장 우선순위를 그대로 사용(`emptyMessage`/`emptySearchMessage`).
- **Alternatives**: 직접 필터링 후 data 주입 — Table이 이미 제공하는 기능의 중복 구현, 기각.

### 3.4 생성 모달 검증

- **Decision**: Modal의 `action`(생성)/`subButton`(취소 Button secondary)/`buttonDisabled`(= !name || files.length===0)/`onRequestClose` 사용. 파일은 FileInput(`files/onAddFile/onDeleteFile/extensions:['jpg','jpeg','png']/onError`), 오류는 FileInput `onError`의 메시지를 필드 하단에 표시. 필수 마크(\*)는 라벨 옆 표기(innogrid-ui `Label` 확인 후 사용, 미지원 시 텍스트 마크업).
- **Rationale**: Figma의 disabled→활성 전환(1.3)과 MDL-FEEDBACK-ACTION·FIN-FEEDBACK-ERROR 명세가 정확히 대응.

### 3.5 라우팅/페이지 골격

- **Decision**: `src/pages/NetworkTopologyPage.tsx` 신설(얇은 조립층) + `router.tsx`의 `pageElements['/network/topology']`, `pageHandles['/network/topology'] = { breadcrumb: ['CMP','네트워크','토폴로지 관리'], title: '토폴로지 관리' }` 2줄 추가. 공통 레이아웃·menuTree 무변경(Outlet 내부 페이지).

## 4. Figma → innogrid-ui 매핑표 (MCP·설치본 교차 검증 완료)

| Figma 요소 | node ID | innogrid-ui | Props/Variant | MCP 근거 | 설치본(0.0.54) 확인 |
|---|---|---|---|---|---|
| breadcrumb·타이틀 | 1:33663, 1:35949 | (라우트 handle → MainContent 슬롯) | `pageHandles` 등록 | Layout | AppLayout 패턴 검증 완료 |
| 생성 버튼 | 1:35954 | Button | `color:'primary'` (기본 medium 32px) | ButtonProps | `ButtonProps.color` 일치 |
| 편집·삭제 버튼 | 1:35955~56 | Button | `color:'secondary'` | ButtonProps | 일치 |
| 동작 드롭다운 버튼 | 1:35957 | DropdownMenu + 트리거 Button | `menus`(항목 미정의 → 표시 전용), children=트리거 | DDM-LAYOUT-TRIGGER | export 확인 |
| 검색창 | 1:35959 | SearchInput | `value/onChange/onSearch`, `customSize:{width:240}`, placeholder | SRH-LAYOUT-WRAPPER, SRH-INTERACTION-SUBMIT | 설치본 value/onChange optional (MCP는 required 표기 — 사용상 controlled로 통일) |
| 새로고침 | 1:9193 inst. | IconButton | `icon:'refresh'`, `tooltip` | IconButtonProps | icon union에 `'refresh'` 존재 |
| 테이블 | 1:35961 | Table | `columns/data/totalCount`, `sorting/setSorting`, `globalFilter`, `useClientPagination`, `emptyMessage/emptySearchMessage`, 링크·버튼 셀은 `cell` 렌더러, `enableSorting:false`(요소 추가) | TableProps, TBL-INTERACTION-SORT 예제, TBL-FEEDBACK-SWITCH | Table + useTableSort/Pagination 훅 export 확인 |
| 행 "추가" 버튼 | I1:35977 | Button | `color:'tertiary'`, `size:'small'`(28px) | ButtonProps | 일치 |
| 페이징 바 | 1:36052 | Table 내장 Pagination | `pagination/setPagination`, 기본 size 10 | PGN-LAYOUT-BAR | Pagination export 확인 |
| 생성 모달 | 1:38670 | Modal | `title:'토폴로지 생성'`, `size:{width:480}`, `action`, `buttonTitle:'생성'`, `subButton`, `buttonDisabled`, `onRequestClose` | MDL-FEEDBACK-VISIBILITY, MDL-LAYOUT-ACTIONS, MDL-FEEDBACK-ACTION | ModalProps 전 필드 존재(전부 optional) |
| 토폴로지 명 입력 | I1:38679 | Input | `value/onChange/placeholder` | INP-LAYOUT-WRAPPER | InputProps 일치 |
| 배경화면 업로드 | I1:38680 | FileInput | `files/onAddFile/onDeleteFile`, `extensions:['jpg','jpeg','png']`, `onError` | FIN-LAYOUT-STRUCTURE, FIN-INTERACTION-EXTENSION, FIN-FEEDBACK-ERROR | form export 확인 |
| 설명 입력 | I1:38681 | Textarea | `value/onChange`, `customSize:{height:80}`, placeholder | TXA-LAYOUT-CUSTOM-SIZE | export 확인 |
| 뷰어 모달 | 1:38727 | Modal | `size:{width:1000}`, `action` 미지정(버튼 없음), `title`=토폴로지명 | Modal "사용자 지정" 예제 | `size?:{width?,height?}` 확인 |
| **그래프 (노드+연결선)** | 1:41048 등 | **없음 → 직접 구현** | §3.1 결정 | search_docs 0건 + list_components 부재 | topology/graph/canvas/flow export 없음 |

**MCP ↔ 설치본 차이 (실사용 영향 없음, 기록)**: Modal·SearchInput의 일부 props가 MCP 문서에서는 required, 설치본 타입에서는 optional. controlled 패턴으로 MCP 문서 기준으로 넘기면 양쪽 모두 만족.

## 5. 미해결 사항

없음. spec의 [NEEDS CLARIFICATION] 2건은 specify 단계에서 사용자 결정으로 해소됨(생성 → 세션 내 목록 반영 / 작업 버튼 → 표시만·클릭 무동작).
