# Query·Mutation·Mapper 계약: 서브넷 (Phase 2 — API 연동)

**Feature**: 006-subnet Phase 2 | **작성일**: 2026-09-09 | **기준**: contracts/api-contract.md, api-ui-differences.md(DIFF-001~021), spec Clarifications 2026-09-09, 005 `features/network-zone/api·hooks`·`features/subnet/api·hooks`(기존), 025 공통 Mutation 토스트

## 1. 모듈 경계 (feature 간 import 금지 — R-02 유지)

```text
features/subnet/                      # 서브넷 도메인 소유
├── api/subnetApi.ts        [확장] fetchSubnets({zoneId?}) 기존 + fetchSubnet(id) · createSubnet · updateSubnet · deleteSubnet · fetchSubnetHistories(id)
├── api/subnetMapper.ts     [확장] mapSubnets 기존 + mapSubnet(raw) · toSubnetRequest(form, current?)
├── api/subnetQueries.ts    [확장] subnetKeys{all, byZone(기존·005 구역 상세 탭), list(zoneFilter), detail(id), histories(id)} · SUBNET_ID_PATTERN · classifySubnetError · subnetErrorMessage
├── hooks/useSubnetQueries.ts   [확장] useZoneSubnetsQuery 기존 + useSubnetsQuery(zoneFilter) · useSubnetQuery(id) · useSubnetHistoriesQuery(id, enabled)
└── hooks/useSubnetMutations.ts [신규] useCreateSubnet · useUpdateSubnet(id) · useDeleteSubnet
features/ip-address/                  # IP 도메인 소유(007). 006은 조회 계층만 신설
├── api/ipAddressApi.ts     [신규] IpRow DTO · fetchIpsBySubnet(subnetId)
├── api/ipAddressMapper.ts  [신규] mapIpRows → IpAddressViewModel[] (status·resourceType 매핑, DIFF-015)
├── api/ipAddressQueries.ts [신규] ipKeys{all, bySubnet(id)} · shouldRetry · ipErrorMessage
└── hooks/useIpAddressQueries.ts [신규] useSubnetIpsQuery(subnetId, enabled)
shared/
├── components/HistoryTable.tsx   [이동] ← features/network-zone/components/ZoneHistoryTable.tsx (공용 행위 이력 임시 표)
├── api/historyMapper.ts          [이동] mapHistories·HistoryViewModel ← network-zone mapper/types 일부
pages/SubnetPage.tsx · SubnetDetailPage.tsx   # 세 feature 훅을 조합(pages 계층). 구역 옵션은 005 useNetworkZonesQuery로 주입
```

- 컴포넌트·페이지는 훅만 사용하고 `apiClient`·토큰을 다루지 않는다.
- `features/subnet` ↔ `features/network-zone` ↔ `features/ip-address` 사이 import 없음. 상세 페이지가 조합한다. 공용 행위 이력 표는 `shared`(도메인 무관 감사 행).
- 005 구역 상세 서브넷 탭이 쓰는 `useZoneSubnetsQuery`·`subnetKeys.byZone`은 시그니처를 바꾸지 않는다.

## 2. Query Key

```ts
export const subnetKeys = {
  all: ['subnets'] as const,
  byZone: (zoneId: string) => ['subnets', 'by-zone', zoneId] as const,            // 005 구역 상세 탭(기존)
  list: (zoneFilter: string | null) => ['subnets', 'list', zoneFilter ?? 'all'] as const,  // 006 목록: 서버 zoneId 필터만 key에
  detail: (subnetId: string) => ['subnets', 'detail', subnetId] as const,
  histories: (subnetId: string) => ['subnets', 'histories', subnetId] as const,
}
export const ipKeys = {
  all: ['ip-addresses'] as const,
  bySubnet: (subnetId: string) => ['ip-addresses', 'by-subnet', subnetId] as const,
}
```

