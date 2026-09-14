# UI Contract: 가상화 자산 (Figma 13:165788)

## 1. 라우트 계약

| 항목 | 값 |
|------|----|
| path | `/asset/virtual` (menuTree 기존 리프, 수정 없음) |
| router.tsx | `pageElements['/asset/virtual'] = <VirtualAssetPage />`, `pageHandles['/asset/virtual'] = { breadcrumb: ['CMP', '자산 관리', '가상화 자산'], title: '가상화 자산' }` — PlaceholderPage 매핑만 교체 |
| 페이지 루트 | `<div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">` (020 동일) |
| 표 래퍼 | `<div className="grid h-[746px] shrink-0">` (가상 스크롤 Table 고정 높이 — Figma 13:165806 표 프레임 746 = 본문 704 + gap 10 + 페이저 32; 020의 560과 다름) |

## 2. 툴바 (`VirtualAssetToolbar`)

Props: `category`, `categoryOptions`, `searchField`, `onChangeCategory`, `onChangeSearchField`, `onSearch(keyword)`, `onClickRefresh`. 내부 상태: 입력 중 keyword.

| 순서 | 요소 | innogrid | 크기/속성 |
|------|------|----------|-----------|
| 1 | 분류 Select | `Select` | `label="분류"`, `customSize={{ width: 160 }}`, options = `[전체, ...fixture 분류]`, value = 현재 옵션 객체 |
| 2 | 구분선 | div | `h-7 w-px bg-gray-75`, 좌우 gap 12 (`gap-3`) |
| 3 | 검색 대상 Select | `Select` | `customSize={{ width: 140 }}`, options 호스트명·별칭·시리얼 넘버, 기본 호스트명 |
| 4 | 검색창 | `SearchInput` | `customSize={{ width: 280 }}`, `placeholder="검색어를 입력해주세요."`, `onSearch` → 부모 `onSearch`, 3과 gap 6 (`gap-1.5`) |
| 5 | 새로고침 | `IconButton` | `icon="refresh" tooltip="새로고침"`, 우측 끝(`justify-between`) |

동작:
- 분류·검색 대상 변경 → 즉시 부모 콜백(재필터 + 페이지 1 + 펼침 닫힘).
- 검색어는 Enter(onSearch)로만 확정. 입력만으로 필터되지 않는다.
- 새로고침 → 부모가 refreshKey를 올려 툴바 재마운트(입력 중 keyword도 초기화).

## 3. 상위 테이블 (`VirtualAssetTable`)

Props: `assets: VirtualizationAsset[]`(필터 결과), `filterApplied: boolean`, `pageResetKey: number`.

| 컬럼 | id/accessor | header | size | 정렬 | 비고 |
|------|-------------|--------|------|------|------|
| 0 | expand | '' | 44 | 불가 | `ExpandCellButton row onClick`, `meta.enableTooltip false` |
| 1 | deploymentDomain | 배포영역 | flex | 가능 | |
| 2 | hostName | 호스트명 | flex | 가능 | |
| 3 | alias | 별칭 | flex | 가능 | |
| 4 | serialNumber | 시리얼 넘버 | flex | 가능 | |
| 5 | virtualServerCount | 가상서버 수 | flex | 가능(숫자) | |
| 6 | datastoreCount | 데이터스토어 수 | flex | 가능(숫자) | |
| 7 | vCore | vCore | flex | 가능(숫자) | |
| 8 | allocatedCore | 할당된 코어 | flex | 가능(숫자) | |

Table props:
```
columns data totalCount={assets.length} getRowId={(r) => r.id}
sorting setSorting                      // useTableSort
useClientPagination pagination setPagination   // useTablePagination { pageIndex 0, pageSize 10 }
useExpand
customState={{ expanded: expandedId === null ? {} : { [expandedId]: true } }}
getRowCanExpand={(row) => row.original.virtualServers.length > 0}
renderSubComponent={(row) => <VirtualServerSubTable servers={row.original.virtualServers} />}
emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '등록된 가상화 자산이 없습니다.'}
```
- `onClickRow`·`rowSelection` 사용 안 함(선택 기능 없음). ExpandCellButton은 내장 stopPropagation.
- `pageResetKey` 변경 → `pageIndex 0` + `expandedId null`(020 패턴: render-phase prev key 비교 + useEffect).
- 페이지 변경(setPagination 래퍼에서 pageIndex 변화 감지) → `expandedId null`.
- 헤더 42px / 행 42px는 Table 기본값. 페이저는 Table 내장(페이지 크기 Select + 전체 N + 페이지 입력 + 이전/다음).

## 4. 중첩 테이블 (`VirtualServerSubTable`)

Props: `servers: VirtualServer[]`.

