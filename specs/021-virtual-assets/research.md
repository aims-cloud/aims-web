# Research: 가상화 자산 UI (021-virtual-assets)

**Date**: 2026-09-07 | **Spec**: [spec.md](./spec.md) | **Figma**: 13:165788

## R-1. Figma 판독 (get_metadata + get_design_context + screenshot, 1920x1080)

### R-1a. 레이아웃 골격

| 영역 | 노드 | 위치/크기 | 판독 |
|------|------|-----------|------|
| GNB / LNB / 브레드크럼 / 타이틀 | 13:169396, 13:167945, 13:165794, 13:165796 | 기존 AppLayout 동일 | 라우트 handle로 렌더 — 신규 작업 없음 |
| 콘텐츠 프레임 | 13:165797 | x=24(px-6), y=52, w=1624 | 020 page root `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`과 동일 |
| 툴바 | 13:165798 | h=32, 좌 그룹 w=610, 우측 새로고침 32x32 | `justify-between` |
| 테이블 | 13:165806 | y=48(툴바 아래 gap 16), w=1624 | 헤더 42 + 행 42 |
| 페이징 | 13:165955 | y=714, h=32, 표 하단 gap 10 | Table 내장 페이저(페이지 크기 Select 10 + "전체 N" + 페이지 입력 + 이전/다음) |

### R-1b. 툴바 (13:165798)

- 분류 Select 13:165800: **w=160**, h=32, 내부 라벨 "분류" + placeholder "선택해주세요." → innogrid Select `label="분류"` + `customSize={{ width: 160 }}` (SEL-LAYOUT-LABEL 확인).
- 세로 구분선 13:165801: h=28, 1px, 좌우 gap 12 → 020과 동일 `<div className="h-7 w-px bg-gray-75" />`.
- 검색 대상 Select 13:165803: **w=140**, placeholder "선택해주세요." (라벨 없음) → `customSize={{ width: 140 }}`. 검색 대상은 기본값 호스트명이 있으므로 placeholder는 보이지 않는다(Clarifications).
- SearchInput 13:165804: **w=280**, placeholder "검색어를 입력해주세요." → `customSize={{ width: 280 }}`.
- 검색 대상과 검색창 gap 6, 구분선 양측 gap 12.
- 우측 새로고침 13:165805: 32x32 refresh 아이콘 → `IconButton icon="refresh" tooltip="새로고침"`(020 동일).

### R-1c. 상위 테이블 (13:165808 헤더, 13:165819~ 행)

- 첫 컬럼 **w=44** 고정(확장 전용, 헤더 빈칸). 나머지 8컬럼 각 197.5 = (1624-44)/8 **균등 flex**.
- 헤더 42px, 폰트 SemiBold 13 gray-900, 정렬 아이콘 존재 → 8개 데이터 컬럼 모두 정렬 가능.
- 행 42px, Medium 13 gray-600. 확장 셀은 chevron(닫힘 `>`, 열림 `v`).
- 열 순서: 배포영역 · 호스트명 · 별칭 · 시리얼 넘버 · 가상서버 수 · 데이터스토어 수 · vCore · 할당된 코어 (spec FR-005 일치).
- 더미 값: vCenter / 192.168.173.42 / host43 / GGC878S87AS / 1 / 1 / 20 / 1 — 호스트명 자리에 IP가 들어가 있음(디자인 더미). fixture는 spec 데이터 모델을 따르고 호스트명은 이름 형태로 둔다.
- 페이저 "전체 326 / 58페이지"는 더미 — 전체 건수는 fixture에서 계산(FR-007).

### R-1d. 펼침 영역 (13:165849)

