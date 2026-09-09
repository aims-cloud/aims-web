# API 계약: 서브넷 (Phase 2 — API 연동)

**Feature**: 006-subnet Phase 2 | **작성일**: 2026-09-09 | **기준**: `/v3/api-docs` 직접 재조회(2026-09-09 오후, MCP 스냅샷 아님) 태그 `네트워크 > 서브넷`(list_4·create_4·get_4·update_4·delete_4·histories_1) + `네트워크 > IP 주소`(listBySubnet·list_5·histories_2·get_5·update_5·delete_5·reserve) + `네트워크 > 네트워크 구역`(list_3, 구역 옵션) | **공통**: 023 `apiClient`(Bearer 자동 주입, envelope 언래핑, 401/403 갱신 1회, `ApiError`), 025 공통 Mutation 토스트(`meta: mutationToast`), 005 Phase 2에서 이미 만든 `features/subnet/api/{subnetApi,subnetMapper,subnetQueries}.ts`·`hooks/useSubnetQueries.ts`

Swagger에는 요청·응답 스키마는 있지만 **required·nullable·enum(일부 description에만)·오류 응답(200만 정의)** 이 없다. 아래 "실측"은 ADMIN 계정으로 **GET만** 호출한 결과다(변경 요청은 조사 목적으로 실행하지 않음). 인증 정보·토큰은 어디에도 기록하지 않는다.

## 0. Endpoint 목록

> T032 재확인(2026-09-09 구현 직전, `/v3/api-docs` 직접 조회): 아래 endpoint·파라미터·스키마 변경 없음, `SubnetRequest` required 미추가.

### 0-1. 서브넷 (태그 `네트워크 > 서브넷`)

| # | Method | Path | operationId | summary / description | 요청 | 응답 | 실측 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/v1/network/subnets` | list_4 | 서브넷 목록 — "zoneId로 구역별 필터 가능" | query `zoneId?: integer(int64)` | `ApiResponseListSubnetSummary` | 200 2건(전체) / `zoneId=3` 2건 / `zoneId=2` 빈 배열. 알 수 없는 파라미터는 무시되어 전체 반환 |
| 2 | POST | `/api/v1/network/subnets` | create_4 | 서브넷 생성 | `SubnetRequest{zoneId,cidr,gateway,description}` | `ApiResponseSubnetSummary` | 미실행(변경) |
| 3 | GET | `/api/v1/network/subnets/{subnetId}` | get_4 | 서브넷 상세 | path `subnetId` integer | `ApiResponseSubnetSummary` | 200 / `999999` 404 `{success:false,message:"서브넷을 찾을 수 없습니다: 999999"}` / `abc` **403 빈 body** |
| 4 | PUT | `/api/v1/network/subnets/{subnetId}` | update_4 | 서브넷 편집 — **"게이트웨이/설명 수정 (CIDR·구역은 불변)"** | `SubnetRequest` | `ApiResponseSubnetSummary` | 미실행(변경) |
| 5 | DELETE | `/api/v1/network/subnets/{subnetId}` | delete_4 | 서브넷 삭제 | — | `ApiResponseVoid` | 미실행(변경) |
| 6 | GET | `/api/v1/network/subnets/{subnetId}/histories` | histories_1 | 서브넷 행위 이력 | — | `ApiResponseListHistoryRow` | 200 1건(`SUBNET`·`CREATE`·`SUCCESS`) |

### 0-2. 서브넷 하위 IP 주소 (태그 `네트워크 > IP 주소`) — 006 상세 IP 탭 범위

