# Tasks: 네트워크 토폴로지 관리 페이지

**Input**: Design documents from `/specs/004-network-topology/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 프로젝트에 테스트 러너 없음 — 테스트 태스크 대신 quickstart.md 검증 태스크와 lint/build 게이트를 사용한다.

**Organization**: spec.md의 User Story(P1~P4) 단위 페이즈로 구성. 각 스토리는 독립 검증 가능.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬 수행 가능 (다른 파일, 미완료 태스크 의존 없음)
- **[Story]**: US1(목록)·US2(뷰어)·US3(생성)·US4(작업 버튼)

## Path Conventions

단일 SPA 프로젝트. feature 루트 = `src/features/network-topology/` (plan.md 구조 참조).

---

## Phase 1: Setup

**Purpose**: feature 골격과 정적 asset 준비

- [X] T001 feature 디렉터리 골격 생성: `src/features/network-topology/{assets,components,hooks,model,types}` (빈 디렉터리, gpu-dashboard 구조와 동일)
- [X] T002 [P] Figma 노드 아이콘 5종 다운로드·커밋: `src/features/network-topology/assets/node-{instance,db,network-external,node,server}.svg` — Figma MCP `get_design_context`(node `1:38727`)를 다시 호출해 신선한 asset URL을 얻어 저장(기존 URL은 만료 가능, research.md §1.4의 소스 노드 매핑 참조). instance는 SVG asset이 없으면 색상 사각형 3개(`#4d3bc2`/`#6f5af4`/`#a496ff`) 구성을 svg로 작성

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 스토리가 의존하는 타입·mock·훅·라우트

**⚠️ CRITICAL**: 이 페이즈 완료 전에는 어떤 User Story도 시작할 수 없음

- [X] T003 ViewModel 타입 정의: `src/features/network-topology/types/topology.ts` — `TopologyNodeType`, `TopologyNodeView`, `TopologyLinkView`, `TopologyView`, `TopologyCreateInput` (data-model.md 필드·검증 규칙 그대로. API 계약 아님을 주석으로 명시)
- [X] T004 mock fixture 작성: `src/features/network-topology/model/fixtures.ts` — `TOPOLOGY_FIXTURES: TopologyView[]` 25건 이상. 필수 케이스: ① 5개 노드 유형+링크 전부 포함(Figma 1:38727 배치 근사 좌표), ② 링크 없는 토폴로지, ③ `nodes: []`, ④ `backgroundFileName/description` null 행, ⑤ 긴 이름·설명 행. 비동기·지연 금지 (depends on T003)
- [X] T005 목록 상태 훅: `src/features/network-topology/hooks/useTopologyList.ts` — `useState(TOPOLOGY_FIXTURES)` 기반. 반환: `topologies`, `addTopology(input: TopologyCreateInput)`(data-model.md 상태 전이: randomUUID·현재시각 포맷·nodes/links 빈 배열), `refresh()`(현 상태 재적용) (depends on T004)
- [X] T006 페이지 셸 + 라우트 등록: `src/pages/NetworkTopologyPage.tsx` 신설(`<div className="px-6 pb-6">` 래퍼, 최소 렌더) 및 `src/app/router.tsx`의 `pageElements['/network/topology']`·`pageHandles['/network/topology'] = { breadcrumb: ['CMP','네트워크','토폴로지 관리'], title: '토폴로지 관리' }` 등록. menuTree·AppLayout 무변경 (contracts/ui-contract.md 라우트 계약)

**Checkpoint**: `/network/topology` 진입 시 breadcrumb·제목이 레이아웃 슬롯에 표시되고 빈 콘텐츠가 렌더됨

---

## Phase 3: User Story 1 - 토폴로지 목록 조회 (Priority: P1) 🎯 MVP

**Goal**: 목록 테이블 + 툴바(검색·새로고침) + 정렬·페이징·빈 상태 — Figma 1:33659

**Independent Test**: `/network/topology` 진입 → mock 목록이 Figma 레이아웃대로 표시, 검색·정렬·페이지 이동·새로고침 동작 (quickstart §2 1~3, 8)

### Implementation for User Story 1