래퍼: `<div className="bg-gray-10 p-4">` (Figma 패널 #f9f9f9, padding 16). 내부 `Table`:

| 컬럼 | accessor | header | size | cell |
|------|----------|--------|------|------|
| 1 | name | 가상서버명 | flex | `<span className="text-status-positive">{name}</span>`, 클릭 없음 |
| 2 | alias | 별칭 | flex | |
| 3 | systemStatus | 시스템 상태 | flex | `<Badge color={STATUS_COLOR[s]}>{STATUS_LABEL[s]}</Badge>`, `meta.enableTooltip false` |
| 4 | ipAddresses | IP 주소 | 360 | accessorFn `join(', ')` — Table 기본 ellipsis/tooltip |
| 5 | cluster | 클러스터 | flex | |
| 6 | datastores | 데이터스토어 | 360 | accessorFn `join(', ')` |

Table props: `columns data totalCount={servers.length} getRowId sorting setSorting usePagination={false}`. 확장·선택·페이지네이션 없음. 정렬 허용(Figma 헤더 아이콘).

## 5. 검색·필터 규칙 (`model/virtualAssetFilters.ts`)

- `filterVirtualAssets(assets, category, field, keyword)`:
  1. `category !== 'all'`이면 `asset.category === category`
  2. `q = keyword.trim().toLowerCase()`; q가 비어 있지 않으면 `asset[field].toLowerCase().includes(q)`
  3. 두 조건 AND. 하위 가상서버 필드는 보지 않는다.
- `categoryOptions(assets)`: `[{ value: 'all', label: '전체' }]` + 등장 순서 고유 category → `{ value, label: CATEGORY_LABELS[value] }`.
- `SEARCH_FIELD_OPTIONS`: `[{ value: 'hostName', label: '호스트명' }, { value: 'alias', label: '별칭' }, { value: 'serialNumber', label: '시리얼 넘버' }]`.

## 6. Figma 시각 검증 체크리스트 (1920x1080)

- [x] 툴바 요소 너비 160 / 140 / 280, 높이 32, 구분선 28px, 우측 새로고침 32px
- [x] 상위 표 첫 컬럼 44px, 나머지 8컬럼 균등, 헤더·행 42px
- [x] 자식 없는 행 chevron 없음, 자식 있는 행 chevron 표시, 열림 시 방향 전환
- [x] 펼침 패널 회색 배경(#f9f9f9) + 16px 패딩 + 테두리 있는 중첩 표
- [x] 중첩 표 IP·데이터스토어 컬럼이 넓고(360) 나머지 4컬럼 균등
- [x] 가상서버명 파란색(#0066ff), 시스템 상태 녹색 Badge "Active"
- [x] 표 하단 페이저: 페이지 크기 10, 전체 건수 = 필터 결과 수

---

## [Phase 2 갱신 안내] 2026-09-14

시각 계약(§1 라우트·레이아웃, §2 툴바 크기, §3·§4 컬럼 구성·크기, §6 시각 체크리스트)은 **그대로 유효하다** — Figma 13:165788은 Phase 1 이후 변경되지 않았다(research R-5a).

데이터·동작 규칙은 아래 항목이 [api-contract.md](./api-contract.md) · [api-query-contract.md](./api-query-contract.md) · [../api-ui-differences.md](../api-ui-differences.md)로 **대체**된다. 충돌 시 Phase 2 문서가 우선한다. 조회 계층(query key·훅·캐시·새로고침·오류 표시) 계약은 api-query-contract.md에 있다.

| 이 문서의 서술 | Phase 2 대체 |
|---|---|
| §2 분류 Select options = `[전체, ...fixture 분류]` | 분류 = `provider` 필터, 옵션은 응답 provider 고유값 + 전체 (DIFF-003) |
| §3 Props `assets` | `hosts` + `isLoading`·`isError`·`errorMessage` (DIFF-015) |
| §3 `getRowId={(r) => r.id}` | `hostId` (DIFF-002) |
| §4 Props `servers: VirtualServer[]` | `hostId: string` — 내부에서 `useHostVmsQuery` 호출, 로딩·0건은 문구, 오류는 문구 + 다시 시도 Button (DIFF-008·015) |
| §3 `getRowCanExpand={(row) => row.original.virtualServers.length > 0}` | 항상 `true` — 모든 호스트 확장 가능 (DIFF-010) |
| §3 `renderSubComponent={... servers={row.original.virtualServers}}` | 펼침 시 `useHostVmsQuery(hostId)` 조회 결과 주입 (DIFF-008) |
| §3 `virtualServerCount` 컬럼 | 서버 `vmCount` 그대로 표시 (DIFF-009) |
| §3 상위 컬럼 accessor `deploymentDomain`·`vCore` | `deployZone`·`vcore` 매핑 (DIFF-004·006) |
| §4 `systemStatus` Badge 3종 | `status` 원값 보존 + 색 매핑, 미지 값은 원값 + 중립색 (DIFF-011) |
| §4 `alias`·`cluster`·`datastores` 셀 | null이면 `-` (DIFF-005) |
| §5 `filterVirtualAssets(assets, category, field, keyword)` | `category` → `provider`, null 필드는 미매칭 (DIFF-003·013) |
| — | 로딩·오류 상태 추가(상위 Table, 하위 패널) (DIFF-015) |
