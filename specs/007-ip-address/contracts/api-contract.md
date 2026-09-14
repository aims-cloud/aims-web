# API 계약: IP 주소 (Phase 2 — API 연동)

**Feature**: 007-ip-address Phase 2 | **작성일**: 2026-09-10 | **기준**: Swagger MCP(`/v3/api-docs`, 세션 시작 시 로드된 스냅샷 — `list-api-endpoints`·`get-api-endpoint-schema`) 태그 `네트워크 > IP 주소` 7 endpoint + `네트워크 > 서브넷` `list_4`(구역별 서브넷 옵션) + `네트워크 > 네트워크 구역` `list_3`(구역 옵션). 스키마 본문(`ReserveIpRequest`·`UpdateIpRequest`·`IpRow`·`HistoryRow`)과 GET 실측값은 006 Phase 2가 2026-09-09 `/v3/api-docs` 직접 재조회·ADMIN GET 실측으로 기록한 [specs/006-subnet/contracts/api-contract.md](../../006-subnet/contracts/api-contract.md) §0-2·§2와 대조해 동일함을 확인했다. | **공통**: 023 `apiClient`(Bearer 자동 주입, envelope 언래핑, GET만 인증 갱신 1회 재시도, `ApiError`), 025 공통 Mutation 토스트(`meta: mutationToast`), 006 Phase 2가 007 feature 안에 이미 만든 `features/ip-address/api/{ipAddressApi,ipAddressMapper,ipAddressQueries}.ts`·`hooks/useIpAddressQueries.ts`

> **실측 제한(2026-09-10)**: 조사 시점에 백엔드 `101.79.72.52:8080`이 연결 거부(`ECONNREFUSED`, curl·PowerShell·MCP `invoke` 모두 실패)라 **이번 회차 GET 실측·`/v3/api-docs` 직접 재조회는 수행하지 못했다**. 아래 "실측"은 전부 006 Phase 2(2026-09-09)의 기록이다. **구현 착수 직전 `/v3/api-docs`를 직접 재조회해 §0과 대조하고, 변경 요청(POST/PUT/DELETE)은 조사 목적으로 실행하지 않는다.** 인증 정보·토큰은 어디에도 기록하지 않는다.

Swagger에는 요청·응답 스키마는 있지만 **required(path/query 일부 제외)·nullable·enum(description에만)·오류 응답(200만 정의)** 이 없다.

## 0. Endpoint 목록

### 0-1. IP 주소 (태그 `네트워크 > IP 주소`) — 007 연동 대상

| # | Method | Path | operationId | summary / description | 요청 | 응답 | 실측(2026-09-09, 006) |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/v1/network/ip-addresses` | list_5 | IP 주소 목록 — **"필터: zoneId/subnetId/status(RESERVED\|ALLOCATED)/searchField(IP\|RESOURCE\|DESCRIPTION)+keyword. 조회 시 OpenStack 할당 IP를 동기화"** | query 전부 optional: `zoneId?: int64`, `subnetId?: int64`, `status?: string`, `searchField?: string`, `keyword?: string` | `ApiResponseListIpRow` | `subnetId=2` 70건(#7과 동일), `zoneId=3&status=RESERVED` 12건(subnet 3). 정렬·페이지·전체 건수 파라미터 **없음**(전체 배열) |
| 2 | POST | `/api/v1/network/ip-addresses` | reserve | **IP 주소 예약 생성 — "단일 또는 범위(ipStart~ipEnd) 예약. 예약 상태로 관리되며 자원에 즉시 할당되지 않음"** | body(required) `ReserveIpRequest{subnetId, ipStart, ipEnd, description}` | `ApiResponseInteger` | 미실행(변경) |
| 3 | GET | `/api/v1/network/ip-addresses/{ipId}` | get_5 | IP 주소 상세 | path `ipId` int64(required) | `ApiResponseIpRow` | 미실측(006 범위 외). 서브넷 `get_4` 선례: 미존재 404 `{success:false,message}`, 비숫자 403 빈 body |
| 4 | PUT | `/api/v1/network/ip-addresses/{ipId}` | update_5 | **IP 주소 편집 (설명)** | path `ipId`, body(required) `UpdateIpRequest{description}` | `ApiResponseIpRow` | 미실행(변경) |
| 5 | DELETE | `/api/v1/network/ip-addresses/{ipId}` | delete_5 | IP 주소 삭제 | path `ipId` | `ApiResponseVoid` | 미실행(변경). **다중 삭제 endpoint 없음** |
| 6 | GET | `/api/v1/network/ip-addresses/histories` | histories_2 | **IP 주소 행위 이력 (서브넷 단위)** | query `subnetId: int64` **required** | `ApiResponseListHistoryRow` | 200 빈 배열(subnet 2). **IP 단위(ipId) 파라미터 없음** |
| 7 | GET | `/api/v1/network/ip-addresses/by-subnet/{subnetId}` | listBySubnet | 서브넷의 IP 목록 (하위 탭) — "해당 서브넷만 동기화 후 반환" | path `subnetId` | `ApiResponseListIpRow` | 200 70건. 006 Phase 2에서 `useSubnetIpsQuery`로 연동 완료(서브넷 상세·하단 패널 IP 탭) — 007 목록 화면은 사용하지 않는다 |

