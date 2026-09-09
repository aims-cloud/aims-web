# Query·Mapper 계약: 네트워크 구역 (Phase 2 — API 연동)

**Feature**: 005-network-zone Phase 2 | **작성일**: 2026-09-09 | **기준**: contracts/api-contract.md(실측), api-ui-differences.md(DIFF-001~018), 022 `api/vsgQueries.ts`·`hooks/useVsgQueries.ts` 패턴, 025 공통 Mutation 토스트

## 1. 모듈 경계

```text
features/network-zone/
├── api/
│   ├── networkZoneApi.ts      # apiClient.get 만. DTO 타입(ZoneResponse·InterfaceResponse). HTTP 외 로직 없음
│   ├── networkZoneMapper.ts   # DTO → NetworkZoneViewModel / ZoneInterfaceViewModel. MappingError. 날짜·null 관용
│   └── networkZoneQueries.ts  # zoneKeys, ZONE_ID_PATTERN, shouldRetry, classifyZoneError, zoneErrorMessage
├── hooks/
│   └── useNetworkZoneQueries.ts  # useNetworkZonesQuery / useNetworkZoneQuery / useZoneInterfacesQuery
features/subnet/                  # 서브넷 도메인 소유자(005 R-01 이관)
├── api/
│   ├── subnetApi.ts           # fetchSubnets({ networkId }) — GET /network/subnets?networkId=
│   ├── subnetMapper.ts        # SubnetResponse → SubnetViewModel (ipRange·ipUsed·ipTotal·usagePercent)
│   └── subnetQueries.ts       # subnetKeys.byZone(zoneId), shouldRetry
└── hooks/
    └── useSubnetQueries.ts    # useZoneSubnetsQuery(zoneId)
```

- 페이지·컴포넌트는 훅만 사용한다. `apiClient`·토큰·헤더를 다루지 않는다.
- `features/network-zone`은 `features/subnet`을 import하지 않는다(006 R-02 유지). 상세 페이지(pages)가 두 feature의 훅을 조합한다.
- `model/fixtures.ts`는 005 운영 경로에서 참조하지 않는다(006 소비용 잔존, DIFF-012).

## 2. Query Key

```ts
export const zoneKeys = {
  all: ['network-zones'] as const,
  list: ['network-zones', 'list'] as const,            // listZones — 파라미터 없음(DIFF-014)
  detail: (zoneId: string) => ['network-zones', 'detail', zoneId] as const,
  interfaces: (zoneId: string) => ['network-zones', 'interfaces', zoneId] as const,
}
export const subnetKeys = {
  all: ['subnets'] as const,
  byZone: (zoneId: string) => ['subnets', 'by-zone', zoneId] as const,  // listSubnets?networkId=
}
```

- 검색·정렬·페이지 조건은 **key에 넣지 않는다** — 서버 파라미터가 없어(api-contract §0-3) 클라이언트 지역 상태로만 처리하며, key에 넣으면 동일 데이터를 조건별로 중복 캐시한다. 사용자 입력의 "실제 검색·정렬·페이지 조건 포함" 요구는 서버가 해당 조건을 받을 때만 성립하므로 이 결정을 DIFF-014에 연결한다.
- `zoneId`는 `String(id)`. 훅은 `ZONE_ID_PATTERN=/^\d+$/` 미충족 시 `enabled:false`(DIFF-011).

## 3. 조회 훅

| 훅 | key | fetch → map | enabled | 사용처 |
|---|---|---|---|---|
| `useNetworkZonesQuery()` | `zoneKeys.list` | `fetchZones` → `mapZones` | 항상 | 목록 페이지(테이블·하단 패널 상세 탭은 같은 데이터에서 `find`) |
| `useNetworkZoneQuery(zoneId)` | `zoneKeys.detail(id)` | `fetchZone` → `mapZone` | 패턴 충족 | 상세 페이지(URL 직접 진입). `initialData`는 목록 캐시에 같은 id가 있으면 사용해 깜빡임 방지(`queryClient.getQueryData(zoneKeys.list)?.find`), `staleTime 0`으로 서버 재확인 |
| `useZoneSubnetsQuery(zoneId)` | `subnetKeys.byZone(id)` | `fetchSubnets({networkId})` → `mapSubnets` + `zoneId` 일치 필터 | 패턴 충족 + 서브넷 탭 활성 | 상세 서브넷 탭 |
| `useZoneInterfacesQuery(zoneId)` | `zoneKeys.interfaces(id)` | `fetchZoneInterfaces` → `mapInterfaces` | 패턴 충족 + 인터페이스 탭 활성 | 상세 네트워크 인터페이스 탭(DIFF-009) |

공통 옵션: `retry: shouldRetry`(401/403/404·MappingError 미재시도, 그 외 1회), `refetchOnWindowFocus:false`, `refetchOnReconnect:false`, polling 없음. 새로고침 = `refetch()`(목록) 또는 탭 툴바 refresh → 해당 key `refetch()`.

## 4. 오류 분류

```ts
type ZoneErrorKind = 'not-found' | 'forbidden' | 'network' | 'contract' | 'server'
classifyZoneError(error): 404→not-found, 403→forbidden(토큰 보유), 0→network, MappingError→contract, 그 외→server
zoneErrorMessage(error, fallback?): forbidden '권한이 없어 조회할 수 없습니다.' / not-found '존재하지 않는 네트워크 구역입니다.' / network '네트워크 오류가 발생했습니다.' / contract '응답 형식을 해석할 수 없습니다 (field)' / server: 4xx message 있으면 그대로, 없으면 '네트워크 구역을 불러오지 못했습니다.'
```

