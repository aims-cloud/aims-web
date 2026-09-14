# Query·Mutation·Mapper 계약: IP 주소 (Phase 2 — API 연동)

**Feature**: 007-ip-address Phase 2 | **작성일**: 2026-09-10 | **기준**: contracts/api-contract.md, api-ui-differences.md(DIFF-001~022), spec Clarifications 2026-09-10(Q1~Q5), 006 Phase 2가 만든 `features/ip-address/api·hooks`(기존), 005 `useNetworkZonesQuery`, 006 `useSubnetsQuery`, 025 공통 Mutation 토스트

## 1. 모듈 경계 (feature 간 import 금지 — R-02 유지)

```text
features/ip-address/                       # IP 도메인 소유
├── api/ipAddressApi.ts          [확장] fetchIpsBySubnet 기존 + fetchIps(params) · fetchIp(id) · reserveIp(body) · updateIp(id, body) · deleteIp(id) · fetchIpHistories(subnetId). DTO IpRowResponse(기존)·ReserveIpRequest·UpdateIpRequest
├── api/ipAddressMapper.ts       [확장] mapIpRows 기존 + mapIpRow(raw) · toReserveIpRequest(input) · mapIpHistories(raw)
├── api/ipAddressQueries.ts      [확장] ipKeys{all, bySubnet(기존), list(params), detail(id), histories(subnetId)} · IP_ID_PATTERN · classifyIpError · ipErrorMessage(확장) · RELATED_CACHE_KEYS
├── hooks/useIpAddressQueries.ts [확장] useSubnetIpsQuery 기존 + useIpsQuery(params) · useIpQuery(id) · useIpHistoriesQuery(subnetId, enabled)
└── hooks/useIpAddressMutations.ts [신규] useReserveIp · useUpdateIp(id) · useDeleteIps
pages/network/IpAddressPage.tsx · IpAddressDetailPage.tsx   # 세 feature 훅을 조합(pages 계층). 구역 옵션 005, 서브넷 옵션 006 훅
```

- 컴포넌트·페이지는 훅만 사용하고 `apiClient`·토큰을 다루지 않는다.
- `features/ip-address` ↔ `features/network-zone` ↔ `features/subnet` 사이 import 없음. 서브넷 캐시 invalidate는 key 리터럴(`RELATED_CACHE_KEYS`).
- 006이 사용 중인 `useSubnetIpsQuery`·`ipKeys.bySubnet`·`mapIpRows`·`fetchIpsBySubnet` 시그니처는 바꾸지 않는다.

## 2. Query Key

```ts
export const ipKeys = {
  all: ['ip-addresses'] as const,
  bySubnet: (subnetId: string) => ['ip-addresses', 'by-subnet', subnetId] as const,   // 006 IP 탭(기존)
  list: (params: IpListParams) => ['ip-addresses', 'list', params] as const,         // 007 목록 — 서버 파라미터만(값 없는 키 미포함)
  detail: (ipId: string) => ['ip-addresses', 'detail', ipId] as const,
  histories: (subnetId: string) => ['ip-addresses', 'histories', subnetId] as const,  // 서브넷 단위(DIFF-016)
}
export const RELATED_CACHE_KEYS = {
  subnets: ['subnets'] as const,   // 006 subnetKeys.all — 목록·상세·byZone(usedCount에 RESERVED 포함). 006 subnetQueries.ts와 동기화
}
```

- **key에 넣는 조건 = 서버가 받는 조건만**(`zoneId`·`subnetId`·`status`·`searchField`·`keyword`). 정렬·페이지는 서버 파라미터가 없어 key에 넣지 않는다(넣으면 동일 응답 중복 캐시 + 페이지마다 `list_5` 재호출 = OpenStack 재동기화). 서버가 조건을 받게 되면 추가한다.
- "전체" = 해당 키 생략. `keyword` trim이 비면 `searchField`도 함께 생략.
- 서버/클라이언트 페이지네이션 중복 없음: 서버는 전체 배열 → 클라이언트 페이지만. 검색은 서버가 전체 집합을 대상으로 하므로 "현재 페이지만 검색" 문제가 없다.
- `list({subnetId})`와 `bySubnet(subnetId)`는 다른 endpoint(`list_5` vs `listBySubnet`)·다른 key. 변경 시 `ipKeys.all`로 함께 invalidate.

