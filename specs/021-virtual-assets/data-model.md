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

---

# Phase 2 데이터 모델 (2026-09-14, API 연동)

계약: [contracts/api-contract.md](./contracts/api-contract.md) §2·§3 · 조회 계층: [contracts/api-query-contract.md](./contracts/api-query-contract.md)

Phase 1의 §1~§6은 fixture 기준 기록으로 보존한다. **구현 기준은 아래 정의가 우선**한다.

## P2-1. DTO (`api/virtualAssetApi.ts` — 서버 키 그대로)

```ts
interface HostSummaryDto {
  deployZone?: string | null
  provider?: string | null
  hostId?: string | null
  hostName?: string | null
  alias?: string | null
  serialNumber?: string | null
  vmCount?: number | null
  datastoreCount?: number | null
  vcore?: number | null              // 소문자 c (DIFF-006)
  allocatedCore?: number | null
  memoryTotalMb?: number | null      // 미사용 (DIFF-007)
  memoryUsedMb?: number | null       // 미사용
  memoryFreeMb?: number | null       // 미사용
}

interface HostVmDto {
  vmId?: string | null
  vmName?: string | null
  alias?: string | null
  status?: string | null             // OpenStack 원값
  ipAddresses?: string[] | null
  cluster?: string | null
  datastores?: string[] | null
}
```

Swagger에 `required`·`nullable` 표기가 없어 **전 필드 optional**로 선언한다(api-contract §2).

## P2-2. 도메인 모델 (`types/virtualAsset.ts` — 타입 이름 유지)

### VirtualizationAsset (상위 행)

| 필드 | 타입 | 출처 | 표시 |
|------|------|------|------|
| hostId | `string` | `hostId` (**필수** — 없으면 MappingError) | 표시 안 함. 행 키·하위 조회 키·query key |
| provider | `string \| null` | `provider` | 표시 안 함. 분류 필터 값(코드) |
| deployZone | `string \| null` | `deployZone` | 배포영역 |
| hostName | `string \| null` | `hostName` | 호스트명 |
| alias | `string \| null` | `alias` | 별칭 (OpenStack null → `-`) |
| serialNumber | `string \| null` | `serialNumber` | 시리얼 넘버 (null → `-`) |
| vmCount | `number \| null` | `vmCount` | 가상서버 수 (**0은 0으로 표시**) |
| datastoreCount | `number \| null` | `datastoreCount` | 데이터스토어 수 (null → `-`) |
| vCore | `number \| null` | `vcore` | vCore |
| allocatedCore | `number \| null` | `allocatedCore` | 할당된 코어 |

**제거**: `id`(합성) · `category` · `deploymentDomain` · `virtualServers`. **미매핑**: 메모리 3필드.

### VirtualServer (펼침 영역 한 행)

| 필드 | 타입 | 출처 | 표시 |
|------|------|------|------|
| rowKey | `string` | `vmId ?? '${hostId}#${index}'` | 표시 안 함. `getRowId` 전용 |
| vmId | `string \| null` | `vmId` | 표시 안 함(식별자) |
| name | `string \| null` | `vmName` | 가상서버명(`text-status-positive`, 클릭 없음) |
| alias | `string \| null` | `alias` | 별칭 (null → `-`) |
| statusRaw | `string \| null` | `status` | 시스템 상태 Badge — **원값 라벨** |
| ipAddresses | `string[] \| null` | `ipAddresses` | IP 주소 — `join(', ')`, null·`[]` → `-` |
| cluster | `string \| null` | `cluster` | 클러스터 (null → `-`) |
| datastores | `string[] \| null` | `datastores` | 데이터스토어 — `join(', ')`, null·`[]` → `-` |

**불변 규칙**

- `vmCount`는 서버 값이며 `VirtualServer[]` 길이와 **동기화하지 않는다**(DIFF-009). 두 값의 일치를 타입·런타임으로 강제하지 않는다.
- `null`(필드 미지원)과 `[]`(지원하지만 값 없음)은 **모델에서 구분**한다. 표시 단계에서만 둘 다 `-`가 된다.
- `vmName`은 식별자가 아니다 — 같은 이름의 VM을 합치거나 `rowKey`로 쓰지 않는다.
- 상위/하위 행 키는 서로 다른 네임스페이스(`hostId` vs `vmId`)라 Table `getRowId` 충돌이 없다.

## P2-3. 표시 헬퍼 (`model/virtualAssetPresentation.ts`)

```ts
displayText(value: string | null): string          // null·'' → '-'
displayNumber(value: number | null): string        // null → '-', 0 → '0'
displayList(value: string[] | null): string        // null·[] → '-', 그 외 join(', ')
providerLabel(code: string | null): string         // PROVIDER_LABELS[code] ?? code ?? '-'
statusTone(raw: string | null): BadgeProps['color']// 매핑표 밖·null → 'neutral'
```

| provider 코드 | 화면 라벨 |
|---|---|
| `openstack` | OpenStack |
| 그 외 | 서버 원값 그대로 |

| status 원값(대문자 비교) | Badge color |
|---|---|
| `ACTIVE` | important(녹색) |
| `SHUTOFF` · `PAUSED` · `SUSPENDED` · `SHELVED` · `SHELVED_OFFLOADED` · `DELETED` | neutral(회색) |
| `ERROR` | error(빨강) |
| `BUILD` · `REBOOT` · `HARD_REBOOT` · `MIGRATING` · `RESIZE` · `VERIFY_RESIZE` · `REBUILD` | normal(파랑) |
| 매핑에 없는 값 · `null` | **neutral + 원값 라벨**(정상으로 취급하지 않음) |

## P2-4. 조회 상태 (페이지 지역 상태)

| 상태 | 타입 | 기본값 | 위치 | 변경 시 효과 |
|------|------|--------|------|-------------|
| provider | `ProviderFilter`(`'all' \| string`) | `'all'` | VirtualAssetPage | pageResetKey +1 |
| searchField | `SearchField` | `'hostName'` | VirtualAssetPage | pageResetKey +1 (현재 keyword로 즉시 재필터) |
| keyword(확정) | `string` | `''` | VirtualAssetPage | pageResetKey +1 |
| keyword(입력 중) | `string` | `''` | VirtualAssetToolbar | 없음 |
| sorting / pagination | Table 훅 | 기본 | VirtualAssetTable | pageIndex 변경 시 expandedId null |
| expandedId | `string \| null`(= hostId) | `null` | VirtualAssetTable | 단일 펼침, VM 쿼리 활성 범위 |
| pageResetKey / refreshKey | `number` | 0 | VirtualAssetPage | 1페이지·펼침 닫힘 / 재마운트 |

파생값: `filteredHosts = useMemo(filterVirtualHosts(...))`(참조 고정), `filterApplied = provider !== 'all' || keyword.trim() !== ''`, `providerOpts = useMemo(providerOptions(hosts))`.

**서버 데이터는 Query 캐시에만 둔다** — `useSyncExternalStore`·Zustand 복제 없음(DIFF-019).
