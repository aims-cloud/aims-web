# Query Contract: 가상화 자산 API 연동 (021-virtual-assets Phase 2)

**작성**: 2026-09-14 | 전제 계약: [api-contract.md](./api-contract.md) · 차이·결정: [../api-ui-differences.md](../api-ui-differences.md) · 화면 규칙: [ui-contract.md](./ui-contract.md)

이 문서는 **조회 계층(API 함수 · mapper · query key · 훅 · 캐시/새로고침 정책 · 오류 표시)** 의 계약이다. 가상화 자산 API는 **조회 전용**이라 mutation·토스트 계약이 없다.

---

## §1. API 함수 (`features/virtual-assets/api/virtualAssetApi.ts`)

```ts
// 공통 client만 사용한다 — feature 전용 fetch·axios·base URL·인증 헤더 금지(DIFF-019)
fetchVirtualHosts(signal?: AbortSignal): Promise<HostSummaryDto[]>
  → apiClient.get<HostSummaryDto[]>('/api/v1/assets/virtual/hosts', { signal })

fetchHostVms(hostId: string, signal?: AbortSignal): Promise<HostVmDto[]>
  → apiClient.get<HostVmDto[]>(`/api/v1/assets/virtual/hosts/${encodeURIComponent(hostId)}/vms`, { signal })
```

- `apiClient.get`이 envelope의 `data`만 반환하고 `success === false`는 `ApiError`로 throw한다(api-contract §0).
- DTO는 **서버 키 그대로** 선언한다(`vcore` 소문자 포함 — DIFF-006). 메모리 3필드는 DTO에만 두고 사용하지 않는다(DIFF-007).
- 쿼리 파라미터는 없다. 검색·정렬·페이지 파라미터를 임의로 추가하지 않는다(DIFF-012).
- `hostId`는 반드시 `encodeURIComponent`로 인코딩한다(DIFF-016). **`hostName`·행 index를 대신 전달하지 않는다.**

## §2. Query Key (`features/virtual-assets/api/virtualAssetQueries.ts`)

```ts
export const virtualAssetKeys = {
  all: ['virtual-assets'] as const,
  hosts: () => ['virtual-assets', 'hosts'] as const,
  vmsAll: () => ['virtual-assets', 'vms'] as const,
  vms: (hostId: string) => ['virtual-assets', 'vms', hostId] as const,
}
```

| 규칙 | 내용 |
|------|------|
| 호스트 목록 key | 조건 파라미터가 없어 **고정 key**다(검색·정렬·페이지는 클라이언트 — DIFF-012) |
| VM key | **`hostId`를 포함**한다 — 서버가 path로 받는 식별 범위와 동일(DIFF-002). `hostName`·행 index·배열 인덱스를 key에 넣지 않는다 |
| 분리 이유 | `vms`를 `hosts` 하위 경로로 두지 않는다 — 새로고침 시 `vmsAll()`만 정리하고 호스트 목록 캐시를 건드리지 않기 위함(§5) |

## §3. 조회 훅 (`features/virtual-assets/hooks/useVirtualAssetQueries.ts`)

```ts
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

useVirtualHostsQuery()            // key: hosts(), staleTime 0
useHostVmsQuery(hostId: string)   // key: vms(hostId), enabled: hostId !== '', staleTime: Infinity
```

| 항목 | 호스트 목록 | 호스트 하위 VM |
|------|-------------|----------------|
| 활성 조건 | 페이지 진입 시 항상 | **펼쳐진 호스트에서만** — 훅은 `VirtualServerSubTable` 안에서 호출되고 이 컴포넌트는 확장된 행에서만 마운트된다(DIFF-008) |
| staleTime | `0`(새로고침 시 즉시 최신 재조회) | **`Infinity`** — 시간 경과로 자동 재조회하지 않는다(Clarify 2026-09-14) |
| gcTime | 기본값 | 기본값(화면을 떠나 캐시가 GC되면 다음 진입 시 재조회 — 정상) |
| 자동 재조회 | focus·reconnect·interval **전부 off**(FR-029) | 동일 |
| 일괄 선조회 | 없음 | **최초 진입 시 전 호스트 VM을 미리 조회하지 않는다**(prefetch 금지) |

- `shouldRetry`: `ApiError` 401·403은 재시도하지 않고(공통 client가 인증 갱신 담당), `MappingError`도 재시도하지 않으며, 그 외는 1회만 재시도한다(017 선례와 동형).
- 두 쿼리는 **독립**이다 — VM 조회 실패가 호스트 목록 쿼리 상태에 영향을 주지 않는다(DIFF-015).

## §4. Mapper (`features/virtual-assets/api/virtualAssetMapper.ts`)

