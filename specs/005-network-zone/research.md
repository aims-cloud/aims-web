# Research: 네트워크 구역 관리 UI

**Date**: 2026-08-31 | **Spec**: [spec.md](./spec.md)

본 문서는 구현 전 조사(Figma get_design_context 전 노드 호출, 기존 코드 분석, innogrid-ui MCP 확인, @innogrid/ui@0.0.54 설치본 교차 검증)의 결과와 결정을 기록한다. Technical Context의 NEEDS CLARIFICATION은 없음(스펙 단계에서 3건 모두 해소).

## R-1. Figma 조사 — get_design_context 호출 이력

3개 참조 노드 전부 호출 완료. 목록·상세는 전체 노드가 컨텍스트 한도를 초과해 섹션 단위로 분할 조회함.

| 노드 | 결과 |
|---|---|
| `1:40444` (목록 전체) | 101.9KB 초과 → 섹션 분할: `1:40464`(브레드크럼) `1:40469`(툴바) `1:40481`(테이블 헤더) `1:40488`(행) `1:41184`(선택 행 + `10:110316` 하이라이트) `1:40548`(페이징) `1:46544`(하단 패널) |
| `1:41004` (생성 모달) | 단일 호출로 완료 (`3:56096` 모달 본체) |
| `1:43528` (상세 전체) | sparse metadata 반환 → 섹션 분할: `1:43549`(브레드크럼) `1:44268`(타이틀+버튼+상세 정보 카드) `1:44314`(탭) `1:44317`(서브넷 툴바) `1:48062`(서브넷 헤더) `1:48072`(서브넷 행) |

**확인된 화면 사실** (spec의 FR에 반영됨):