| 화면 | loading | empty | search-empty | error | not-found | forbidden |
|---|---|---|---|---|---|---|
| 목록 Table | `isLoading` | "등록된 네트워크 구역이 없습니다." | "검색 결과가 없습니다." | `isError` + `errorMessage` | — | `errorMessage`(권한 문구) |
| 상세 페이지 | 카드 자리 로딩 문구 | — | — | 오류 문구 + 재시도 버튼 | 기존 미존재 안내 + 목록 링크 | 권한 문구 + 목록 링크 |
| 서브넷·인터페이스 탭 Table | `isLoading` | "서브넷이 없습니다." / "네트워크 인터페이스가 없습니다." | 검색 결과 없음 | `isError` + `errorMessage` | (구역 404는 페이지가 선처리) | 권한 문구 |

빈 배열은 정상(empty)이며 오류가 아니다. 오류를 빈 목록으로 위장하지 않는다(FR-027).

## 5. 선택·하단 패널 정리 규칙

- `selectedZone = zones.find(z => z.id === selectedId)`. 재조회·검색 결과에 없으면 `rowSelection={}`(패널 닫힘) — Phase 1 규칙 승계.
- 목록 오류 시 선택·패널을 비우고 편집/삭제 버튼은 비활성(이미 DIFF-002로 항상 비활성).
- 하단 패널 상세 탭은 목록 항목을 그대로 표시(추가 요청 없음, FR-031).

## 6. Mutation (현재 없음 — 계약 대기)

변경 API가 없어 mutation 훅을 만들지 않는다(DIFF-002·018). API가 추가되면 022 `useVsgMutations.ts` 패턴으로 `useCreateZone/useUpdateZone/useDeleteZone`을 만들고 `meta: mutationToast({ success: toastMessages.created('네트워크 구역'), failure: toastMessages.failed('네트워크 구역 생성') })`를 선언한다. 그때 적용할 규칙(사용자 입력 CRUD 항목)을 미리 고정한다.

| 규칙 | 결정(대기) |
|---|---|
| 폼 검증 | 서버 required·길이 계약 확정 후 조정. 현재 이름 필수(trim)만 유지 |
| 편집 시 최신 데이터 | 편집 모달 열기 전 `useNetworkZoneQuery(id)` 최신값으로 프리필. 전체 교체(PUT)면 응답 전 필드 보존 |
| 생성자·수정자·일시 | 서버 응답값만 표시(클라이언트 계산 금지) |
| 삭제 확인 | 대상 이름 표시 유지. 하위 자원 존재 오류(4xx message)는 토스트로 원인 안내. 연쇄 삭제 금지(DIFF-003) |
| 실패 시 | 모달·입력 유지, 공통 토스트가 안내 |
| 중복 제출 | `isPending` 가드 + AlertDialog `onClickConfirm` `return false` |
| 캐시 갱신 | 생성/수정: `zoneKeys.list` invalidate + `detail(id)` setQueryData. 삭제: `detail/interfaces/byZone(id)` remove + `list` invalidate |
| 마지막 페이지 보정 | 삭제 후 `pageIndex > lastPage`면 `lastPage`로 이동(클라이언트 페이지네이션) |
| 재조회 실패 | 성공 토스트는 이미 표시됨(025 규칙). 목록 오류 표시가 담당 |

## 7. DIFF 주석 위치 매트릭스

| DIFF | 코드 위치 |
|---|---|
| 001 | `api/networkZoneApi.ts` 헤더, `pages/NetworkZone*Page.tsx` |
| 002 | `components/NetworkZoneToolbar.tsx`(disabled 사유), `pages/NetworkZoneDetailPage.tsx`(버튼 행), `NetworkZoneFormModal.tsx`·`NetworkZoneDeleteDialog.tsx`(유지 주석) |
| 003 | `NetworkZoneDeleteDialog.tsx` |
| 004 | 상세·하단 패널 행위 이력 `EmptyTabContent` 호출부 |
| 005 | `features/subnet/api/subnetApi.ts fetchSubnets`, `subnetMapper.ts` zoneId 필터 |
| 006 | `features/subnet/api/subnetMapper.ts`(ipRange·usagePercent) |
| 008 | `components/NetworkZoneBottomPanel.tsx` |
| 009 | `components/ZoneInterfaceTable.tsx`, `api/networkZoneMapper.ts mapInterfaces` |
| 010 | `features/subnet/components/SubnetTabToolbar.tsx` |
| 011 | `api/networkZoneQueries.ts ZONE_ID_PATTERN`, 상세 페이지 |
| 012 | `model/fixtures.ts` 헤더 |
| 013 | `api/networkZoneMapper.ts` 날짜 |
| 014 | `components/NetworkZoneTable.tsx`, `api/networkZoneQueries.ts zoneKeys` |
| 015 | `pages/NetworkZonePage.tsx` 새로고침 |
| 016 | `api/networkZoneQueries.ts classifyZoneError`, 페이지 2종 |
| 018 | `hooks/useNetworkZoneQueries.ts` 헤더(mutation 대기) |

주석 형식: `// NETWORK-ZONE-API-UI-DIFF-0NN: <Figma/명세 요구> ↔ <Swagger 근거> → <처리·제한>`.