- [X] T007 [P] [US1] 테이블 컴포넌트: `src/features/network-topology/components/TopologyTable.tsx` — innogrid-ui `Table` 조립. 컬럼: `name`(링크 스타일 셀, 클릭 시 `onSelectTopology(row)` prop 호출) · `backgroundFileName` · `description` · `createdAt` · `actions`(header '요소 추가', `enableSorting: false`, tertiary small `Button` "추가" 무동작). null 셀 `-` 표시. `useTableSort` + `sorting/setSorting`, `useClientPagination: true` + `pagination/setPagination`(기본 pageSize 10), `globalFilter` prop 전달, `emptyMessage`/`emptySearchMessage` 구분 문구, `getRowId: row => row.id` (research.md §4 매핑, TBL-INTERACTION-SORT 예제 패턴)
- [X] T008 [P] [US1] 툴바 컴포넌트: `src/features/network-topology/components/TopologyToolbar.tsx` — 좌: `Button` 생성(primary, `onClickCreate` prop)·편집(secondary)·삭제(secondary)·동작(secondary, 트리거 구성은 T018) → 세로 구분선(Tailwind h-7 w-px 구조 요소) → `SearchInput`(`customSize:{width:240}`, placeholder "검색어를 입력해주세요.", `onSearch` prop). 우: `IconButton icon="refresh"`(`onRefresh` prop). 편집·삭제는 onClick 미배선(FR-020)
- [X] T009 [US1] 페이지 조립: `src/pages/NetworkTopologyPage.tsx` — `useTopologyList` + `useState`(globalFilter) 연결. Toolbar `onSearch` → globalFilter 갱신, `onRefresh` → `refresh()`, Table에 `topologies`·`globalFilter`·`totalCount` 전달 (depends on T007, T008)
- [X] T010 [US1] quickstart §1(페이지 골격·툴바·테이블·페이징 시각 대조) + §2 1~3, 8(정렬/검색/페이징/새로고침) 검증 및 어긋남 수정 (depends on T009)

**Checkpoint**: 목록 화면 단독으로 완결 — MVP 시연 가능

---

## Phase 4: User Story 2 - 토폴로지 상세(구성도) 보기 (Priority: P2)

**Goal**: 토폴로지명 클릭 → 1000px 뷰어 모달에 정적 그래프 표시 — Figma 1:38727

**Independent Test**: 목록에서 이름 클릭 → 모달 열림, 5유형 노드·실선·라벨 표시, 빈 그래프 케이스, X·Esc 닫기 (quickstart §2 4)

### Implementation for User Story 2

- [X] T011 [P] [US2] 그래프 컴포넌트(직접 구현): `src/features/network-topology/components/TopologyGraph.tsx` — contracts/ui-contract.md의 `TopologyGraphProps` 준수. 상대 위치 컨테이너 + SVG 레이어(`<line>` — 노드 중심(x+20, y+20) 연결, stroke `#dedede`) + 절대 배치 노드(40px 원형 `#f2f2f2` radius-full + `assets/` 아이콘 `<img alt="{type}">` + label 있으면 하단 13px 텍스트). `role="img"`, `aria-label="{topologyName} 토폴로지 구성도"`, `data-testid="topology-graph"` / `topology-node-{id}`. 인터랙션 없음. innogrid-ui 대응 부재 확인은 research.md §3.1 인용 (depends on T002, T003)
- [X] T012 [US2] 뷰어 모달: `src/features/network-topology/components/TopologyViewerModal.tsx` — innogrid-ui `Modal` `size:{width:1000}`, `title`=토폴로지명, `action` 미지정(하단 버튼 없음), `isOpen/onRequestClose`, 본문 중앙에 `TopologyGraph` (depends on T011)
- [X] T013 [US2] 페이지 연결: `src/pages/NetworkTopologyPage.tsx` — `useState<TopologyView | null>`(선택 토폴로지), Table `onSelectTopology` → 세팅·모달 열기, 닫기 시 null (depends on T012)
- [X] T014 [US2] quickstart §1(뷰어 모달 시각 대조) + §2 4 검증: 5유형 fixture 재현 배치, `nodes: []` 빈 그래프, X·Esc 닫힘 (depends on T013)

**Checkpoint**: US1 + US2 각각 독립 동작

---

## Phase 5: User Story 3 - 토폴로지 생성 모달 (Priority: P3)

**Goal**: 생성 모달(필수값 검증·파일 업로드) + 확정 시 세션 내 목록 반영 — Figma 1:38670, FR-015~019

**Independent Test**: 생성 클릭 → 모달, 필수 미충족 시 생성 disabled → 충족 시 활성 → 확정 시 목록에 행 추가, 새로고침 시 초기화 (quickstart §2 5~6)

### Implementation for User Story 3

- [X] T015 [US3] 생성 모달: `src/features/network-topology/components/TopologyCreateModal.tsx` — innogrid-ui `Modal`(`title:'토폴로지 생성'`, `size:{width:480}`(Figma 1:38671 폭), `buttonTitle:'생성'`, `action`, `subButton`=취소 `Button color:'secondary'`, `buttonDisabled` = name.trim()==='' || !file, `onRequestClose`) + `Input`(토폴로지 명, 필수 마크) + `FileInput`(`files/onAddFile/onDeleteFile`, `extensions:['jpg','jpeg','png']`, `onError` 메시지 필드 하단 표시, 필수 마크) + `Textarea`(설명, `customSize:{height:80}`). 닫힐 때 폼 상태 초기화(FR-018). `onCreate(input: TopologyCreateInput)` prop 호출 (depends on Phase 2)
- [X] T016 [US3] 페이지 연결: `src/pages/NetworkTopologyPage.tsx` — 모달 open 상태 `useState`, Toolbar `onClickCreate` → 열기, `onCreate` → `addTopology(input)` 후 닫기 (depends on T015)
- [X] T017 [US3] quickstart §1(생성 모달 시각 대조) + §2 5~6 검증: disabled↔활성 전환, txt 거부 오류 표시, 확정 후 새 행(빈 그래프)·브라우저 새로고침 시 초기화 (depends on T016)