### 0-2. 구역 → 서브넷 종속 선택 (기존 연동 재사용)

| # | Method | Path | operationId | 용도 | 기존 훅 |
|---|---|---|---|---|---|
| 8 | GET | `/api/v1/network/zones` | list_3 | 구역 필터·생성 모달 구역 Select 옵션(`ZoneSummary.id`·`name`) — 파라미터 없음, 전체 목록 | 005 `useNetworkZonesQuery()` (`zoneKeys.list`) |
| 9 | GET | `/api/v1/network/subnets?zoneId=` | list_4 | 선택 구역의 서브넷 옵션(`SubnetSummary.id`·`cidr`) — "zoneId로 구역별 필터 가능", 실측 `zoneId=3` 2건 / `zoneId=2` 빈 배열, 알 수 없는 파라미터 무시 | 006 `useSubnetsQuery(zoneFilter)` (`subnetKeys.list(zoneId)`) — 응답 `zoneId` 교차 필터 포함 |

### 0-3. 존재하지 않는 계약

- IP 목록 **정렬·페이지·전체 건수** 파라미터: 없음(전체 배열). 서버 검색은 `searchField`+`keyword`만.
- **IP 단위 행위 이력**: 없음 — `histories_2`는 `subnetId` 단위. `HistoryRow`에 IP를 식별하는 필드(ipId·ipAddress)가 없다.
- **다중 삭제**·**항목별 결과 응답**: 없음 — 단건 `DELETE /{ipId}`만.
- 오류 응답 스키마: 전 endpoint 200만 정의. 400/409(형식·중복·서브넷 범위 밖·예약 불가 주소), 할당 IP 삭제 거부의 status·message 형태 **미기재**.
- `ReserveIpRequest` required·단일 예약 시 `ipEnd` 처리·범위 포함 여부·최대 개수·부분 성공·`ApiResponseInteger` 의미: **미기재**(§4).
- IP 버전(IPv6)·주소 정규화·중복 정책·상태별 편집·삭제 제한: 미기재(§4).

### 0-4. 혼동 금지 — 이름이 비슷한 다른 자원 (006 DIFF-021 승계)