- **key에 넣는 조건 = 서버가 받는 조건만**(`zoneId`). 검색 대상·검색어·정렬·페이지는 서버 파라미터가 없어(api-contract §0-4) 클라이언트 지역 상태로 처리하며 key에 넣으면 동일 응답이 조건별로 중복 캐시된다(DIFF-004·006). 서버가 조건을 받게 되면 key에 추가한다.
- "전체" = `zoneFilter null` → 파라미터 생략(`list('all')`). 특정 구역 = `?zoneId=` 전송 + 응답 `zoneId` 교차 필터(DIFF-021 005).
- 서버/클라이언트 페이지네이션 중복 없음: 서버는 전체 배열을 주므로 클라이언트 페이지네이션만. "현재 페이지만 검색" 문제는 전체 배열을 받으므로 발생하지 않는다.
- `list(zoneId)`와 `byZone(zoneId)`는 같은 요청(`GET /network/subnets?zoneId=`)을 다른 key로 캐시한다 — 변경 시 둘 다 invalidate한다(§5).

## 3. 조회 훅

| 훅 | key | fetch → map | enabled | 사용처 |
|---|---|---|---|---|
| `useNetworkZonesQuery()` (005) | `zoneKeys.list` | 전체 구역(파라미터 없음, 페이지 없음 → **전체 목록**) | 항상 | 목록 툴바 구역 필터 옵션·모달 구역 Select(페이지 주입, DIFF-005) |
| `useSubnetsQuery(zoneFilter)` | `subnetKeys.list(zoneFilter)` | `fetchSubnets({zoneId})` → `mapSubnets(raw, zoneId ?? undefined)` | 항상 | 목록 페이지(테이블·하단 패널 상세 탭은 같은 데이터 `find`) |
| `useSubnetQuery(subnetId)` | `subnetKeys.detail(id)` | `fetchSubnet` → `mapSubnet` | `SUBNET_ID_PATTERN` | 상세 페이지. `initialData` = 목록 캐시(`list('all')`·`list(zoneId)` 중 발견) 항목, `staleTime 0` |
| `useSubnetIpsQuery(subnetId, enabled)` (007 feature) | `ipKeys.bySubnet(id)` | `fetchIpsBySubnet` → `mapIpRows` | 패턴 + 탭 활성 | 상세 IP 주소 탭, 하단 패널 IP 주소 탭(Clarify Q2=A — `SubnetBottomPanel`은 `renderIpTab(subnet, active)` slot prop만 두고 `pages/SubnetPage.tsx`가 007 훅·컴포넌트를 주입해 feature 간 import를 피한다). **자동 재조회 전면 금지**(동기화 부작용, DIFF-014): `refetchOnWindowFocus/Reconnect false`, `staleTime Infinity`(명시적 새로고침만 refetch) |
| `useSubnetHistoriesQuery(subnetId, enabled)` | `subnetKeys.histories(id)` | `fetchSubnetHistories` → `mapHistories`(shared) | 패턴 + 탭 활성 | 상세·하단 패널 행위 이력 탭 |

공통 옵션: `retry: shouldRetry`(401/403/404·MappingError 미재시도, 그 외 1회), `refetchOnWindowFocus:false`, `refetchOnReconnect:false`, polling 없음.

## 4. Mapper

### SubnetResponse → SubnetViewModel (기존 `mapSubnets` 규칙 유지, `mapSubnet` 추가)

| ViewModel | DTO | 규칙 | DIFF |
|---|---|---|---|
| id / zoneId | `id` / `zoneId` | `String(정수)`, 아니면 MappingError | 002 |
| zoneName | `zoneName` | 없음 '' | — |
| cidr | `cidr` | 필수 문자열 | — |
| ipRange | `ipRangeFirst`·`ipRangeLast` | 둘 다 있으면 `"first ~ last"`, 아니면 '' ("-") | 019 |
| ipUsed / ipTotal | `usedCount` / `totalHosts` | 숫자 필수(MappingError). **미제공을 0으로 바꾸지 않음** — 둘 중 하나라도 없으면 IpUsageIndicator에 `"-"` 표시하도록 `ipUsed/ipTotal`을 `number \| null`로 확장 | 019 |
| usagePercent | `usagePercent` | 숫자면 보존, 없으면 undefined(표시 시 used/total 버림 계산, total≤0 → 0%) | 019 |
| gateway / description | | null·''·생략 → null("-") | 013 |
| creator / updater / createdAt / updatedAt | `createdBy`·`updatedBy`·ISO | 005 규칙 | 003 |