## 3. 조회 훅

| 훅 | key | fetch → map | enabled | 옵션 | 사용처 |
|---|---|---|---|---|---|
| `useNetworkZonesQuery()` (005) | `zoneKeys.list` | 전체 구역(페이지 없음) | 항상 | 005 COMMON | 툴바 구역 필터·모달 구역 Select(페이지 주입, DIFF-008) |
| `useSubnetsQuery(zoneId \| null)` (006) | `subnetKeys.list(zoneId)` | `GET /network/subnets?zoneId=` 전체(페이지 없음) + 응답 zoneId 교차 필터 | 페이지가 `zoneId !== null`일 때만 호출(훅 자체는 null=전체 조회이므로 **null이면 호출하지 않도록 페이지가 조건부 사용** — `useSubnetsQuery(zoneId ?? SKIP)` 대신 `enabled` 옵션이 없으므로 `zoneId === null`이면 `subnetOptions = null`로 두고 훅 결과를 무시하지 않도록 **006 훅에 `enabled` 인자를 추가하지 않고** 페이지에서 `zoneId`가 null이면 `useSubnetsQuery`를 `'__none__'`로 호출하지 않는다 → 결정: 006 `useSubnetsQuery(zoneFilter, enabled = true)`에 선택적 `enabled` 인자 1개 추가(기본값 유지, 006 호출부 무변경, 최소 변경) | 006 COMMON | 툴바 종속 서브넷 필터·모달 서브넷 Select. 구역별 key 분리로 **이전 구역의 늦은 응답이 현재 선택지를 덮어쓰지 않는다**(자기 key에만 저장) + key 전환 시 AbortSignal |
| `useIpsQuery(params)` | `ipKeys.list(params)` | `fetchIps(params)` → `mapIpRows` → 페이지에서 zoneId/subnetId/status 교차 필터 | 항상 | `staleTime: Infinity`, `refetchOnMount: false`, focus/reconnect off, `retry: shouldRetry` | 목록 페이지(표·하단 패널 상세 탭은 같은 데이터 `find`) |
| `useIpQuery(ipId)` | `ipKeys.detail(id)` | `fetchIp` → `mapIpRow` | `IP_ID_PATTERN` | `initialData` = `['ip-addresses','list']`·`['ip-addresses','by-subnet']` 캐시에서 `find`, `staleTime 0` | 상세 페이지 |
| `useIpHistoriesQuery(subnetId, enabled)` | `ipKeys.histories(subnetId)` | `fetchIpHistories` → `mapIpHistories` | 패턴 + 탭 활성 | COMMON(자동 재조회 없음) | 상세 행위 이력 탭(항상 활성), 하단 패널 행위 이력 탭(활성 시) |
| `useSubnetIpsQuery` (기존) | `bySubnet` | 변경 없음 | | | 006 서브넷 화면 |

공통 옵션: `retry: shouldRetry`(401/403/404·MappingError 미재시도, 그 외 1회), `refetchOnWindowFocus:false`, `refetchOnReconnect:false`, polling 없음.

## 4. Mapper

### IpRow → IpAddressViewModel (`mapIpRows` 기존 규칙 유지, `mapIpRow` 단건 추가)

006 DIFF-015 규칙 그대로(006 api-query-contract §4). 추가 없음. `portGroupId=null`, `creator=createdBy` 원문.

### 폼 → ReserveIpRequest (`toReserveIpRequest`)

```ts
type ReserveIpInput = { subnetId: string; description: string } &
  ({ kind: 'single'; ipStart: string } | { kind: 'range'; ipStart: string; ipEnd: string })
// single → { subnetId: Number(subnetId), ipStart, description }               // ipEnd 생략(잠정, §E)
// range  → { subnetId: Number(subnetId), ipStart, ipEnd, description }
```
- 주소 문자열 = 옥텟 4개 `join('.')`(trim). 클라이언트 검증 = 존재 검증만(8옥텟). 순서·상한·포함·중복·범위 밖은 서버 판정(Q5=A, DIFF-010·014). **범위를 IP 배열로 전개하지 않는다.**
- `zoneId`는 요청에 넣지 않는다(계약에 없음).

### 폼 → UpdateIpRequest

`{ description }`만. 부분 갱신 요청이라 전체 교체 유실 문제 없음(DIFF-011).

### HistoryResponse → ActivityLogViewModel (`mapIpHistories`)

| ViewModel | DTO | 규칙 |
|---|---|---|
| id | `id` | `String(정수)`, 아니면 MappingError |
| ipAddressId | — | `''`(서브넷 단위 응답, 미사용) |
| user / accessIp / action / content / result | `performedBy` / `clientIp` / `action` / `detail` / `result` | 문자열 원문, 없음 → null(user·action은 `''`) |
| description | — | null("-") — 대응 필드 없음(DIFF-016) |
| startedAt / finishedAt | `startedAt` / `completedAt` | shared `formatHistoryDateTime` |

## 5. Mutation·캐시 갱신

| 훅 | 요청 | 동시성·재시도 | 성공 시 갱신 | 토스트(025 meta) |
|---|---|---|---|---|
| `useReserveIp()` | `POST /network/ip-addresses` 1회 | 없음(mutation 기본 retry 0) | invalidate `ipKeys.all`(목록 전 조건·bySubnet·detail) + `RELATED_CACHE_KEYS.subnets`(usedCount) | 성공 "IP 주소가 예약되었습니다."(단일·범위 동일 — 응답 정수 미해석) / 실패 "IP 주소 생성에 실패했습니다. 다시 시도해주세요." |
| `useUpdateIp(id)` | `PUT /network/ip-addresses/{id}` `{description}` | 없음 | `setQueryData(detail(id))` + invalidate `ipKeys.all` | "IP 주소가 수정되었습니다." / "IP 주소 수정에 실패했습니다…" |
| `useDeleteIps()` | `DELETE /network/ip-addresses/{id}` × N **순차(동시 1건)**, 첫 실패에서 중단하지 않음 | 자동 재시도 없음 — 실패 건은 다이얼로그에 남겨 사용자가 재시도 | 성공 건 `removeQueries(detail(id))`, 1건 이상 성공 시 invalidate `ipKeys.all` + `RELATED_CACHE_KEYS.subnets` | `success(result)`: 전부 성공 → "IP 주소가 삭제되었습니다."(1건) / "IP 주소 N건이 삭제되었습니다."; 일부 실패 → `{status:'issue', message:'IP 주소 N건 중 M건 삭제에 실패했습니다. {첫 실패 message}'}`; 전부 실패 → reject → failure "IP 주소 삭제에 실패했습니다…"(서버 message 우선) |

- `meta: mutationToast(...)` opt-in. 성공 토스트는 API 성공 직후(025 규칙) — 재조회 실패는 각 화면의 조회 오류 표시가 담당하며 저장 실패로 표현하지 않는다.
- 취소(Abort)·이전 세션·401은 025가 토스트를 생략한다. 사용자 작업 1회 = 토스트 1회(항목별 토스트 없음).
- `reserve` 응답은 동기 완료(`ApiResponseInteger`) — "접수" 표현 없음.
- 실패 시 모달·다이얼로그·입력 유지, 요청 중 `isPending` 가드(모달 `buttonDisabled`·닫기 차단, AlertDialog `onClickConfirm` `return false`).
- 삭제 성공 후: 목록은 성공 건 선택 제거·작업 대상이 삭제됐으면 해제·마지막 페이지 보정(`pageIndex > lastPage`면 lastPage), 상세는 목록 이동. **할당 해제·포트 삭제·`/ips*` 요청 없음.**

## 6. 오류 분류·화면 상태

`classifyIpError`: 404 not-found("존재하지 않는 IP 주소입니다.") / 403 forbidden("권한이 없어 조회할 수 없습니다.") / 0 network / MappingError contract / 그 외 server(4xx message 그대로, 5xx 기본 "IP 주소를 불러오지 못했습니다."). 이력은 기본 "행위 이력을 불러오지 못했습니다."

| 화면 | loading | empty | search-empty | error | not-found | forbidden |
|---|---|---|---|---|---|---|
| 목록 Table | isLoading | "등록된 IP 주소가 없습니다." | "검색 결과가 없습니다."(필터·검색 조건 존재 시) | isError+message(이전 행 미표시) | — | 권한 문구 |
| 구역·서브넷 Select(툴바·모달) | isLoading | 옵션 없음("데이터가 존재하지 않습니다.") | — | isError(비활성+문구) | — | — |
| 상세 페이지 | 로딩 문구 | — | — | 오류+재시도 | 미존재+목록 링크 | 권한+목록 링크 |
| 행위 이력 Table | isLoading | "행위 이력이 없습니다." | 검색 없음 | isError+message | (페이지 선처리) | 권한 문구 |

## 7. 선택·행 이벤트

- 체크박스(다중, 편집·삭제 대상) ∥ 행 본문 클릭(작업 대상 1행, 하단 패널 조회 대상) ∥ 구역·서브넷 링크 셀(`data-skip-row-click`, 라우팅만) — 세 이벤트 독립(Phase 1 R-08c 실증 유지).
- 선택 id = `IpAddressViewModel.id`(서버 정수 문자열). IP 문자열 사용 금지.
- 헤더 전체 선택 = 현재 페이지(Q2). 페이지 이동 유지, 필터·검색 변경 초기화(Q3), 새로고침 전부 초기화. 툴바에 "현재 페이지 N건 선택" 안내.
- 삭제 다이얼로그: 첫 IP + 건수, 현재 페이지에 없는 선택 M건이 있으면 "이 중 M건은 현재 페이지에 표시되지 않습니다", 할당됨 행 포함 시 경고(Q1).

## 8. DIFF 주석 위치 매트릭스

| DIFF | 코드 위치 |
|---|---|
| 001 | `ipAddressApi.ts` 헤더, 페이지 2종, fixture 3파일 삭제 커밋 메시지 |
| 002·015 | `ipAddressQueries.ts IP_ID_PATTERN`, `useIpAddressQueries.ts useIpQuery`, `IpAddressDetailPage.tsx` |
| 003·004 | `ipAddressMapper.ts`, `model/ipDetailItems.tsx` |
| 005·007 | `ipAddressQueries.ts ipKeys.list`, `useIpAddressQueries.ts useIpsQuery`, `IpAddressPage.tsx` |
| 006 | `types/ipAddress.ts IpSearchColumn`, `IpAddressToolbar.tsx`, `ipAddressApi.ts fetchIps` |
| 008 | `IpAddressPage.tsx`·`IpAddressDetailPage.tsx`(옵션 주입), `IpAddressToolbar.tsx`·`IpAddressFormModal.tsx`(로딩·오류 props), 006 `useSubnetQueries.ts useSubnetsQuery(enabled)` |
| 009·010·014 | `IpAddressFormModal.tsx`, `ipAddressMapper.ts toReserveIpRequest`, `useIpAddressMutations.ts useReserveIp` |
| 011 | `IpAddressFormModal.tsx`(edit 잠금), `useIpAddressMutations.ts useUpdateIp` |
| 012·013 | `IpAddressDeleteDialog.tsx`, `useIpAddressMutations.ts useDeleteIps` |
| 016·017 | `ipAddressApi.ts fetchIpHistories`, `ipAddressMapper.ts mapIpHistories`, `useIpAddressQueries.ts useIpHistoriesQuery`, `IpAddressBottomPanel.tsx`, `IpAddressDetailPage.tsx` |
| 018 | `ipAddressQueries.ts classifyIpError`, 페이지 2종, `IpAddressTable.tsx`·`ActivityLogTable.tsx` |
| 019 | `IpAddressPage.tsx`(선택 규칙), `IpAddressTable.tsx`(HeaderCheckbox 범위 검증) |
| 020 | `ipAddressApi.ts` 헤더 |
| 021 | `ipAddressQueries.ts RELATED_CACHE_KEYS`, `useIpAddressMutations.ts` |
| 022 | `IpAddressTable.tsx`, `model/ipDetailItems.tsx`(주석) |

주석 형식: `// IP-ADDRESS-API-UI-DIFF-0NN: <Figma/명세 요구> ↔ <Swagger 근거> → <처리·제한>`.