| Path / 스키마 | 태그 | 정체 | 이번 범위 |
|---|---|---|---|
| `GET/POST /api/v1/ips`(listIpAllocations·allocateIp, `IpAllocation.status AVAILABLE\|ALLOCATED\|RESERVED`), `DELETE /api/v1/ips/{ipId}`(releaseIp), `/api/v1/ips/subnets`(mdcId) | IP 관리 | 별도 IP 관리 모듈(할당·해제) | **무관** — 007 IP 주소 화면에 사용 금지. `releaseIp`를 IP 레코드 삭제 대체로 쓰지 않는다 |
| `GET /api/v1/topology/ports/{id}`(getPortDetail — "외부 게이트웨이 포트 상세: 외부 IP/상태/MAC") | 토폴로지 > 통합 토폴로지 | OpenStack 포트 상세 | 무관 — 포트·Floating IP 자원 |
| `/api/v1/monitoring/.../traces/ports`, `portal-logs` | 관측 | 트레이스 포트·포털 로그 | 무관(이름만 유사) |
| 2026-09-08 이전 스냅샷의 `/api/v1/network/ips`(listIps)·`/network/ips/{portId}`(getIpDetail, 포트 단위)·`/network/subnets/{id}/ips` | 서브넷/IP주소(구 태그) | **갱신본에서 제거된 구 endpoint** — 현재 문서에 없음 | 사용 금지(로컬에 남은 구 `api-docs` 사본과 혼동 주의) |

## 1. IP 주소 스키마

```ts
// IpRow — list_5 / listBySubnet 항목 = get_5 · update_5 응답 (전 필드 optional, required·nullable 미기재)
interface IpRow {
  id?: number; zoneId?: number; zoneName?: string; subnetId?: number; cidr?: string
  ipAddress?: string
  status?: string                // description enum: RESERVED | ALLOCATED (실측 둘 다 확인). 그 외 값 가능성은 미기재
  resourceType?: string | null   // 실측: 'INSTANCE' | 'network:router_interface' | 'network:distributed' | null(RESERVED) — OpenStack 포트 device_owner 계열 원문
  resourceId?: string | null     // UUID | null
  resourceName?: string | null   // 'ckc_test' | null
  alias?: string | null          // 실측 70건 전부 null — 생성·편집 요청에 없음(서버 전용)
  portGroup?: string | null      // 'internal' | null — 의미(포트 그룹 이름? 네트워크 이름?) 미기재. portGroupId 필드 없음
  macAddress?: string | null     // 'fa:16:3e:…' | null(RESERVED) — 동기화된 OpenStack 포트의 MAC
  description?: string | null    // ALLOCATED 70건 null, RESERVED 'DB 예약'
  createdBy?: string; updatedBy?: string   // 'openstack-sync'(동기화 행) | 'admin@aims.cloud'(예약 행)
  createdAt?: string; updatedAt?: string   // ISO-8601 UTC 'Z'
}

// ReserveIpRequest — 예약 생성(단일·범위 공용). required 미기재
interface ReserveIpRequest {
  subnetId?: number      // int64. 구역(zoneId)은 요청에 없음 — 서브넷이 구역을 결정
  ipStart?: string       // 시작 주소(단일이면 그 주소)
  ipEnd?: string         // 끝 주소. 단일 예약 시 생략 가능한지·ipStart와 동일값을 보내야 하는지 미기재(§4)
  description?: string
}
// 응답 ApiResponseInteger — data: number. 생성 건수인지 생성된 id인지 미기재(§4)

// UpdateIpRequest — 편집(설명만)
interface UpdateIpRequest { description?: string }
```

## 2. 행위 이력 스키마 (공용 `HistoryRow`, 005·006과 동일)

```ts
interface HistoryRow { id?: number; performedBy?: string; clientIp?: string; target?: string; action?: string; result?: string; detail?: string; startedAt?: string; completedAt?: string }
// 005 실측: {performedBy:'admin@aims.cloud', clientIp:'0:0:0:0:0:0:0:1', target:'ZONE', action:'CREATE', result:'SUCCESS', detail:'네트워크 구역(...)이/가 생성 되었습니다.', ...}
// 006 실측: subnets/{id}/histories → target 'SUBNET'. ip-addresses/histories?subnetId=2 → 빈 배열(IP 대상 target 값 미확인)
```

`shared/api/historyMapper.ts`의 `HistoryResponse`·`mapHistories`가 이미 이 스키마를 처리한다(006 DIFF-017 승격). **IP를 식별하는 필드가 없어** 서브넷 단위 목록을 IP별로 나눌 계약이 없다.

## 3. 오류 응답 (선례 실측 — IP endpoint 자체는 미실측)