큰 수: `totalHosts`가 `Number.isSafeInteger`를 벗어나면 라벨은 원문 문자열, 백분율은 서버 `usagePercent`만 사용. **IPv6 등 주소 공간을 배열로 전개하지 않는다**(전체 IP 목록은 서버 `by-subnet` 행만). 진행 막대 값(0~100 정수)과 원본 수치(`ipUsed/ipTotal/usagePercent`)를 ViewModel에서 분리 보존.

### SubnetFormValue → SubnetRequest (`toSubnetRequest`)

```ts
{ zoneId: Number(form.zoneId), cidr: form.cidr.trim(), gateway: form.gateway.trim(), description: form.description }
```
- 생성: 4필드 전송. 수정: 구역·CIDR은 폼에서 잠겨 있으므로 현재 ViewModel 값이 그대로 들어간다(전체 교체 유실 방지, DIFF-010).
- 클라이언트 검증 = 존재 검증만(구역·CIDR·게이트웨이 trim 비어 있지 않음). CIDR/IP 형식·prefix·중복·게이트웨이 범위는 계약에 없어 추가하지 않는다(DIFF-009·013). 게이트웨이는 Figma 필수 유지(계약이 선택으로 확정되면 필수 표시·제출 조건을 함께 바꾼다 — 백엔드 확인 항목).
- 서버 필드 오류: 오류 스키마가 없어 필드 매핑은 불가 → 4xx `message`를 토스트로 표시하고 모달·입력 유지. 필드별 오류 형태가 정의되면 해당 필드 아래 표시로 확장.

### IpRow → IpAddressViewModel (`mapIpRows`, 007 소유)

| ViewModel | DTO | 규칙 | DIFF |
|---|---|---|---|
| id / subnetId / zoneId | 정수 → String | | 015 |
| subnetCidr / zoneName / ip | `cidr` / `zoneName` / `ipAddress` | | |
| status | `status` | `ALLOCATED→'allocated'`, `RESERVED→'reserved'`, 그 외 → `'unknown'` + `statusRaw` 보존(배지 "알 수 없음 · raw", 중립색) | 015 |
| resourceType / resourceKind | `resourceType` | 값 있으면 `'openstack'`(아이콘) + `resourceKind = 원문`, null → null | 015 |
| resourceName / resourceId / alias / portGroup / macAddress / description | | null·'' → null("-") | 015 |
| portGroupId | — | 계약 없음 → null | 015 |
| creator / updater / createdAt / updatedAt | | 005 규칙 | |

## 5. Mutation·캐시 갱신

| 훅 | 요청 | 성공 시 갱신 | 토스트(025 meta) |
|---|---|---|---|
| `useCreateSubnet()` | `POST /network/subnets` | `setQueryData(detail(id))`, invalidate `subnetKeys.list('all')`·`list(zoneId)`·**`byZone(zoneId)`**(005 구역 상세 서브넷 탭), `zoneKeys.list`·`zoneKeys.detail(zoneId)`(구역 `subnetCount` 변경) | 성공 "서브넷이 생성되었습니다." / 실패 "서브넷 생성에 실패했습니다. 다시 시도해주세요." |
| `useUpdateSubnet(id)` | `PUT /network/subnets/{id}` | `setQueryData(detail(id))`, invalidate `list('all')`·`list(zoneId)`·`byZone(zoneId)`·`histories(id)` | "서브넷이 수정되었습니다." / "서브넷 수정에 실패했습니다…" |
| `useDeleteSubnet()` | `DELETE /network/subnets/{id}` | remove `detail(id)`·`histories(id)`·`ipKeys.bySubnet(id)`, invalidate `list('all')`·`list(zoneId)`·`byZone(zoneId)`·`zoneKeys.list`·`zoneKeys.detail(zoneId)` | "서브넷이 삭제되었습니다." / "서브넷 삭제에 실패했습니다…" |

- `zoneKeys`·`zoneKeys.detail`은 005 feature의 key지만 **invalidate는 QueryClient 수준**(문자열 key 리터럴 `['network-zones', ...]`을 subnetQueries에 상수로 복제 — feature import 없이 갱신). 상수 주석에 005 key와의 동기화 의무를 남긴다.
- 성공 토스트는 API 성공 직후(025 규칙) — 재조회 실패는 각 화면의 조회 오류 표시가 담당한다.
- 실패 시 모달·다이얼로그·입력 유지, 요청 중 `isPending` 가드 + AlertDialog `onClickConfirm` `return false`.
- 삭제 성공 후: 목록은 선택 해제(재조회 결과에 없으면 패널 닫힘)·마지막 페이지 보정(`pageIndex > lastPage`면 lastPage, 005 `NetworkZoneTable`과 동일하게 SubnetTable에 파생 보정), 상세는 목록으로 이동. **IP 해제·삭제 요청 없음.**