| # | Method | Path | operationId | summary / description | 요청 | 응답 | 실측 |
|---|---|---|---|---|---|---|---|
| 7 | GET | `/api/v1/network/ip-addresses/by-subnet/{subnetId}` | listBySubnet | "서브넷의 IP 목록 (하위 탭)" — "해당 서브넷만 동기화 후 반환" | path `subnetId` | `ApiResponseListIpRow` | 200 70건(subnet 2, 전부 `ALLOCATED`, `openstack-sync` 생성) |
| 8 | GET | `/api/v1/network/ip-addresses` | list_5 | IP 주소 목록 — "필터: zoneId/subnetId/status(RESERVED\|ALLOCATED)/searchField(IP\|RESOURCE\|DESCRIPTION)+keyword. 조회 시 OpenStack 할당 IP를 동기화" | query 전부 optional | `ApiResponseListIpRow` | `subnetId=2` 70건(#7과 동일 결과), `zoneId=3&status=RESERVED` 12건(subnet 3) |
| 9 | GET | `/api/v1/network/ip-addresses/histories` | histories_2 | IP 주소 행위 이력(서브넷 단위) | query `subnetId` **required** | `ApiResponseListHistoryRow` | 200 빈 배열(subnet 2) |
| — | GET/PUT/DELETE | `/api/v1/network/ip-addresses/{ipId}`, POST `/api/v1/network/ip-addresses`(reserve, `ReserveIpRequest{subnetId,ipStart,ipEnd,description}` → `ApiResponseInteger`) | get_5·update_5(`UpdateIpRequest{description}`)·delete_5·reserve | IP 상세·설명 편집·삭제·예약 생성 | | | **007 범위** — 006에서는 연동하지 않음(§5) |

### 0-3. 구역 옵션 (태그 `네트워크 > 네트워크 구역`)

| # | Method | Path | operationId | 용도 | 실측 |
|---|---|---|---|---|---|
| 10 | GET | `/api/v1/network/zones` | list_3 | 목록 툴바 구역 필터·생성 모달 구역 Select 옵션(`ZoneSummary.id`·`name`) | 200 3건 — 005 Phase 2 `useNetworkZonesQuery`로 이미 연동 |

### 0-4. 존재하지 않는 계약

- 서브넷 목록 검색·정렬·페이지·전체 건수 파라미터: 없음(`zoneId` 필터만). IP 목록만 `status`·`searchField+keyword` 서버 검색이 있다.
- 오류 응답 스키마: 전 endpoint 200만 정의. 400/409(CIDR 형식·중복·겹침, 게이트웨이 범위)와 하위 IP 보유 서브넷 삭제 거부의 status·message 형태 **미기재**.
- IP 버전·prefix 허용 범위·정규화·중복 정책·게이트웨이 필수 여부: Swagger에 서술 없음(§4).

### 0-5. 혼동 금지 — 이름이 비슷한 다른 자원

| Path / 스키마 | 태그 | 정체 | 이번 범위 |
|---|---|---|---|
| `/api/v1/ips/subnets`(listSubnets, `mdcId`), `/api/v1/ips`(IpAllocation `status enum AVAILABLE\|ALLOCATED\|RESERVED`, allocateIp/releaseIp) | IP 관리 | 별도 IP 관리 모듈(mdcId 기반) | **무관** — 006 서브넷·IP 탭에 사용하지 않는다 |
| `/api/v1/network/vpcs/{vpcName}/subnets`(AddSubnetRequest{connectionName, reqInfo{name, ipv4Cidr}}), DELETE `.../subnets/{subnetName}` | 네트워크 | Tumblebug VPC 서브넷(멀티클라우드) | 무관 |
| `SubnetDetail{id,name,cidr,ipVersion,gatewayIp,enableDhcp,portCount}` | 통합 토폴로지 | OpenStack 서브넷(토폴로지 상세) | 무관 |
| `IpAllocation.status` enum | IP 관리 | `AVAILABLE`은 IP 관리 모듈 값 — 006/007의 `IpRow.status`(RESERVED\|ALLOCATED)와 다른 자원 | 혼용 금지 |

## 1. 서브넷 스키마

```ts
// SubnetRequest — 생성·편집 공용 (required 미기재)
interface SubnetRequest {
  zoneId?: number        // int64. 편집 시 서버가 "구역 불변"으로 무시/거부하는지 미기재
  cidr?: string          // 편집 시 "CIDR 불변"
  gateway?: string       // 필수 여부 미기재. 실측 2건 모두 값 있음
  description?: string
}
// SubnetSummary — 목록 항목 = 상세 = 생성/편집 응답 (전 필드 optional)
interface SubnetSummary {
  id?: number; zoneId?: number; zoneName?: string
  cidr?: string                 // "10.0.0.0/24" (IPv4 실측만)
  ipRangeFirst?: string; ipRangeLast?: string   // "10.0.0.1" / "10.0.0.254" — 서버 계산
  totalHosts?: number           // int64. /24 → 254 (네트워크·브로드캐스트 제외, 서버 계산)
  usedCount?: number            // int64. 70 (= by-subnet IP 70건과 일치)
  usagePercent?: number         // double. 27.56 = 70/254×100 (서버 계산, 소수 2자리)
  gateway?: string; description?: string
  createdBy?: string; updatedBy?: string
  createdAt?: string; updatedAt?: string        // ISO-8601 UTC 'Z'
}
```

실측 값(subnet 2·3): `cidr 10.0.0.0/24 / 172.20.0.0/24`, `totalHosts 254`, `usedCount 70 / 12`, `usagePercent 27.56 / 4.72`, `gateway 10.0.0.1 / 172.20.0.1`, description 문자열, ISO UTC 일시.

## 2. IP 주소 스키마 (상세 IP 탭 조회용)

```ts
// IpRow — listBySubnet / list_5 항목 (전 필드 optional)
interface IpRow {
  id?: number; zoneId?: number; zoneName?: string; subnetId?: number; cidr?: string
  ipAddress?: string
  status?: string          // description enum: RESERVED | ALLOCATED (실측 둘 다 확인)
  resourceType?: string | null   // 실측: 'INSTANCE' | 'network:router_interface' | 'network:distributed' | null(RESERVED)
  resourceId?: string | null     // UUID | null
  resourceName?: string | null   // 'ckc_test' | null
  alias?: string | null          // 실측 70건 전부 null
  portGroup?: string | null      // 'internal' | null
  macAddress?: string | null     // 'fa:16:3e:…' | null(RESERVED)
  description?: string | null    // ALLOCATED 70건 null, RESERVED 'DB 예약'
  createdBy?: string; updatedBy?: string   // 'openstack-sync'(동기화) | 'admin@aims.cloud'
  createdAt?: string; updatedAt?: string
}
```

## 3. 오류 응답 (실측)

| 상황 | 응답 |
|---|---|
| 미존재 subnetId | 404 `{success:false, message:"서브넷을 찾을 수 없습니다: {id}"}` |
| 비숫자 subnetId(`abc`) | 403, body 0바이트(권한 오류와 구분 불가 → 프런트 `/^\d+$/` 사전 검증, 005 DIFF-011 준용) |
| 미인증 | 403 빈 body → 공통 인증 계층 |
| 400/409(형식·중복·겹침·게이트웨이), 삭제 거부 | **미기재·미실측**(변경 미실행). 프런트는 4xx `message`를 토스트로 그대로 안내(025), 5xx 기본 문구 |

## 4. 서브넷 특화 확인 항목 (사용자 요청) — Swagger·실측 근거와 판정

| 항목 | Swagger·실측 근거 | 판정 |
|---|---|---|
| 지원 IP 버전 | 스키마·description에 버전 언급 없음. 실측 CIDR 전부 IPv4. 다른 자원(`SubnetDetail.ipVersion`)은 토폴로지용 | **미확정(백엔드)** — UI는 형식 검증을 서버에 맡기고 IPv4/IPv6 모두 입력 허용 |
| CIDR 형식·허용 prefix | 미기재. 실측 `/24`만 | **미확정(백엔드)** — 클라이언트 형식 검증 없음 유지(FR-017), 서버 4xx message 안내 |
| 네트워크 주소 정규화(예 `10.0.0.5/24` 입력 시) | 미기재 | **미확정(백엔드)** — 입력값 그대로 전송, 응답 `cidr`을 표시(서버가 정규화하면 응답값이 기준) |
| 중복·겹치는 CIDR 허용 범위 | 미기재 | **미확정(백엔드)** — 서버 거부 message 안내만 |
| 게이트웨이 필수/선택 | `SubnetRequest.gateway` required 미기재. Figma 생성 모달은 필수 표시(FR-016) | **판단 확정**: Figma대로 클라이언트 필수 유지. null/생략/빈 문자열의 서버 의미는 미확정 → 폼은 항상 값 전송 |
| 게이트웨이 null·생략·빈 문자열 의미 | 미기재. 실측 응답 모두 문자열 | **미확정(백엔드)** — 응답 mapper는 null·''·생략을 모두 "-"로 관용 |
| CIDR·구역·게이트웨이 수정 가능 여부 | `update_4` description **"게이트웨이/설명 수정 (CIDR·구역은 불변)"** | **판단 확정**: 편집 모달에서 구역 Select·CIDR 입력을 **읽기 전용(비활성)** 으로 두고 게이트웨이·설명만 편집. 요청은 `SubnetRequest` 4필드 전체를 현재값으로 전송(전체 교체·유실 방지) |
| IP 할당·하위 자원 보유 서브넷 삭제 정책 | 미기재 | **미확정(백엔드)** — 삭제 확인 문구에 "할당된 IP는 함께 삭제되지 않으며 서버가 거부할 수 있음" 안내. 프런트는 IP 해제·삭제를 임의 실행하지 않는다 |
| IP 범위·사용 수·전체 수·이용률 의미·계산 주체 | 서버 계산(실측: `totalHosts 254 = /24 − 2`, `usedCount 70 = by-subnet ALLOCATED 70건`, `usagePercent 27.56 = 70/254×100`). RESERVED가 usedCount에 포함되는지는 subnet 3(`usedCount 12`, RESERVED 12건, ALLOCATED 0)으로 볼 때 **포함됨** | **판단 확정**: 전부 서버 값 사용. 클라이언트 CIDR 계산 금지. 표시 백분율은 `floor(usagePercent)`(005 DIFF-006 규칙) |

## 5. 화면 ↔ 계약 매핑

| 화면 요소 | 계약 | 비고 |
|---|---|---|
| 목록 8컬럼·구역 필터 | #1 `listSubnets(zoneId?)` | 구역 필터 = 서버 `zoneId` 파라미터(query key에 포함). 검색·정렬·페이지는 클라이언트 |
| 구역 필터·생성 모달 구역 옵션 | #10 `useNetworkZonesQuery` (005) | 페이지가 옵션 주입(R-02 유지) |
| 하단 패널 상세 탭 10항목 | #1 항목 재사용(추가 요청 없음) | 생성자·수정자 = `createdBy/updatedBy` |
| 상세 정보 카드 | #3 | URL 직접 진입, 목록 캐시 initialData |
| 생성 모달 | #2 | 4필드 전송, 형식 검증은 서버 |
| 수정 모달 | #4 | 구역·CIDR 읽기 전용, 게이트웨이·설명만 |
| 삭제 다이얼로그 | #5 | 연쇄 삭제 없음 |
| 상세 IP 주소 탭 | #7 `listBySubnet` | 검색 컬럼(IP/설명)·정렬·페이지는 클라이언트(전체 배열). 서버 `searchField`는 #8 전용이라 미사용 |
| 하단 패널·상세 행위 이력 탭 | #6 | 005 `ZoneHistoryTable` 임시 표 재사용 |
| IP 탭 툴바 생성·편집·삭제·내보내기 | #— (007 범위) | 비활성 유지 |