| 상황 | 응답 | 근거 |
|---|---|---|
| 미존재 id | 404 `{success:false, message}` | **2026-09-14 실측**: `GET /network/ip-addresses/999999` → 404(프런트 "존재하지 않는 IP 주소입니다."). `/73` → 200 IpRow. `histories?subnetId=3` → 200 3건(`CREATE`·`SUCCESS`, detail "IP 주소 N건이 예약 되었습니다.") |
| 비숫자 id(`abc`) | 403, body 0바이트(권한 오류와 구분 불가 → 프런트 `/^\d+$/` 사전 검증) | 005 DIFF-011·006 DIFF-002 |
| 미인증·권한 부족 | 403 빈 body → 공통 인증 계층 | 023 실측 |
| `histories_2`의 `subnetId` 누락 | required 위반 — 400 추정, 형태 미기재 | 프런트는 subnetId 없이 호출하지 않음 |
| 400/409(형식·중복·범위 밖·예약 불가), 할당 IP 삭제 거부 | **미기재·미실측**(변경 미실행). 프런트는 4xx `message`를 025 토스트로 그대로 안내, 5xx 기본 문구 | — |

## 4. IP 특화 확인 항목 (사용자 요청) — Swagger 근거와 판정

| 항목 | Swagger·실측 근거 | 판정 |
|---|---|---|
| 지원 IP 버전 | 스키마·description에 버전 언급 없음. 실측 `ipAddress`·`cidr` 전부 IPv4. Figma 입력은 4옥텟(IPv4 전용) | **판단 확정**: 이 화면은 IPv4만 입력한다(Figma 4옥텟 재현 유지). IPv6 서버 지원은 **미확정(백엔드)** — 목록에 IPv6 값이 오면 문자열 그대로 표시(mapper 관용) |
| 생성 = 예약 등록인가 실제 할당인가 | `reserve` description "예약 상태로 관리되며 자원에 즉시 할당되지 않음" = Figma 안내 배너 문구와 일치 | **확정**: 예약 레코드 등록. 할당·연결·해제는 이 API에 없고 범위 외 |
| 범위 생성 지원 | `reserve` description "단일 또는 범위(ipStart~ipEnd) 예약" | **확정**: 단일 endpoint가 범위를 지원한다 → 반복 단일 요청으로 대체하지 않는다 |
| 범위 시작/끝 포함 여부·최대 개수·부분 성공 | 미기재. 응답 `ApiResponseInteger` 1개 값 | **미확정(백엔드)**: 포함(inclusive)·상한·부분 성공 여부 확인 요청. UI는 응답 정수를 해석하지 않고 성공/실패만 안내한다 |
| 단일 예약 시 `ipEnd` | 미기재("단일 또는 범위") | **미확정(백엔드)** — 잠정: 단일은 `ipStart`만 전송(`ipEnd` 생략), 범위는 둘 다. 서버가 `ipEnd` 필수면 4xx message로 드러나며 그때 `ipEnd = ipStart`로 전환 |
| `ApiResponseInteger` 의미(건수 vs id) | 미기재 | **미확정(백엔드)**: 값에 의존하지 않음. 성공 후 목록 invalidate로 새 행 반영, 상세 자동 진입 없음 |
| 중복 IP·다른 구역/서브넷의 동일 주소 | 미기재 | **미확정(백엔드)**: 클라이언트 중복 검사 없음(Phase 1 FR-016 유지). 서버 4xx message 안내 |
| 서브넷 포함 여부·예약 불가 주소(네트워크·브로드캐스트·게이트웨이) 검증 | 미기재 | **미확정(백엔드)**: 클라이언트 검증 없음, 서버 판정 |
| 수정 가능한 필드 | `update_5` summary **"IP 주소 편집 (설명)"**, body `UpdateIpRequest{description}` | **확정**: 설명만. IP 주소·서브넷·구역은 변경 불가 → 편집 모달에서 읽기 전용 |
| 상태별 편집·삭제 제한 | 미기재 | **미확정(백엔드)**: UI는 ALLOCATED·RESERVED 모두 편집·삭제를 시도할 수 있게 두고 거부는 message 안내 |
| 할당된(ALLOCATED) IP 삭제 제한·실제 자원 영향 | 미기재. ALLOCATED 행은 `openstack-sync`가 만든 동기화 행이며 `list_5`가 매 조회 시 재동기화 | **미확정(백엔드)** + **판단 확정**: 삭제는 `DELETE /{ipId}` 1회만, 프런트가 포트 삭제·`releaseIp`·할당 해제를 대체 실행하지 않는다. 확인 문구에 "할당된 IP는 서버가 거부할 수 있고, 삭제해도 자원 할당은 해제되지 않음(다음 동기화에 다시 나타날 수 있음)"을 안내 |
| 할당 상태의 의미 | `status ALLOCATED` 행 = OpenStack 포트에 실제 부여된 IP(동기화, `resourceType`·`macAddress`·`resourceId` 존재). `RESERVED` = 예약 레코드(자원 필드 null) | **확정(실측 근거)** |
| 자원 종류 | `resourceType` 원문(`INSTANCE`, `network:router_interface`, `network:distributed`…) — enum 미기재 | 006 DIFF-015 유지: 원문 텍스트 표시 + OpenStack 아이콘 |
| MAC 주소 | `macAddress` — 동기화된 포트 MAC, RESERVED는 null | 확정: 표시만 |
| 포트 그룹 | `portGroup` 문자열('internal') — 이름인지 네트워크인지 미기재, `portGroupId` 없음 | **미확정(백엔드)**: 원문 표시, "(ID)" 병기는 값 없음("-" 아님, 이름만) |
| 상태 필터 값 | description `status(RESERVED\|ALLOCATED)` | 확정: 옵션 전체/할당됨(`ALLOCATED`)/예약됨(`RESERVED`) |
| 검색 계약 | `searchField(IP\|RESOURCE\|DESCRIPTION)+keyword` | 확정: 서버 검색 3종. 정렬·페이지 없음 → 클라이언트 |
| 조회 부작용 | `list_5` "조회 시 OpenStack 할당 IP를 동기화"(전체), `listBySubnet` "해당 서브넷만 동기화" | **판단 확정**: 목록 자동 재조회 전면 금지(`staleTime: Infinity`, focus/reconnect off), 필터·검색 확정과 새로고침만 요청 |