```ts
class MappingError extends Error { constructor(readonly field: string) }

mapHosts(raw: unknown): VirtualizationAsset[]
mapVms(raw: unknown, hostId: string): VirtualServer[]
```

| 규칙 | 내용 |
|------|------|
| 배열 검증 | 응답이 배열이 아니면 `MappingError('data')` — 빈 배열로 감추지 않는다 |
| 필수 필드 | 호스트 `hostId`(비어 있지 않은 문자열)만 필수. 없으면 해당 행을 `MappingError('hostId')`로 처리한다(행 키가 없으면 펼침·조회가 불가능) |
| 값 없음 보존 | 그 외 모든 필드는 `null` 허용 타입으로 **그대로 보존**한다. 기본값·추정값을 채우지 않는다(FR-028) |
| 숫자 | `vmCount`·`datastoreCount`·`vCore`·`allocatedCore`는 `number \| null`. **`0`은 `0`으로 보존**한다(`-`로 바꾸지 않음) |
| 배열 | `ipAddresses`·`datastores`는 `string[] \| null`. **`null`(미지원)과 `[]`(지원하지만 값 없음)을 모델에서 구분**해 보존한다 |
| 필드명 | `vcore` → `vCore`, `deployZone` → `deployZone`(동명) 변환만 수행(DIFF-004·006) |
| 메모리 | `memoryTotalMb`·`memoryUsedMb`·`memoryFreeMb`는 매핑하지 않는다. **다른 컬럼 값을 이 값으로 추정하지 않는다**(DIFF-007) |
| VM 표시 키 | `rowKey = vmId ?? '${hostId}#${index}'`. `vmId`가 있으면 그대로 쓰고, 없을 때만 **호스트 범위 + 응답 순서**로 합성한다. **`vmName`으로 행을 합치거나 식별하지 않는다** |
| status | `statusRaw: string \| null`로 **원값 보존**. mapper는 라벨·색을 만들지 않는다(표시 계층 책임 — DIFF-011) |

## §5. 새로고침 · 캐시 정책

새로고침 버튼(`IconButton`) 클릭 시 **아래 순서대로** 수행한다.

1. 조회 조건 초기화 — 분류(전체) · 검색 대상(호스트명) · 검색어('') · 정렬 · 페이지 · **펼침(expandedId = null)**. 툴바·표는 `refreshKey` 재마운트로 내부 상태까지 초기화한다(Phase 1 D-9 유지).
2. `queryClient.removeQueries({ queryKey: virtualAssetKeys.vmsAll() })` — **모든 호스트의 VM 캐시 폐기**(Clarify 2026-09-14).
3. `hostsQuery.refetch()` — 호스트 목록 재조회.

| 규칙 | 근거 |
|------|------|
| 1번(펼침 닫기)이 2번보다 **먼저** 일어나야 한다 | 펼침이 닫히면 VM 쿼리에 활성 관찰자가 없다 → `removeQueries`가 **즉시 재조회를 유발하지 않는다**("비활성 하위 query까지 모두 즉시 재조회하지 않는다") |
| `invalidateQueries`가 아니라 `removeQueries` | 오래된 결과를 화면에 남기지 않는다. 다음 펼침은 반드시 서버 조회다 |
| 컴포넌트 `key` 재마운트만으로 끝내지 않는다 | Query 캐시는 마운트와 무관하게 남아 실제 재요청이 보장되지 않는다(007 교훈) |
| 펼침 캐시 수명 | 같은 화면에 머무는 동안: **재사용**(재펼침 요청 0건, 시간 만료 없음). 새로고침: **폐기**. 화면 이탈 후 재진입: gcTime 경과 시 재조회 |

## §6. 표시 상태 계약

### 상위 표 (`VirtualAssetTable`)

| 상태 | 조건 | 표시 |
|------|------|------|
| 로딩 | `hostsQuery.isPending` | Table `isLoading` |
| 오류 | `hostsQuery.isError` | Table `isError` + `errorMessage`. **이전 행을 남기지 않는다**(`data`를 빈 배열로 대체) |
| 데이터 없음 | 응답 0건 + 필터 미적용 | "등록된 가상화 자산이 없습니다." |
| 검색 결과 없음 | 필터 결과 0건 + 필터 적용 | "검색 결과가 없습니다." |

### 펼침 영역 (`VirtualServerSubTable`)

| 상태 | 표시 |
|------|------|
| 로딩 | 패널 안 로딩 문구(또는 Table `isLoading`) |
| 0건 | "가상서버가 없습니다." — 존재하지 않는 호스트와 구분하지 않는다(DIFF-017) |
| 오류 | 오류 문구 + **"다시 시도" 버튼**(해당 호스트 VM 쿼리만 `refetch`) |
| 호스트 전환 | `key={hostId}`로 재마운트 — **이전 호스트의 VM이 잠시라도 보이지 않는다** |