**Checkpoint**: US1~US3 독립 동작

---

## Phase 6: User Story 4 - 작업 버튼 표시 (Priority: P4)

**Goal**: 편집·삭제·동작·행 "추가" 버튼을 Figma 외형대로 표시, 클릭 무동작 — FR-020

**Independent Test**: 4개 버튼이 Figma 배치·형태로 표시되고 클릭 시 아무 변화·콘솔 오류 없음 (quickstart §2 7)

### Implementation for User Story 4

- [X] T018 [US4] 동작 버튼 외형 확정: `src/features/network-topology/components/TopologyToolbar.tsx` — "동작" 버튼은 **트리거 외형만 렌더하고 DropdownMenu에 연결하지 않는다**(빈 메뉴 패널이 열리는 상태 자체가 Figma 미정의이므로). 화살표 포함 외형은 Figma 1:35957 기준(Button `color:'secondary'` + 드롭다운 화살표 아이콘 조합, 클릭 무동작·콘솔 무오류). 편집·삭제(툴바)와 "추가"(테이블 행) 버튼의 무동작 상태 재확인 (depends on T008)
- [X] T019 [US4] quickstart §2 7 검증: 4개 버튼 클릭 무동작·콘솔 오류 0 확인 (depends on T018)

**Checkpoint**: 전체 User Story 완료

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T020 [P] 최종 시각 대조: quickstart §1 전체 6항목을 Figma 3노드(1:33659, 1:38670, 1:38727)와 나란히 비교, 간격·타이포·상태 어긋남 수정. innogrid-ui 컴포넌트 외형을 Tailwind로 덮지 않았는지 점검(constitution I)
- [X] T021 품질 게이트: `npm run lint` + `npm run build` 무오류 (quickstart §3). 오류 시 수정 후 재실행
- [X] T022 최종 점검: 브라우저 네트워크 탭에서 백엔드 호출 0건(FR-021), 콘솔 오류 0건, spec.md SC-001~005 충족 확인 및 남은 이슈 기록

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 의존 없음 — 즉시 시작. T001·T002 병렬 가능
- **Phase 2 (Foundational)**: T003 → T004 → T005 순차, T006은 T001 이후 아무 때나(T003~005와 병렬 가능). **모든 US를 블로킹**
- **Phase 3 (US1)**: Phase 2 완료 후. 다른 스토리 의존 없음
- **Phase 4 (US2)**: Phase 2 + T002(아이콘) 완료 후. 테이블 링크 클릭 진입은 US1과 통합되지만 TopologyGraph/ViewerModal 자체는 독립 구현·검증 가능
- **Phase 5 (US3)**: Phase 2 완료 후. 툴바 생성 버튼(T008)과 통합
- **Phase 6 (US4)**: T008 완료 후
- **Phase 7 (Polish)**: 모든 스토리 완료 후

### User Story Dependencies

- US1: 독립 (MVP)
- US2: 진입점만 US1의 테이블에 의존 (컴포넌트는 독립)
- US3: 트리거만 US1의 툴바에 의존 (모달은 독립)
- US4: US1의 툴바·테이블 파일을 수정 (같은 파일 — US1 완료 후 진행)

### Parallel Opportunities

```text
Phase 1: T001 ∥ T002
Phase 2: (T003→T004→T005) ∥ T006
Phase 3: T007 ∥ T008 → T009 → T010
Phase 4: T011은 Phase 2+T002 직후 언제든 착수 가능 (US1과 병렬)
Phase 4~5: US2(T011~014) ∥ US3(T015~017) — 서로 다른 파일 (단 T013·T016은 같은 페이지 파일 → 순차)
```

## Implementation Strategy

**MVP First**: Phase 1 → 2 → 3(US1) 완료 후 중단·검증 — 목록 화면만으로 시연 가능한 최소 증분.

**Incremental Delivery**: US1(목록) → US2(뷰어) → US3(생성) → US4(작업 버튼) 순으로 각 체크포인트에서 quickstart 해당 절 검증 후 다음 진행. 마지막에 Phase 7 게이트.

**주의**: `src/pages/NetworkTopologyPage.tsx`는 T006·T009·T013·T016이 순차 수정하는 공유 파일 — 병렬 금지. constitution V에 따라 이 기능 외 파일(공통 레이아웃, menuTree, 타 feature) 수정 금지.