## 5. 화면 ↔ 계약 매핑

| 화면 요소 | 계약 | 비고 |
|---|---|---|
| 목록 12컬럼 | #1 `list_5` | 정렬·페이지·전체 건수 클라이언트. `portGroupId` 없음 |
| 구역 필터·모달 구역 Select | #8 `useNetworkZonesQuery` | 페이지 주입(R-02) |
| 종속 서브넷 필터·모달 서브넷 Select | #9 `useSubnetsQuery(zoneId)` | 구역 선택 시 요청 1건, 캐시 재사용 |
| 상태 필터 | #1 `status` | 서버 파라미터·query key |
| 검색 컬럼(IP 주소/할당된 자원/설명)+검색어 | #1 `searchField`+`keyword` | 확정 시점 요청 |
| 하단 패널 상세 탭 14필드 | #1 항목 재사용 | 추가 요청 없음 |
| 하단 패널 행위 이력 탭 · 상세 행위 이력 탭 | #6 `histories_2?subnetId=` | **서브넷 단위** — IP 단위 필터 계약 없음(DIFF-013) |
| 하단 패널 IP 주소 탭 | — | 내용 미정의 유지(자기 자신) |
| 상세 정보 카드 | #3 `get_5` | URL 직접 진입, 목록 캐시 initialData |
| 생성 모달(단일) | #2 `{subnetId, ipStart, description}` | 구역은 종속 선택용, 요청에 없음 |
| 생성 모달(범위) | #2 `{subnetId, ipStart, ipEnd, description}` | 끝 주소 입력 UI 신설(DIFF-008) |
| 편집 모달 | #4 `{description}` | 구역·서브넷·IP 읽기 전용 |
| 삭제 다이얼로그(다중) | #5 × N | 항목별 순차 요청·결과 집계(DIFF-011) |