오류 문구(`virtualAssetErrorMessage`): 403 "권한이 없어 조회할 수 없습니다." / status 0 "네트워크 오류가 발생했습니다." / `MappingError` "응답 형식을 해석할 수 없습니다. ({field})" / 그 외 4xx는 서버 message, 기본 "가상화 자산을 불러오지 못했습니다." · "가상서버 목록을 불러오지 못했습니다."

### 알림

- **조회 성공 토스트 없음**(조회는 화면 자체가 결과다).
- **하위 조회 오류는 토스트가 아니라 펼침 영역 안에서** 재시도와 함께 표시한다 — 공통 인증·오류 처리와 중복하지 않는다.
- 이 화면에는 **CRUD mutation을 추가하지 않는다** → 025 공통 Mutation 토스트 선언 대상 없음.

## §7. 필터 계약 (`model/virtualAssetFilters.ts`)

```ts
type ProviderFilter = 'all' | string          // provider 코드(서버 원값)
type SearchField = 'hostName' | 'alias' | 'serialNumber'

providerOptions(hosts): { value: ProviderFilter; label: string }[]   // '전체' + 등장 순서 고유 provider
filterVirtualHosts(hosts, provider, field, keyword): VirtualizationAsset[]
```

- provider **코드와 화면 라벨을 분리**한다 — 필터 값·query·비교는 코드(`openstack`), 표시만 `providerLabel(code)`(`OpenStack`, 매핑 없으면 원값)(DIFF-003).
- 검색은 `keyword.trim()`이 빈 문자열이면 미적용. 매칭은 `value?.toLowerCase().includes(q) ?? false` — **`null`은 미매칭**이며 빈 문자열로 간주하지 않는다(DIFF-013).
- 검색 대상 옵션 3종은 데이터와 무관하게 고정한다(숨김·비활성 금지).
- 필터 결과는 `useMemo`로 참조를 고정한다(매 렌더 새 배열이면 tanstack이 pageIndex를 리셋 — 013 교훈).

## §8. 차이 ID 주석 위치 (구현 시 필수)

| DIFF | 주석을 남길 파일 |
|------|------------------|
| 001 | `api/virtualAssetApi.ts` 헤더, `pages/asset/VirtualAssetPage.tsx` 헤더 |
| 002 | `types/virtualAsset.ts`, `api/virtualAssetMapper.ts`, `api/virtualAssetQueries.ts`(key), 두 Table의 `getRowId` |
| 003 | `model/virtualAssetFilters.ts`(providerOptions), `model/virtualAssetPresentation.ts`(PROVIDER_LABELS), `components/VirtualAssetToolbar.tsx` |
| 004·006 | `api/virtualAssetApi.ts`(DTO), `api/virtualAssetMapper.ts` |
| 005 | `model/virtualAssetPresentation.ts`(displayText/displayNumber/displayList), `model/virtualAssetColumns.tsx` |
| 007 | `api/virtualAssetApi.ts`(DTO 미사용 주석) |
| 008 | `hooks/useVirtualAssetQueries.ts`(useHostVmsQuery), `components/VirtualServerSubTable.tsx`, `VirtualAssetTable.tsx`(renderSubComponent) |
| 009 | `model/virtualAssetColumns.tsx`(vmCount 컬럼) |
| 010 | `components/VirtualAssetTable.tsx`(getRowCanExpand) |
| 011 | `model/virtualAssetPresentation.ts`(status tone), `model/virtualAssetColumns.tsx`(Badge cell) |
| 012 | `model/virtualAssetFilters.ts`, `components/VirtualAssetTable.tsx`(useClientPagination) |
| 013 | `model/virtualAssetFilters.ts`(매칭 규칙) |
| 014 | `pages/asset/VirtualAssetPage.tsx`(handleRefresh) |
| 015 | `components/VirtualAssetTable.tsx`, `VirtualServerSubTable.tsx`, `api/virtualAssetQueries.ts` |
| 016 | `api/virtualAssetApi.ts`(fetchHostVms) |
| 017 | `components/VirtualServerSubTable.tsx`(빈 상태) |
| 018 | `types/virtualAsset.ts`, `model/virtualAssetPresentation.ts` |
| 019 | `api/virtualAssetApi.ts`, `hooks/useVirtualAssetQueries.ts` |

주석 형식: `// VIRTUAL-ASSET-API-UI-DIFF-0NN: <화면 요구> ↔ <API 근거> → <결정·제한>`