- 패널: **bg gray-10(#f9f9f9)**, padding 16, 하단 border gray-25. 내부에 **테두리(gray-100 1px) 있는 흰 카드**로 중첩 표.
- 중첩 표 컬럼(6): 가상서버명 218 · 별칭 218 · 시스템 상태 218 · **IP 주소 360(고정)** · 클러스터 218 · **데이터스토어 360(고정)**. 총 1592 = 1624 - 32. 즉 4개 flex + 2개 고정 360 → ColDef `size: 360` 지정, 나머지 기본.
- 헤더에 정렬 아이콘 존재 → 중첩 표도 정렬 허용(spec Out of Scope의 "중첩 Table 정렬" 항목은 **Figma와 충돌** — R-3d 참고).
- 행 값: 가상서버명 "test서버" **파란색(status/positive1 #0066ff)** — 링크 시각. 별칭 gray-600. 시스템 상태 **칩 "Active"**(bg #ddfad6 / text #31ab17, 높이 26, radius 20). IP "192.168.173.42, fe80::…" 쉼표 구분. 데이터스토어 "edu02_Local_Datastore, 173.41_local_datastore2" 쉼표 구분.
- 펼침 예시는 5행, 페이지네이션 없음.

### R-1e. 충돌·판정

| 항목 | Figma | Spec | 판정 |
|------|-------|------|------|
| 중첩 표 정렬 아이콘 | 있음 | Out of Scope "중첩 Table의 정렬" | 020 하위 표가 정렬을 지원(useTableSort)하고 Table 헤더가 기본 정렬 UI를 그리므로 **정렬 허용**(구현 비용 0). spec Out of Scope 문구는 "페이지네이션·확장"만 남기도록 계획 단계에서 정정 권고 — 기능 추가가 아니라 컴포넌트 기본 동작 유지. |
| 가상서버명 파란색 | 링크 색 | 상세 이동 없음(FR-023) | **정적 텍스트 + `text-status-positive` 토큰**(index.css `--color-status-positive: #0066ff` 존재). 클릭 동작·링크 태그 없음. |
| 시스템 상태 칩 | 녹색 Active | Clarifications: Figma 판독으로 확정 | **Badge 사용 확정** — `color='important'`가 #DDFAD6/#31AB17(006·008·007 판정 승계, NodeStatusBadge 주석). 상태 집합·매핑은 R-3c. |
| 호스트명 더미가 IP | 디자인 더미 | hostName 문자열 | fixture는 호스트명 형태(예: `esxi-host-01`) 사용, IP는 하위 가상서버 ipAddresses에만. |

## R-2. INNOGRID UI 검증 (MCP 문서 + `node_modules/@innogrid/ui` 0.0.54 dist 타입)

| 컴포넌트 | 검증 결과 | 사용 |
|----------|-----------|------|
| Table (`dist/components/table/type.d.ts`) | props: `columns/data/totalCount(필수)`, `getRowId`, `isLoading`, `emptyMessage`, **`emptySearchMessage`**, `onClickRow`, `useClientPagination`, `pagination/setPagination`, `usePagination`, `sorting/setSorting`, `useExpand`, `getRowCanExpand`, `renderSubComponent`, **`customState?: CoreOptions<T>['state']`**, `initialState`, `rowStyle`. **expanded 전용 제어 prop·onExpandedChange 없음** — 020과 동일하게 `customState={{ expanded }}`로 제어. | 상위 표·중첩 표 |
| `emptySearchMessage` | 타입 존재. 검색어(globalFilter) 기반 내부 분기이므로 외부 필터에는 반응하지 않을 가능성 — 020은 `emptyMessage`에 삼항으로 문구를 전달. **020 방식 유지**(FR-013 문구 분리는 `filterApplied` 삼항으로 충족). | 상위 표 |
| ExpandCellButton (`ExpandCellButton.d.ts`) | `{ row, onClick?: (row) => void }`. `row.getCanExpand()` false면 null 렌더(FR-014 내장), 클릭 시 stopPropagation + toggleExpanded + onClick(row)(TBL-SYS-GUARD, FR-016 내장). controlled expanded에서는 내부 toggle이 덮여 **onClick에서만 상태 전환**(020 코드 주석 검증). | 확장 컬럼 셀 |
| ExpandHeaderButton | export 존재하나 Figma 헤더 첫 칸은 빈칸 → **미사용**, `header: ''`. | — |
| useTableSort / useTablePagination (`hooks/external`) | `useTableSort()` → `{ sorting, setSorting, initializeSort }`; `useTablePagination({ initialState: { pageIndex: 0, pageSize: 10 } })` → `{ pagination, setPagination, initializePagination }`. 27개 화면 모두 pageSize 10. | 상위 표 |
| Select | `options/value/onChange`, `label`(필드 내 라벨), `customSize.width`, `placeholder`. value는 옵션 객체 또는 null. | 분류(label="분류", width 160) · 검색 대상(width 140) |
| SearchInput | `value/onChange(필수)`, `onSearch(keyword)` = Enter 시 호출, `customSize.width`, `placeholder`. 검색 아이콘 클릭 동작은 문서에 별도 prop 없음 → **Enter = onSearch**가 "SearchInput 검색 동작". 020과 동일하게 toolbar 내부 keyword 상태 + onSearch로 확정 전달. | width 280 |
| IconButton | `icon`(문자열), `tooltip`(aria-label 겸용), `onClick`. | `icon="refresh" tooltip="새로고침"` |
| Badge (`Badge.d.ts`) | `color: important/error/warning/normal/neutral/purple/pink`, className·style 차단. **important = 녹색(#DDFAD6/#31AB17)**, normal = 파랑, neutral = 회색, error = 빨강, warning = 노랑(프로젝트 기존 매핑 주석 근거). | 시스템 상태 셀 `meta.enableTooltip false` |
| ColDef meta | `meta?: { enableCopy?, enableTooltip? }`. 긴 문자열 셀은 Table 기본 tooltip/ellipsis 정책 → IP·데이터스토어 셀은 accessorFn으로 `join(', ')` 문자열을 반환해 기본 정책을 그대로 사용(FR-017, 사용자 지시). | 중첩 표 |

HTML/CSS 직접 구현 허용 범위(Constitution I 확인): 툴바 세로 구분선(1px div — innogrid에 Divider 컴포넌트 없음, 020 선례), 펼침 패널 배경/패딩 래퍼(`renderSubComponent` 반환 컨테이너), 가상서버명 색상 토큰. 그 외 모든 요소는 innogrid-ui.

## R-3. 결정 (Decision / Rationale / Alternatives)

### R-3a. 확장·단일 펼침

- **Decision**: 상위 표 컬럼 0 = `{ id: 'expand', header: '', size: 44, enableSorting: false, meta: { enableTooltip: false }, cell: <ExpandCellButton row onClick={toggleSingle} /> }`. `VirtualAssetTable`이 `expandedId: string | null` 지역 상태를 갖고 `customState={{ expanded: expandedId === null ? {} : { [expandedId]: true } }}`로 Table에 주입. `getRowCanExpand={(row) => row.original.virtualServers.length > 0}`. `renderSubComponent={(row) => <VirtualServerSubTable servers={row.original.virtualServers} />}`.
- **Rationale**: 020 PhysicalAssetTable에서 실동작 검증된 방식. row ref 저장 방식(020 research 초안)은 렌더마다 row 객체가 재생성되어 stale — 020 코드 주석으로 기각 근거 확정.
- **Alternatives**: `initialState.expanded`(uncontrolled, 단일 펼침 불가), 커스텀 chevron 버튼(008 방식 — ExpandCellButton이 정확한 시각·가드 제공하므로 기각).
- 페이지 이동 시 펼침 닫기: `pageResetKey` 변경으로 expandedId를 null로 되돌리는 020 패턴에 더해, **페이지 변경(setPagination) 시에도 expandedId를 null**로 만든다(spec US3-7 "페이지 변경 시 닫힘"). 구현: `setPagination`을 래핑해 pageIndex가 바뀌면 `setExpandedId(null)`.

### R-3b. 필터·검색 순수 함수 (`model/virtualAssetFilters.ts`)

- **Decision**: `SearchField = 'hostName' | 'alias' | 'serialNumber'`, `SEARCH_FIELD_OPTIONS`(기본 hostName). `CategoryFilter = 'all' | VirtualizationAssetCategory`. `categoryOptions(assets)`: `[{ value: 'all', label: '전체' }, ...fixture에 존재하는 category 고유값(정의 순서 유지)]`. `filterVirtualAssets(assets, category, field, keyword): VirtualizationAsset[]` — trim 후 빈 검색어면 분류만 적용, 매칭은 `toLowerCase().includes`. 상위 필드만 대상(Clarifications), AND 결합(FR-011).
- **Rationale**: React 밖 순수 함수 = 사용자 지시 + 020 `filterAssetTree` 선례. 하위 매칭이 없어 `visibleChildrenById` 구조는 불필요 — 반환은 평탄 배열.
- **Alternatives**: Table `globalFilter`(전 컬럼 대상이라 검색 대상 Select 의미 상실 — 기각).

### R-3c. 시스템 상태 → Badge

- **Decision**: `VirtualServerSystemStatus = 'active' | 'inactive' | 'error'`. 라벨/색: active → 'Active'/`important`(Figma 녹색 일치), inactive → 'Inactive'/`neutral`, error → 'Error'/`error`. `VirtualServerStatusBadge` 컴포넌트 없이 `virtualServerColumns`의 cell에서 `Badge` 직접 렌더(단일 사용처, 컴포넌트 분리 불필요). 매핑 상수는 columns 파일에 둔다.
- **Rationale**: Figma에는 Active만 존재. spec FR-021 "서로 다른 시스템 상태" 요구를 충족하는 최소 집합 3종. 색 매핑은 NodeStatusBadge(008)·IpStatusBadge(007)와 동일 의미 체계(BDG-LAYOUT-COLOR 동일 의미 동일 색).
- **Alternatives**: 텍스트 표시(Figma 칩과 불일치 — 기각), 상태 4종 이상(근거 없음 — 기각).

### R-3d. 중첩 표 (`VirtualServerSubTable`)

- **Decision**: `renderSubComponent`가 `<div className="bg-gray-10 px-4 py-4"><Table columns={VIRTUAL_SERVER_COLUMNS} data={servers} totalCount={servers.length} getRowId sorting setSorting usePagination={false} /></div>` 반환. 6컬럼 중 IP 주소·데이터스토어는 `size: 360`. 정렬은 자체 `useTableSort`(Figma 헤더 정렬 아이콘 존재, 020 하위 표 동일). 가상서버명 셀은 `<span className="text-status-positive">`.
- **Rationale**: Figma 13:165849 패널 배경 gray-10 + 16 padding, 내부 카드 테두리는 Table 자체 border. 중첩 Table은 nested host 속성으로 부모 행 클릭 버블을 차단(020 R-2 확인).
- **Alternatives**: HTML table 직접 작성(Constitution I 위반 — 기각).
- **Spec 정정 권고**: Out of Scope "중첩 Table의 정렬·페이지네이션·확장" → "중첩 Table의 페이지네이션·확장"(정렬은 Figma에 존재). tasks 단계에서 spec 한 줄 수정 태스크 포함.

### R-3e. 새로고침·상태 초기화

- **Decision**: 020 패턴 — 페이지가 `refreshKey`를 올려 툴바·표를 `key`로 재마운트(검색 입력·정렬·페이지·펼침 초기화) + 분류·검색 대상·검색어 state를 기본값으로 되돌림. "repository 데이터 다시 읽기"는 `useSyncExternalStore(repository.subscribe, repository.list)` 구독 구조로 충족 — 재마운트 시 `list()` 재호출.
- `pageResetKey`: 분류·검색 대상·검색어 변경 시 증가 → 표가 pageIndex 0 + expandedId null.
- **Alternatives**: `initializeSort/initializePagination` 개별 호출(툴바 내부 keyword까지 초기화 못 함 — 재마운트가 단순).

### R-3f. Repository 경계

- **Decision**: `VirtualAssetRepository { list(): VirtualizationAsset[]; subscribe(listener): () => void }` — 목록 조회만(spec Assumptions). fixture 구현은 모듈 상수 배열을 반환하고 `subscribe`는 no-op unsubscribe를 반환(변경 이벤트 없음). 페이지에서 `const virtualAssetRepository: VirtualAssetRepository = fixtureVirtualAssetRepository` 단일 주입 지점(020 C-3). 향후 API 구현은 동일 인터페이스를 구현하고 이 한 줄만 교체.
- **Rationale**: `subscribe`를 포함해야 `useSyncExternalStore`로 020과 동일 소비 패턴이 되고, API 전환 시 폴링/캐시 갱신 알림 지점이 된다(사용자 지시 "list()/subscribe() 경계").
- **Alternatives**: TanStack Query useQuery(서버 없음 — 도입 시점은 API 연동 단계로 이연).

### R-3g. Fixture 규칙

- 상위 12건(페이지 크기 10 초과 → 2페이지 검증), 분류 2종(`server` "서버 가상화", `desktop` "데스크톱 가상화" — 라벨은 옵션 표시용, fixture 내부 값은 category 코드), 배포영역 vCenter/OpenStack 혼합, 자식 0건 행 3개 이상, 자식 1~5건 행 포함, 상태 3종 모두 1회 이상, IP 2개·데이터스토어 2개 이상인 가상서버 포함. id는 `vasset-01`… / `vs-01-01`… 형식 고정. `virtualServerCount === virtualServers.length`는 fixture 작성 시 리터럴로 맞추고, 타입/테스트 대신 **fixture 모듈에서 `virtualServers.length`로 필드를 파생**해 불일치 가능성을 제거(FR-022).
- Math.random·Date 미사용.

### R-3h. 컬럼 정의 (`model/virtualAssetColumns.tsx`)

- 상위 8컬럼: `accessorKey`로 정의, header 문자열, 숫자 컬럼은 accessor가 number라 tanstack 기본 정렬이 수치 비교. 문자 컬럼은 기본 `alphanumeric`(로케일 비교 요구는 spec Assumptions — tanstack 기본 정렬로 충족, 필요시 `sortingFn: 'text'`).
- 확장 컬럼은 columns 파일이 아니라 `VirtualAssetTable` 내부에서 상태 의존(onClick) 때문에 조합(020 동일).
- 하위 6컬럼: `VIRTUAL_SERVER_COLUMNS` — name(cell 색상), alias, systemStatus(Badge cell, `meta.enableTooltip: false`), ipAddresses(accessorFn join, size 360), cluster, datastores(accessorFn join, size 360).

## R-4. 결정 요약

| ID | 결정 |
|----|------|
| D-1 | 단일 펼침 = `customState.expanded` 제어 + `ExpandCellButton.onClick`(020 코드 승계) |
| D-2 | 확장 컬럼 size 44, header 빈칸, ExpandHeaderButton 미사용 |
| D-3 | 필터·검색은 `filterVirtualAssets` 순수 함수, 상위 필드만, AND |
| D-4 | 분류 옵션은 fixture 도출 + '전체', Select `label="분류"` |
| D-5 | 시스템 상태 = Badge (active→important 녹색, inactive→neutral, error→error) |
| D-6 | 중첩 표 = innogrid Table, usePagination false, 정렬 허용, IP·데이터스토어 size 360, gray-10 패널 |
| D-7 | 가상서버명 = 정적 텍스트 `text-status-positive`, 클릭 없음 |
| D-8 | Repository = list + subscribe, fixture는 no-op subscribe, 페이지 단일 주입 |
| D-9 | 새로고침 = refreshKey 재마운트 + 조회 조건 초기화; 필터 변경 = pageResetKey |
| D-10 | 페이지 이동 시 expandedId null |
| D-11 | empty 문구 = `emptyMessage` 삼항('검색 결과가 없습니다.' / '등록된 가상화 자산이 없습니다.') |
| D-12 | fixture 12건, 2분류, 상태 3종, `virtualServerCount`는 length에서 파생 |
