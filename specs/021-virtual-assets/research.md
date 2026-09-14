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

---

# Phase 2 Research: API 연동 (2026-09-14)

## R-5. 조사 실행 기록

### R-5a. Figma 재확인 (13:165788)

`get_metadata` 결과가 Phase 1 R-1 판독과 **전수 일치**한다 — 툴바 13:165798(분류 160 · 구분선 · 검색 대상 140 · 검색창 280 · 새로고침 32), 상위 표 13:165806(첫 컬럼 44 + 8컬럼 균등 197.5, 행 42), 펼침 패널 13:165849(16 padding, 중첩 6컬럼 218/218/218/**360**/218/**360**), 페이저 13:165955. 스크린샷 재확인: 분류·검색 대상 Select placeholder "선택해주세요.", 상위 컬럼명·하위 컬럼명·Active 칩·파란 가상서버명·"전체 326 / 58페이지" 더미 모두 Phase 1 기록과 동일.

→ **디자인 변경 없음**. Phase 1의 시각 결정(D-1~D-12)은 그대로 유지하고, 이번 단계 변경은 전부 데이터·동작 계층에 한정한다.

### R-5b. Swagger 재조회 (`/v3/api-docs` 직접 조회)

- `listVirtualHosts` `GET /api/v1/assets/virtual/hosts` — **parameters 없음**, 응답 `ApiResponseListHostSummary`.
- `listVirtualHostVms` `GET /api/v1/assets/virtual/hosts/{hostId}/vms` — path `hostId: string`(description "hostId(하이퍼바이저 hostname)"), 응답 `ApiResponseListHostVm`.
- 두 스키마 모두 `required`·`nullable`·`enum` 표기 **없음** → 전 필드 optional/nullable로 간주.
- 선언된 응답은 **200뿐** → 오류 스키마는 추측하지 않고 실측(R-5c)과 공통 client 규칙으로 대응.
- 같은 태그의 `GET /api/v1/assets`에는 `keyword`·`type`·`status` 등이 있으나 **다른 자원**이다 — 가상화 자산 화면에서 사용하지 않는다.

### R-5c. 실측 (로그인 세션, 조사 목적 GET만)

| 확인 | 결과 |
|------|------|
| 호스트 | 7건. provider 전건 `openstack`, deployZone 전건 `rnd openstack` |
| 호스트 null 필드 | `alias` 7/7 · `serialNumber` 7/7 · `datastoreCount` 7/7 null |
| hostId ↔ hostName | OpenStack에서 **동일 문자열**(`rnd-com01` 등), hostId 7/7 유일 |
| VM | 합계 71건, `vmId` 71/71 유일(UUID) |
| VM null 필드 | `alias` · `cluster` · `datastores` 전건 null. `ipAddresses`는 전건 배열(1~2개) |
| status | `ACTIVE` · `PAUSED` · `SHUTOFF` 관측 (Nova 원값) |
| vmCount ↔ 목록 길이 | 7호스트 전부 일치(9/2/28/0/6/1/25) |
| vmCount 0 호스트 | 하위 조회 **200 + 빈 배열** (오류 아님) |
| 없는 hostId | **200 + 빈 배열** (404 아님) |
| hostId에 `/` | **400 Tomcat HTML** (envelope 아님) |
| 미인증·무효 토큰 | **403 빈 body** (기존 인증 계약 실측과 동일) |

### R-5d. 공통 기반 확인 (재사용 대상)

- `src/shared/api/index.ts` — `apiClient.get<T>`가 envelope의 `data`만 반환하고 `success === false`는 `ApiError`로 throw. `getRaw`는 envelope 전체. 호출 규칙: `features/<domain>/api/*.ts`에서만 호출.
- `src/shared/api/types.ts` — `RequestOptions{ params, signal, auth, responseType, retryOnAuthFailure }`. 기본 `auth: 'bearer'`, GET만 인증 실패 시 1회 재시도. `ApiClientDeps`가 토큰·세션·갱신·실패 처리를 담당하므로 **feature는 토큰을 다루지 않는다**.
- 오류 분류·조회 훅 구조는 007·017 선례(`api/<x>Queries.ts`의 key factory·`shouldRetry`·`classify*Error`, `hooks/use<X>Queries.ts`)를 따른다.
- 조회 전용이라 025 공통 Mutation 토스트는 **대상 없음**(선언하지 않는다).
- 상태 관리 규칙: 서버 데이터는 TanStack Query만 보유하고 `useSyncExternalStore`·Zustand로 중복 저장하지 않는다 → 현재 `useSyncExternalStore` 소비는 제거 대상.

## R-6. Phase 2 결정 (Decision / Rationale / Alternatives)

### R-6a. 데이터 계층 (D-13)

- **Decision**: `repository/virtualAssetRepository.ts`·`fixtureVirtualAssetRepository.ts` 삭제. 신규 `api/virtualAssetApi.ts`(DTO + 2개 GET), `api/virtualAssetMapper.ts`(DTO→도메인), `api/virtualAssetQueries.ts`(query key factory·retry·오류 분류), `hooks/useVirtualAssetQueries.ts`(`useVirtualHostsQuery()`, `useHostVmsQuery(hostId, enabled)`).
- **Rationale**: 비동기·오류·캐시가 필요한 순간 동기 `list()/subscribe()` 경계는 그대로 쓸 수 없다. 프로젝트 규칙상 서버 상태는 TanStack Query 단일 출처(DIFF-001·019).
- **Alternatives**: repository를 async로 유지하고 내부에서 Query 사용 — 캐시가 이중화되고 Query 상태(로딩·오류)를 컴포넌트로 전달할 수단이 없어 기각(017 동일 판정).

### R-6b. 분류 = provider (D-14)

- **Decision**: 분류 Select는 `provider` 필터. 옵션 = `전체` + 응답 등장 순서 provider 고유값, 라벨은 `PROVIDER_LABELS`(`openstack` → `OpenStack`), 미지 코드는 원값 표시.
- **Rationale**: 계약에 분류로 쓸 수 있는 필드가 `provider`뿐이고, 백엔드 안내가 확장 축으로 provider를 지목했다. `deployZone`은 이미 배포영역 컬럼이라 Select 중복이 된다.
- **Alternatives**: ① 분류 = `deployZone` — 컬럼과 중복, 확장 축 설명과 불일치로 기각. ② 분류 Select 제거 — Figma에 존재하므로 기각. ③ 서버·데스크톱 가상화 유지 — API 근거 없는 창작값이라 기각.
- **잔여 확인**: 디자인 의도 확인(Q-1). 확정 시 라벨·옵션만 조정하면 되는 범위라 구현을 막지 않는다.

### R-6c. 하위 VM 지연 조회 (D-15)

- **Decision**: 상위 모델에서 `virtualServers` 제거. 펼침 시 `useHostVmsQuery(hostId, expanded)`로 조회하고 결과는 Query 캐시에 보관. 단일 펼침·펼침 닫힘 규칙(D-1·D-10)은 유지하되 **캐시는 남긴다**(재펼침 시 재요청 없음). 새로고침 시 무효화.
- **Rationale**: 계약이 2단 조회다. 캐시 유지가 사용자 지시("자동 polling 없음")와 충돌하지 않으면서 요청 수를 최소화한다.
- **Alternatives**: 펼침마다 무조건 재요청 — 동일 데이터 재조회로 요청만 증가, 기각. 전 호스트 VM 선조회(N+1) — 7호스트만 해도 8요청, 기각.

### R-6d. 상태 표시 (D-16)

- **Decision**: `status` 원값 보존 + 표시 색 매핑(ACTIVE=녹색, SHUTOFF·PAUSED·SUSPENDED·SHELVED\*=회색, ERROR=빨강, BUILD·REBOOT·MIGRATING·RESIZE\*=파랑, 그 외=회색 + 원값 라벨). 라벨은 서버 원값.
- **Rationale**: Swagger에 enum이 없고 Nova 상태군은 더 넓다. 미지 값을 Active로 치환하면 **잘못된 정상 표시**가 된다.
- **Alternatives**: 3종 소문자 열거 유지 — 서버 값과 불일치, 기각. 상태별 한국어 라벨 — 매핑 근거가 없어 기각(Figma도 영문 칩).

### R-6e. vmCount·확장 가능 조건 (D-17)

- **Decision**: 가상서버 수 = `vmCount` 그대로. 모든 행 확장 가능(`getRowCanExpand` 항상 true). 하위 0건이면 "가상서버가 없습니다.".
- **Rationale**: 사용자 지시 + 실측(0건 호스트도 정상 200). 두 값은 서로 다른 시점의 서버 상태일 수 있으므로 클라이언트가 보정하면 오히려 왜곡이다.
- **Alternatives**: `vmCount > 0`일 때만 확장 — 0이 최신이 아닐 때 사용자가 확인할 방법이 사라져 기각.

### R-6f. 조회 조건 (D-18)

- **Decision**: 검색·분류·정렬·페이지네이션 전부 클라이언트 유지. 전체 건수 = 필터 결과 길이. 검색 대상 옵션 3종 유지하되 `null` 필드는 미매칭.
- **Rationale**: 계약에 파라미터가 없다(DIFF-012). 현재 데이터 규모(7호스트)에서 클라이언트 처리가 충분하다.
- **Alternatives**: 서버 페이지네이션 선반영 — 계약에 없는 파라미터 추측이라 금지.

### R-6g. 새로고침·오류 (D-19)

- **Decision**: 새로고침 = 조건 초기화 + 호스트 목록 `refetch()` + 열려 있던 호스트 VM 캐시 무효화. `refetchOnWindowFocus`·`refetchOnReconnect`·`refetchInterval` 미사용. 목록 오류는 Table `isError`+문구, 하위 오류는 패널 내 문구 + 재시도.
- **Rationale**: 사용자 지시(자동 polling 금지) + 007·017 선례.
- **Alternatives**: 컴포넌트 `key` 재마운트만으로 재조회 — Query 캐시가 남아 실제 재요청이 보장되지 않아 기각(007 교훈: `removeQueries`/`refetch` 필요).

## R-7. Phase 1 결정 중 유지 항목

D-1(단일 펼침 `customState.expanded`), D-2(확장 컬럼 44·헤더 빈칸), D-4(분류 Select `label="분류"`·옵션 도출 방식), D-6(중첩 표 `usePagination={false}`·IP/데이터스토어 360·gray-10 패널), D-7(가상서버명 `text-status-positive` 정적 텍스트), D-9(새로고침 시 조건 초기화), D-10(페이지 이동 시 펼침 닫힘), D-11(빈 문구 2종)은 **그대로 유지**한다. D-3(필터 순수 함수)은 필드명만 provider 기준으로 바뀐다. D-5(상태 Badge 3종)·D-8(repository)·D-12(fixture)는 Phase 2에서 대체·소멸한다.

## R-8. Phase 2 이월 확인 항목 (구현 단계)

| ID | 항목 |
|----|------|
| R-8a | 분류 Select 의미(provider) 디자인 확인 — 확정 시 라벨·옵션만 조정. **구현 시점 판정: 미해소(디자인 확인 대기)** — provider로 구현, 옵션 `전체`·`OpenStack` 표시 확인 |
| R-8b | `status` 실제 가능값 확대 관측. **구현 시점 판정: 실서버는 ACTIVE·PAUSED·SHUTOFF만 관측**. ERROR·미지값은 fetch 대체로 색 매핑(빨강·중립+원값)만 검증 |
| R-8c | 호스트 수 증가 시 클라이언트 페이지네이션 체감 성능. **구현 시점 판정: 7호스트·최대 28 VM에서 문제 없음**, 서버 페이지 도입 필요성은 계약 변경 시 재검토 |
| R-8d | provider 추가 시 null 필드 채움 여부와 `hostId` 형태 변화. **구현 시점 판정: 미관측(openstack 1종)** — 표시 규칙은 값 기반이라 대응 준비됨 |
| R-8e | ~~펼침 캐시 staleTime 값 확인~~ **해소(Clarify 2026-09-14)** — 캐시는 시간 기반 만료 없이 재사용하고 새로고침에서만 전체 폐기한다(DIFF-008·014). 장시간 열어둔 화면의 데이터 신선도는 사용자 새로고침에 의존한다 |

## R-9. Phase 2 계획 단계 결정 (2026-09-14, /speckit-plan)

### R-9a. VM 조회 훅의 호출 위치

- **Decision**: `useHostVmsQuery(hostId)`를 **`VirtualServerSubTable` 내부**에서 호출한다. 이 컴포넌트는 `renderSubComponent`로 **확장된 행에서만** 마운트되며 부모는 `key={hostId}`를 준다.
- **Rationale**: "펼친 호스트만 활성화 / 전 호스트 일괄 조회 금지"가 구조적으로 보장된다. 호스트 전환 시 재마운트라 **이전 호스트 VM이 잠시도 보이지 않는다**. 부모가 VM 상태를 들지 않아 상위 표의 오류·로딩과 섞이지 않는다(오류 격리).
- **Alternatives**: ① 부모(Table/Page)가 `expandedId`로 훅 호출 후 props 전달 — 전환 순간 이전 데이터가 남고 부모 상태가 비대해져 기각. ② 모든 행에서 훅 호출 + `enabled` 분기 — 훅 수가 행 수만큼 늘고 캐시 관찰자가 불필요하게 생겨 기각.

### R-9b. VM 캐시 staleTime

- **Decision**: VM 쿼리 `staleTime: Infinity`, 호스트 목록 `staleTime: 0`.
- **Rationale**: Clarify 확정(재펼침 시 요청 0건, 시간 만료 없음)을 정확히 표현한다. 호스트 목록은 새로고침 `refetch()`가 즉시 최신을 받아야 한다.
- **Alternatives**: 분 단위 staleTime — 기준값 근거가 없고 "자동 재조회 없음" 원칙과 어긋나 기각.

### R-9c. 새로고침 구현 순서

- **Decision**: ① 조건·펼침 초기화(재마운트 포함) → ② `removeQueries({ queryKey: vmsAll() })` → ③ `hostsQuery.refetch()`.
- **Rationale**: 펼침이 먼저 닫히면 VM 쿼리에 활성 관찰자가 없어 **즉시 재조회가 발생하지 않는다**(사용자 지시). `removeQueries`라 오래된 결과가 화면에 남지 않는다. 007 교훈대로 재마운트만으로는 재요청이 보장되지 않아 `refetch`를 명시한다.
- **Alternatives**: `invalidateQueries` — 활성 쿼리를 즉시 재조회하고 비활성은 stale 표시만 하므로 순서 실수 시 불필요한 요청이 생겨 기각. `resetQueries` — 동작은 유사하나 로딩 상태 초기화까지 필요 없어 `removeQueries` 채택.

### R-9d. VM 행 키 전략

- **Decision**: `rowKey = vmId ?? '${hostId}#${index}'`. `vmId`가 있으면 그대로 사용.
- **Rationale**: 실측상 `vmId`는 전건 존재·전역 유일하지만 Swagger가 required를 선언하지 않는다. 누락 시에도 렌더가 깨지지 않게 **호스트 범위 + 응답 순서**로만 합성하고, 이름 기반 병합은 하지 않는다(동명 VM이 서로 다른 자원일 수 있음).
- **Alternatives**: `vmName`을 키로 사용 — 자원 오인 위험으로 금지. 누락 시 행 제외 — 데이터 은폐라 기각.

### R-9e. 상위 표 오류 시 데이터 처리

- **Decision**: `hostsQuery.isError`이면 Table `data`를 빈 배열로 넘기고 `isError`+`errorMessage`를 표시한다(이전 행 유지 금지).
- **Rationale**: 오래된 목록을 정상처럼 보여주면 사용자가 실패를 인지하지 못한다(007·017 동일 판정).
- **Alternatives**: 이전 데이터 유지 + 배너 — Figma에 배너 영역이 없고 오해 소지가 커 기각.

### R-9f. 펼침 영역 오류 UI

- **Decision**: 패널 안에 오류 문구 + innogrid `Button`("다시 시도") → 해당 호스트 VM 쿼리만 `refetch()`.
- **Rationale**: 하위 실패를 토스트로 알리면 공통 오류 처리와 중복되고 어느 호스트의 실패인지 알 수 없다. Figma에 없는 요소지만 **오류 상태 표현은 디자인 누락 영역**이라 최소 구성(문구 + 버튼)으로 추가한다(Constitution I — 대응 컴포넌트 사용).
- **Alternatives**: 자동 재시도 — 무한 재시도 위험. 빈 목록으로 표시 — 실패 은폐라 금지.

### R-9g. 타입·컴포넌트 이름 유지

- **Decision**: `VirtualizationAsset`·`VirtualServer`·`VirtualAssetTable`·`VirtualServerSubTable` 등 기존 이름을 유지하고 필드·내부 구현만 교체한다.
- **Rationale**: Minimal Change Scope. 라우트·문서·UI 계약의 참조가 그대로 유효하다.
- **Alternatives**: `VirtualHost`/`VirtualMachine`으로 전면 개명 — 차이 대응표·ui-contract·quickstart를 모두 고쳐야 해 변경 폭만 커진다(기각).