## 6. 오류 분류·화면 상태

`classifySubnetError`: 404 not-found("존재하지 않는 서브넷입니다.") / 403 forbidden("권한이 없어 조회할 수 없습니다.") / 0 network / MappingError contract / 그 외 server(4xx message 그대로, 5xx 기본 "서브넷을 불러오지 못했습니다."). IP 탭은 `ipErrorMessage`(기본 "IP 주소를 불러오지 못했습니다.").

| 화면 | loading | empty | search-empty | error | not-found | forbidden |
|---|---|---|---|---|---|---|
| 목록 Table | isLoading | "등록된 서브넷이 없습니다." | "검색 결과가 없습니다." | isError+message(이전 행 미표시) | — | 권한 문구 |
| 구역 필터·모달 Select | isLoading | 옵션 없음 | — | isError(비활성+문구) | — | — |
| 상세 페이지 | 로딩 문구 | — | — | 오류+재시도 | 미존재+목록 링크 | 권한+목록 링크 |
| IP 탭·이력 탭 Table | isLoading | "등록된 IP 주소가 없습니다." / "행위 이력이 없습니다." | 검색 없음 | isError+message | (페이지 선처리) | 권한 문구 |

## 7. 선택·행 이벤트

- 목록 행 클릭 = 단일 선택(rowSelection). 네트워크 구역 링크 셀은 `data-skip-row-click`으로 행 선택과 분리(Phase 1 유지) → `/network/zone/{zoneId}` 이동.
- 재조회·구역 필터·검색으로 선택 행이 결과에 없으면 `rowSelection={}`.
- IP 탭 다중 선택: 페이지 이동 시 유지(id 기반), 검색·새로고침·서브넷 변경 시 초기화. 작업 버튼은 비활성(007 범위).

## 8. DIFF 주석 위치 매트릭스

| DIFF | 코드 위치 |
|---|---|
| 001 | `subnetApi.ts` 헤더, 페이지 2종, `model/fixtures.ts` 헤더 |
| 002 | `subnetQueries.ts SUBNET_ID_PATTERN`, `SubnetDetailPage.tsx` |
| 003·019 | `subnetMapper.ts` |
| 004 | `subnetQueries.ts subnetKeys.list`, `useSubnetQueries.ts`, `SubnetPage.tsx` |
| 005 | `SubnetPage.tsx`·`SubnetDetailPage.tsx`(옵션 주입), `SubnetToolbar.tsx`·`SubnetFormModal.tsx`(zones 로딩·오류 props) |
| 006 | `SubnetTable.tsx` |
| 007 | `SubnetPage.tsx` 새로고침, `SubnetToolbar.tsx isRefreshing` |
| 008·018 | `SubnetBottomPanel.tsx` |
| 009·010·013 | `SubnetFormModal.tsx`, `useSubnetMutations.ts`, `subnetMapper.ts toSubnetRequest` |
| 011 | `SubnetDeleteDialog.tsx`, `useSubnetMutations.ts useDeleteSubnet` |
| 012 | `useSubnetMutations.ts` |
| 014 | `ip-address/api/ipAddressApi.ts`, `useIpAddressQueries.ts`, `SubnetDetailPage.tsx` |
| 015 | `ip-address/api/ipAddressMapper.ts`, `types/ipAddress.ts`, `IpStatusBadge.tsx` |
| 016 | `ip-address/components/SubnetIpAddressToolbar.tsx` |
| 017 | `shared/components/HistoryTable.tsx`, `shared/api/historyMapper.ts`, `subnetApi.ts fetchSubnetHistories` |
| 020 | `subnetQueries.ts classifySubnetError`, 페이지 2종 |
| 021 | `subnetApi.ts`, `ipAddressApi.ts` 헤더 |

주석 형식: `// SUBNET-API-UI-DIFF-0NN: <Figma/명세 요구> ↔ <Swagger 근거> → <처리·제한>`.