- 목록 테이블 4컬럼(이름/설명/생성 일시/수정 일시), 전 컬럼 정렬 아이콘, 체크박스 없음, 행 작업 메뉴 없음, 상태 Badge 없음
- 선택 행 표현: 행 전체 오버레이 `bg rgba(0,102,255,0.06)` (`10:110316`)
- 페이징: 페이지 크기 드롭다운(10) + "전체 N" + 페이지 입력 "1 / 58" + 이전/다음 — innogrid Table 내장 페이징과 동일 구성
- 하단 패널: 탭 상세/서브넷/네트워크 인터페이스/행위 이력 + 우측 "상세 보기" tertiary 버튼. 상세 탭만 내용 정의(2열 key-value)
- 생성 모달: 480px, 이름(필수 별)/설명(80px textarea), 취소/생성(비활성 시 `#d4e8ff`)
- 상세 화면: 브레드크럼 4단계, 편집/삭제 secondary, "상세 정보" 헤더 카드(6px 라운드 테두리), 하단 탭 3종(서브넷 기본 활성), 서브넷 툴바(생성 활성·편집/삭제 비활성 + excel/refresh 아이콘), 서브넷 7컬럼 + IP 이용률(진행 막대 #0066FF, "14 / 254" + "5%")
- 색 토큰: primary #268EFF, 선택 오버레이 rgba(0,102,255,0.06), 행 테두리 #F2F2F2, 헤더 테두리 #CFCFCF — 모두 innogrid-ui 컴포넌트가 자체 표현하므로 코드에서 직접 사용할 일은 직접 구현 3종에 한정

## R-2. 기존 코드 구조 (재사용 대상)

| 항목 | 위치 | 재사용 방식 |
|---|---|---|
| 라우터 | `src/app/router.tsx` | `pageElements['/network/zone']` + `pageHandles['/network/zone']` 등록. menuTree에 `/network/zone`("네트워크 구역") **이미 존재** — 메뉴 수정 불필요 |
| breadcrumb/title | `src/shared/components/layout/AppLayout.tsx` + `src/shared/types/route.ts`(AppRouteHandle) | 라우트 `handle`만 제공하면 자동 렌더. 페이지에서 브레드크럼 직접 렌더 금지(MainContent 슬롯 상시 렌더 제약) |
| 목록 페이지 패턴 | `src/pages/NetworkTopologyPage.tsx`, `src/features/network-topology/*` | 툴바/테이블/모달 컴포넌트 분해, `h-full flex-col` + `grid min-h-0 flex-1` 래핑(Table 가상 스크롤의 높이 확정 요구), 페이지 패딩 `px-6 pb-6` |
| Table 사용 선례 | `TopologyTable.tsx` | `useTableSort`/`useTablePagination`, `cell` 콜백 파라미터에 `{ row: TableRow<T> }` 타입 명시 필요(라이브러리가 @tanstack/react-table 타입 의존 미선언) |
| Modal 선례 | `TopologyCreateModal.tsx` | `isOpen`/`size={{width:480}}`/`action`/`buttonTitle`/`buttonDisabled`/`subButton`/`onRequestClose` 패턴, 필수 라벨 행 직접 구성 |

**Decision**: TanStack Query·Zustand 미사용. **Rationale**: 서버 상태 없음(fixture 정적), 여러 페이지 공유 상태 없음 — constitution IV의 상태 배치 원칙상 지역 상태가 맞다. **Alternatives**: Query 도입(선례 0건, 서버 미연동 단계에서 무의미) — 기각.

## R-3. innogrid-ui 후보 확인 — Table

- MCP `get_component_props`: 31개 props 확인 — columns/data/totalCount(required), getRowId, isLoading/isError/emptyMessage/emptySearchMessage/errorMessage, onClickRow/activeRowId, usePagination(기본 true)/useClientPagination/pagination/setPagination/pageSizeOptions, rowSelection/setRowSelection/useMultiSelect/enableRowSelection, globalFilter/setGlobalFilter, sorting/setSorting, rowHeight 등
- MCP `get_component_spec` TBL-INTERACTION: SORT(정렬 미제공 화면은 정렬 UI 노출 금지), SEARCH(검색 결과 없음 ≠ 데이터 없음 구분), PAGE(끝 페이지 이동 불가), **SELECT(단일·다중 모드는 화면당 하나만, 혼합 금지)**, EXPAND, RESIZE
- 설치본 `dist/components/table/type.d.ts` 대조: 위 필드 전부 존재 + `globalFilterFn?: FilterFnOption<T>` (MCP 문서에 없는 추가 필드 — 컬럼 한정 검색에 사용)

**Decision**: 단일 선택 = `rowSelection`/`setRowSelection`(useMultiSelect 미설정), 검색 = `globalFilter` + 컬럼 선택 시 `globalFilterFn`. **Rationale**: Figma가 행 전체 하이라이트 단일 선택이며 spec FR-010이 다중 선택을 배제. **Alternatives**: `onClickRow`+`activeRowId` 조합(activeRowId는 "다중 선택 시 작업 대상 강조" 용도로 문서화됨 — 용도 불일치) — 기각.

## R-4. innogrid-ui 후보 확인 — Select / SearchInput / Button / IconButton

- Select: MCP props — options/value/onChange/placeholder/customSize.width/isMulti(칩 UI)/menuPortalTarget 등. 단일 선택 예제 확인(`value: Option | null`). 설치본 `SelectProps`·`SelectSingleValue` export 확인
- SearchInput: 기존 선례(`TopologyToolbar.tsx`) — value/onChange/onSearch(Enter 확정)/placeholder/customSize. 설치본 export 확인
- Button: 선례 다수. primary/secondary/tertiary, size medium(32px)
- IconButton: 설치본 `IconButton.d.ts` icon union에 **`refresh`, `excel` 포함** 확인(내보내기 아이콘 대응 가능). className/style은 Omit — 크기 조정은 래퍼로만

## R-5. innogrid-ui 후보 확인 — Tabs

- MCP props: `labels: string[]`, `components: ReactNode[]` (required 2종). examples 10건: type 4종(primary~quaternary), 제어(value/onValueChange)/비제어(defaultValue), activationMode
- 설치본 `Tabs.d.ts`: `labels/components/type/onValueChange` + radix TabsProps(Omit className/style) — MCP 문서와 일치, value/defaultValue는 radix 상속으로 문자열 인덱스

**Decision**: 하단 패널·상세 하단 모두 Tabs 사용, Figma의 "탭바 우측 버튼"(상세 보기)은 Tabs 외부에서 flex 래퍼로 배치할 수 없음(탭바가 컴포넌트 내부) → **탭바와 같은 행처럼 보이도록 상단 우측 절대 배치 또는 탭 위 별도 행** 중 목록 하단 패널은 Figma 레이아웃(같은 행)이 명확하므로 래퍼 `relative` + 버튼 `absolute right-0` 접근. **Rationale**: Tabs 내부 DOM에 개입하지 않고 시각 결과만 일치시킴. **Alternatives**: Tabs 미사용 커스텀 탭바(constitution I 위반) — 기각.

## R-6. innogrid-ui 후보 확인 — Modal / Input / Textarea / AlertDialog

- Modal: 설치본 `ModalProps` 전 필드 optional — title/isOpen/onRequestClose/size({width,height})/action/buttonTitle/buttonDisabled/subButton/isButtonLoading. 선례 `TopologyCreateModal` 존재
- Input/Textarea: 선례 존재(생성 모달), placeholder 지원
- AlertDialog: MCP props — children(본문)/isOpen/onClickClose(required), onClickConfirm(확인 후 자동 닫힘)/type('error'|'success'|'info')/title/confirmButtonText/cancelButtonText. data-testid: alert-dialog/confirm-button/cancel-button. 설치본 export + `useAlertDialog` 훅(Provider 필요) 확인

**Decision**: 삭제 확인은 `AlertDialog` 직접 렌더(훅 미사용). **Rationale**: `useAlertDialog`는 AlertDialogProvider 배선 전제 — 현재 providers.tsx 배선 여부에 의존하지 않는 직접 렌더가 최소 변경. **Alternatives**: Provider 배선 + 훅(전역 설정 변경 필요, 범위 확대) — 기각.

## R-7. innogrid-ui 후보 확인 — Progress

- MCP props: value(0~100, 경계 보정)/color(**required**)/customSize.{width,height}. 설치본 `ProgressProps` 일치

**Decision**: 서브넷 IP 이용률 막대 = `<Progress value={pct} color="#0066FF" customSize={{height:4, width:'100%'}}/>`, 상단 "used / total"·"pct%" 라벨 행은 직접 구성. **Rationale**: Progress는 막대만 제공, 라벨 조합 형태 없음(MCP 명세 확인).

## R-8. 대응 컴포넌트 부재 확인 (직접 구현 3종)

MCP `list_components` 46종 전수 + 설치본 `dist/exports/*.d.ts` 전수 대조로 아래 3종은 대응 컴포넌트가 없음을 확인함(constitution I의 "직접 구현 허용 전 확인" 충족):

1. **KeyValueTable** (Figma 테이블_좌우 `1:46548`/`1:47994`): 2열 라벨(160px, SemiBold)-값 구조, 행 높이 42px, 상하 #CFCFCF·행간 #F2F2F2 테두리
2. **ContentCard** (Figma 컨텐츠_헤더 `1:44271`): 헤더 44px("상세 정보", SemiBold 14px) + 본문 p-20, 테두리 #DEDEDE 라운드 6px
3. **IP 이용률 셀 라벨 행**: R-7 참조 (Progress와 조합)

주의: 설치본에는 MCP 미문서화 export(Drawer, Popover, Flex 등)가 있으나 constitution I에 따라 사용하지 않는다.

## R-9. 상세 라우트 등록 방식

**Decision**: `router.tsx` `createBrowserRouter` children에 leafRoutes 스프레드와 별도로 `{ path: 'network/zone/:zoneId', element: <NetworkZoneDetailPage/>, handle: {...} }` 1건 추가. **Rationale**: 라우트는 menuTree 리프에서 자동 파생되는데 상세는 메뉴 항목이 아님 — 기존 자동 파생 구조를 건드리지 않는 최소 추가. **Alternatives**: menuTree에 숨김 리프 추가(메뉴 모델 오염) — 기각. **미해결 리스크(R-11)**: LNB 활성 상태(`useMenuActivation`)가 `:zoneId` 하위 경로에서 "네트워크 구역" 메뉴를 활성으로 유지하는지 미확인 — 구현 첫 단계에서 확인.

## R-10. Figma asset URL 정책

**Decision**: `figma.com/api/mcp/asset/...` 임시 URL(7일 만료)을 소스 코드·fixture 어디에도 남기지 않는다. **Rationale**: 만료 후 조용히 깨짐. **적용**: 이 기능에서 필요한 모든 시각 요소는 innogrid-ui 내장으로 대체 가능함을 확인 — 정렬 아이콘(Table 내장), 검색 아이콘(SearchInput 내장), 드롭다운 화살표(Select 내장), refresh/excel(IconButton), 페이징 화살표(Table 내장), 브레드크럼 구분자(BreadCrumb 내장), 모달 X(Modal 내장), 필수 별표(텍스트 `*` + red 스타일로 재현 — 선례 TopologyCreateModal 방식). **잔여 asset 다운로드 필요 건: 0건.**

## R-11. 미해결 확인 항목 — 구현 단계에서 전부 확정 (2026-08-31)

| ID | 항목 | 확인 결과 |
|---|---|---|
| R-11a | 상세 경로에서 LNB 활성 유지 | **수정 불필요** — `useMenuActivation.ts:18-20`의 `matchesPrefix`가 세그먼트 경계 prefix 매칭(`itemPath + '/'`)이라 `/network/zone/:zoneId`에서 "네트워크 구역" 활성 유지. 실행 화면으로도 확인 |
| R-11b | `globalFilterFn` 컬럼 한정 검색 | **대안 채택** — 함수 자체는 동작하나 tanstack table이 `globalFilterFn` 교체(검색 컬럼 변경)를 필터 재계산 의존성으로 삼지 않아 컬럼 전환이 반영되지 않음(실행 검증). 페이지 사전 필터링(`matchesZoneSearch`/`matchesSubnetSearch`) + 검색어 유무로 `emptyMessage` 문구 분기로 구현 |
| R-11c | Tabs 활성 탭 스타일 | 기본(primary) type이 Figma small 탭(13px, 활성 밑줄 #268EFF)과 시각적으로 일치 — 육안 대조 통과 |
