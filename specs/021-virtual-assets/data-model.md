# Data Model: 가상화 자산 UI (021-virtual-assets)

파일: `src/features/virtual-assets/types/virtualAsset.ts` (타입만, 런타임 코드 없음)

## 1. 열거형

```ts
/** 분류 — Select 옵션 값. 라벨은 CATEGORY_LABELS에서 조회한다. */
export type VirtualizationAssetCategory = 'server' | 'desktop'

/** 하위 가상서버 시스템 상태 — Badge 매핑 대상(research D-5). */
export type VirtualServerSystemStatus = 'active' | 'inactive' | 'error'
```

라벨 상수(위치: `model/virtualAssetColumns.tsx` 또는 `model/virtualAssetFilters.ts`):

| 값 | 라벨 | Badge color |
|----|------|-------------|
| server | 서버 가상화 | — |
| desktop | 데스크톱 가상화 | — |
| active | Active | important (녹색) |
| inactive | Inactive | neutral |
| error | Error | error |

## 2. VirtualServer (펼침 영역 한 행)

| 필드 | 타입 | 설명 | 표시 |
|------|------|------|------|
| id | string | `vs-<asset>-<nn>` 결정적 | getRowId |
| name | string | 가상서버명 | 컬럼 1, `text-status-positive` 정적 텍스트 |
| alias | string | 별칭 | 컬럼 2 |
| systemStatus | VirtualServerSystemStatus | 시스템 상태 | 컬럼 3, Badge |
| ipAddresses | string[] | IP 주소 목록(IPv4/IPv6 혼합 가능) | 컬럼 4, `join(', ')`, size 360 |
| cluster | string | 클러스터 | 컬럼 5 |
| datastores | string[] | 데이터스토어 목록 | 컬럼 6, `join(', ')`, size 360 |

## 3. VirtualizationAsset (상위 테이블 한 행)

| 필드 | 타입 | 설명 | 표시 |
|------|------|------|------|
| id | string | `vasset-<nn>` 결정적 | getRowId, expandedId 키 |
| category | VirtualizationAssetCategory | 분류 필터 대상 | 표시 안 함 |
| deploymentDomain | string | 배포영역(vCenter, OpenStack 등) | 컬럼 1 |
| hostName | string | 호스트명 — 검색 대상 기본 | 컬럼 2 |
| alias | string | 별칭 — 검색 대상 | 컬럼 3 |
| serialNumber | string | 시리얼 넘버 — 검색 대상 | 컬럼 4 |
| virtualServerCount | number | `virtualServers.length`와 항상 동일(FR-022) | 컬럼 5, 숫자 정렬 |
| datastoreCount | number | 데이터스토어 수 | 컬럼 6, 숫자 정렬 |
| vCore | number | vCore | 컬럼 7, 숫자 정렬 |
| allocatedCore | number | 할당된 코어 | 컬럼 8, 숫자 정렬 |
| virtualServers | VirtualServer[] | 하위 목록. 길이 0이면 확장 버튼 미표시 | 펼침 영역 |

**불변 규칙**
- `virtualServerCount === virtualServers.length` — fixture 모듈에서 `virtualServers.length`로 파생해 생성(literal 중복 금지).
- `datastoreCount`는 호스트 단위 값이며 하위 datastores 합집합과 일치시킬 의무 없음(spec에 규칙 없음 — 추측 금지).
- id는 파일 내 고유. 상위/하위 id 접두어를 구분(`vasset-`, `vs-`)해 Table getRowId 충돌 방지.

## 4. 조회 조건 (페이지 지역 상태, 저장 안 함)

| 상태 | 타입 | 기본값 | 위치 | 변경 시 효과 |
|------|------|--------|------|-------------|
| category | `'all' \| VirtualizationAssetCategory` | 'all' | VirtualAssetPage | pageResetKey +1 |
| searchField | `SearchField = 'hostName' \| 'alias' \| 'serialNumber'` | 'hostName' | VirtualAssetPage | pageResetKey +1, 현재 keyword로 즉시 재필터 |
| keyword(확정) | string | '' | VirtualAssetPage | pageResetKey +1 |
| keyword(입력 중) | string | '' | VirtualAssetToolbar 내부 | 없음(Enter 시 onSearch로 확정) |
| sorting | SortValue[] | [] | VirtualAssetTable(useTableSort) | 없음 |
| pagination | { pageIndex, pageSize } | { 0, 10 } | VirtualAssetTable(useTablePagination) | pageIndex 변경 시 expandedId null |
| expandedId | string \| null | null | VirtualAssetTable | 단일 펼침 |
| pageResetKey | number | 0 | VirtualAssetPage → Table prop | pageIndex 0 + expandedId null |
| refreshKey | number | 0 | VirtualAssetPage | 툴바·표 재마운트(모든 상태 초기화) |

파생값:
- `filteredAssets = useMemo(filterVirtualAssets(assets, category, searchField, keyword))` — 참조 고정 필수(매 렌더 새 배열이면 tanstack이 pageIndex 리셋, 013 교훈).
- `filterApplied = category !== 'all' || keyword.trim() !== ''` → emptyMessage 문구 분기(D-11).
- `categoryOptions = useMemo(categoryOptions(assets))`.

## 5. Repository

```ts
export interface VirtualAssetRepository {
  /** 현재 목록. 동일 데이터면 동일 참조를 반환해야 한다(useSyncExternalStore 요구). */
  list(): VirtualizationAsset[]
  /** 변경 구독. fixture는 변경이 없으므로 no-op unsubscribe를 반환한다. */
  subscribe(listener: () => void): () => void
}
```

상세 계약: [contracts/virtual-asset-repository.md](./contracts/virtual-asset-repository.md)

## 6. Fixture 데이터 규칙 (`repository/fixtureVirtualAssetRepository.ts`)

| 규칙 | 값 |
|------|----|
| 상위 건수 | 12 (10건 페이지 2장) |
| 분류 분포 | server 8 · desktop 4 |
| 배포영역 | vCenter · OpenStack 혼합 |
| 자식 0건 행 | 최소 3 |
| 자식 있는 행 | 최소 6, 자식 수 1~5 다양 |
| 시스템 상태 | active 다수, inactive·error 각 1건 이상 |
| 다중 IP / 다중 데이터스토어 | IPv4+IPv6 2개 IP 행, 데이터스토어 2개 이상 행 각 1건 이상 |
| 검색 검증용 | 호스트명·별칭·시리얼에 서로 겹치지 않는 고유 토큰 포함(예: 별칭에만 있는 단어) |
| 결정성 | Math.random·Date 금지, 모듈 상수 리터럴 |
| 파생 | `virtualServerCount: servers.length` 헬퍼로 생성 |
