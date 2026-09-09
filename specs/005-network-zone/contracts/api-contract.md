# API 계약: 네트워크 구역 (Phase 2 — API 연동)

**Feature**: 005-network-zone Phase 2 | **작성일**: 2026-09-09 | **기준**: Swagger `/v3/api-docs` 태그 `네트워크 구역`(operationId `listZones`·`getZone`·`getZoneSubnets`·`getZoneInterfaces`) + 태그 `서브넷/IP주소`의 `listSubnets`(2026-09-09 실측) | **공통**: 023 `apiClient`(Bearer 자동 주입, envelope `{success,data,message}` 언래핑, 401/403 갱신 1회, `ApiError(status,message,{code,body})`), 025 공통 Mutation 토스트(현재 연동 대상 mutation 없음)

Swagger에는 이 태그의 **응답 스키마가 `ApiResponseListMapStringObject` / `ApiResponseMapStringObject`(키 미정의)** 로만 기재되어 있고, 파라미터(검색·정렬·페이지)·required·nullable·enum·오류 응답이 전혀 없다. 아래 필드는 전부 **실측 응답**(ADMIN 계정, 실서버 3건)에서 확인한 것이며, 실측에서 보지 못한 값(null 가능성 등)은 "미확인"으로 표기한다. 인증 정보·토큰은 어디에도 기록하지 않는다.

## 0. Endpoint 목록

> 구현 착수 재확인(2026-09-09 오전, T030): 변화 없음.
>
> **2026-09-09 오후 재확인(사용자 지적 → `/v3/api-docs` 직접 재조회, MCP 스냅샷은 오전 것)**: 백엔드 Swagger가 갱신되었다.
> 태그명 `네트워크 > 네트워크 구역`, 응답 스키마가 `ZoneSummary`/`ZoneInterface`로 확정되었고 아래 §0-5의 변경 API가 추가되었다.
> path 파라미터명 `networkId` → `zoneId`(integer). 전용 `GET /network/zones/{id}/subnets`는 **제거**되고 `GET /network/subnets?zoneId=`만 남았다.
> §0-1~§0-3의 오전 기술은 이력으로 남기고, 현재 계약은 §0-5를 기준으로 한다.

### 0-1. 네트워크 구역 태그 (4개 — 전부 GET)

| # | Method | Path | operationId | 용도 | 화면 | 실측 |
|---|---|---|---|---|---|---|
| 1 | GET | `/api/v1/network/zones` | listZones | 구역 목록(파라미터 없음) | 목록·하단 패널 | 200, 3건 |
| 2 | GET | `/api/v1/network/zones/{networkId}` | getZone | 구역 상세 | 상세 화면(URL 직접 진입) | 200 / 미존재 404 |
| 3 | GET | `/api/v1/network/zones/{networkId}/subnets` | getZoneSubnets | "상세 — 서브넷 탭" | 상세 서브넷 탭 | **403 빈 body**(ADMIN 토큰, id 2·3 모두) → 차단(백엔드), #5로 대체 |
| 4 | GET | `/api/v1/network/zones/{networkId}/interfaces` | getZoneInterfaces | "상세 — 네트워크 인터페이스 탭" | 상세 네트워크 인터페이스 탭 | 200(1건 / 빈 배열) |

### 0-2. 대체·연관 endpoint (서브넷/IP주소 태그)

| # | Method | Path | operationId | 용도 | 실측 |
|---|---|---|---|---|---|
| 5 | GET | `/api/v1/network/subnets?networkId=` | listSubnets | 서브넷 목록, description "networkId(네트워크 구역)로 필터 가능" | 200, `networkId=3` → 2건(zoneId 3만) |
| 6 | GET | `/api/v1/network/subnets/{subnetId}` | getSubnet | 서브넷 상세(006 범위) | 미존재 404 `{success:false,message}` |
| 7 | GET | `/api/v1/network/ips?networkId=&subnetId=` | listIps | IP 목록(007 범위) | **403 빈 body**(ADMIN) — 이번 범위 아님, 기록만 |

### 0-3. 존재하지 않는 계약 (Swagger 전수 확인)

- 네트워크 구역 **생성·편집·삭제**: `POST/PUT/PATCH/DELETE /api/v1/network/zones*` 없음(`zones` 문자열이 포함된 path는 위 4개 + `/topology/deploy-zones`만).
- 서브넷 **생성·편집·삭제**(서브넷/IP주소 태그): 없음. 태그 내 5개 모두 GET.
- 행위 이력: 네트워크 구역·서브넷 관련 history endpoint 없음.
- 목록 검색·정렬·페이지·전체 건수 파라미터: 없음(전부 무파라미터 배열 응답).

### 0-4. 혼동 금지 — 이름이 비슷한 다른 자원

| Path | 태그 | 정체 | 이번 범위 |
|---|---|---|---|
| `/api/v1/topology/deploy-zones` | 통합 토폴로지 | **배포영역**(OpenStack 연결 단위 `{name,provider,configured}`) | 무관 |
| `/api/v1/network/vpcs*` (`GET/POST`, `GET/DELETE {vpcName}`, `POST/DELETE {vpcName}/subnets[/{subnetName}]`) | 네트워크 | **Tumblebug VPC**(`connectionName` 필수 query, `CreateVpcRequest`) — 멀티클라우드 VPC/서브넷 | 무관. 네트워크 구역·006 서브넷의 CRUD 대체로 사용하지 않는다 |
| `/api/v1/ips/subnets` | IP 관리 | 별도 IP 관리 모듈의 서브넷 목록 | 무관 |
| 인터페이스 응답의 `openstackNetworkId`·`networkName` | — | 구역에 매핑된 **OpenStack network** | 구역 자체가 아님(하위 인터페이스) |

### 0-5. 2026-09-09 오후 갱신본 — 현재 계약 (태그 `네트워크 > 네트워크 구역`)

| # | Method | Path | operationId | summary | 요청 | 응답 | 실측 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/v1/network/zones` | list_3 | 구역 목록 | 없음 | `ApiResponseListZoneSummary` | 200 3건 |
| 2 | POST | `/api/v1/network/zones` | create_3 | 구역 생성 | `ZoneRequest{name,description}`(required 미기재) | `ApiResponseZoneSummary` | 미실행(변경) |
| 3 | GET | `/api/v1/network/zones/{zoneId}` | get_3 | 구역 상세 | path `zoneId` integer | `ApiResponseZoneSummary` | 200 / 404 |
| 4 | PUT | `/api/v1/network/zones/{zoneId}` | update_3 | 구역 편집(전체 교체) | `ZoneRequest` | `ApiResponseZoneSummary` | 미실행(변경) |
| 5 | DELETE | `/api/v1/network/zones/{zoneId}` | delete_3 | 구역 삭제 | — | `ApiResponseVoid` | 미실행(변경) |
| 6 | GET | `/api/v1/network/zones/{zoneId}/interfaces` | interfaces | 구역의 연결 인터페이스 목록 | — | `ApiResponseListZoneInterface` | 200 |
| 7 | PUT | `/api/v1/network/zones/{zoneId}/interfaces` | saveInterfaces | 인터페이스 저장(전체 교체) | `SaveInterfacesRequest{interfaces: InterfaceRef[]}` | `ApiResponseListZoneInterface` | **미사용**(디자인 없음, DIFF-020) |
| 8 | GET | `/api/v1/network/zones/interface-candidates` | interfaceCandidates | 인터페이스 관리 후보(OpenStack 네트워크) | — | `ApiResponseListInterfaceCandidate` | 200 5건 — **미사용**(DIFF-020) |
| 9 | GET | `/api/v1/network/zones/{zoneId}/histories` | histories | 구역 행위 이력 | — | `ApiResponseListHistoryRow` | 200 1건 — **미사용**(DIFF-004 디자인 미정) |

연관(태그 `네트워크 > 서브넷`): `GET /network/subnets?zoneId=`(list_4, "zoneId로 구역별 필터 가능", 실측 200·zoneId=2 → 빈 배열), `POST /network/subnets`(SubnetRequest{zoneId,cidr,gateway,description}), `GET/PUT/DELETE /network/subnets/{subnetId}`(PUT description "게이트웨이/설명 수정 (CIDR·구역은 불변)"), `GET /network/subnets/{subnetId}/histories` — 006 Phase 2 범위.

```ts
interface ZoneRequest { name?: string; description?: string }            // required 미기재
interface InterfaceRef { deployZone?: string; networkName?: string; openstackNetworkId?: string; datacenter?: string }
interface HistoryRow { id?: number; performedBy?: string; clientIp?: string; target?: string; action?: string; result?: string; detail?: string; startedAt?: string; completedAt?: string }
// 실측 histories: {id:9, performedBy:'admin@aims.cloud', clientIp:'0:0:0:0:0:0:0:1', target:'ZONE', action:'CREATE', result:'SUCCESS', detail:'네트워크 구역(\'운영구역\')이/가 생성 되었습니다.', startedAt, completedAt}
```

오류 응답은 여전히 200만 정의. 400/409(중복 이름 등)·하위 자원 보유 구역 삭제 거부의 status·message 형태는 미기재 → 프런트는 4xx `message`를 그대로 안내하고(025 규칙) 5xx는 기본 문구.

## 1. 네트워크 구역

```ts
// GET /network/zones → data: ZoneResponse[]   /   GET /network/zones/{networkId} → data: ZoneResponse  (동일 스키마, 실측)
interface ZoneResponse {
  id?: number            // 정수. 라우트 `:zoneId`·query key에는 String(id)
  name?: string
  description?: string   // 실측 3건 모두 문자열. null/생략 가능성 미확인 → mapper는 null·undefined를 ''로 관용
  createdBy?: string     // 이메일 형태 실측 ("admin@aims.cloud")
  updatedBy?: string
  createdAt?: string     // ISO-8601 UTC 'Z' (예 2026-09-09T00:46:00.724803Z) → 로컬 `YYYY-MM-DD HH:mm:ss`
  updatedAt?: string     // 〃
  subnetCount?: number   // 실측 0·2 — Figma 미표시
  interfaceCount?: number// 실측 0·1 — Figma 미표시
}
```

- path `networkId`: Swagger 타입 string. 실측 숫자 문자열만 유효. `abc` → **403 빈 body**(400 아님) — 공통 Client의 403 처리와 겹치므로 프런트가 `/^\d+$/` 사전 검증 후 미존재 화면으로 처리한다(022 `GROUP_ID_PATTERN` 선례).
- 미존재 `999999` → **404** `{"success":false,"message":"네트워크 구역을 찾을 수 없습니다: 999999"}`.

## 2. 구역별 서브넷 (대체 endpoint #5)

```ts
// GET /network/subnets?networkId={id} → data: SubnetResponse[]   (실측 2건)
interface SubnetResponse {
  id?: number
  zoneId?: number        // 구역 id — 요청 networkId와 일치 확인(다른 구역 행이 오면 MappingError가 아닌 필터 제외 + 기록)
  zoneName?: string
  cidr?: string          // "10.0.0.0/24"
  ipRangeFirst?: string  // "10.0.0.1"
  ipRangeLast?: string   // "10.0.0.254"
  totalHosts?: number    // 254
  usedCount?: number     // 70
  usagePercent?: number  // 27.56 (소수 2자리, 서버 계산)
  gateway?: string       // 실측 모두 문자열. null 가능성 미확인 → 관용
  description?: string   // 〃
  createdBy?: string
  updatedBy?: string
  createdAt?: string     // ISO UTC
  updatedAt?: string
}
```

- 실측 `zoneId=2`(subnetCount 0)는 대체 endpoint로 미확인(빈 배열 예상, 추측하지 않고 연동 시 확인).
- 원래 endpoint #3이 복구되면 응답 스키마가 동일한지 재확인 후 교체 가능(DIFF-005).

## 3. 구역별 네트워크 인터페이스

```ts
// GET /network/zones/{networkId}/interfaces → data: InterfaceResponse[]   (실측 1건 + 빈 배열)
interface InterfaceResponse {
  id?: number
  deployZone?: string          // 배포영역 name ("rnd openstack")
  networkName?: string         // OpenStack network 이름 ("internal")
  openstackNetworkId?: string  // UUID
  datacenter?: string | null   // 실측 null
}
```

## 4. 오류 응답 (실측)

| 상황 | 응답 |
|---|---|
| 미존재 id | 404 `{success:false, message}` (한국어 사용자 문구) |
| 비숫자 id, 권한/매핑 문제(#3·#7) | 403, body 0바이트 — 023 실측 규칙과 동일(만료·권한 구분 불가 → 공통 Client가 갱신 1회 후 전달) |
| 미인증 | 403 빈 body → 공통 인증 계층이 로그인 이동 |
| 400/409 | 변경 API가 없어 발생 경로 없음 |

## 5. 화면 ↔ 계약 매핑 요약

| 화면 요소 | 계약 | 비고 |
|---|---|---|
| 목록 4컬럼(이름·설명·생성 일시·수정 일시) | #1 `name`·`description`·`createdAt`·`updatedAt` | 검색·정렬·페이지는 클라이언트(파라미터 없음) |
| 하단 패널 상세 탭 6항목 | #1 항목(목록 응답 재사용, 추가 요청 없음) | `createdBy`→생성자, `updatedBy`→수정자 |
| 상세 정보 카드 6항목 | #2 | URL 직접 진입 시 1회 조회 |
| 상세 서브넷 탭 7컬럼 | #5 (`cidr`, `ipRangeFirst ~ ipRangeLast`, `usedCount / totalHosts` + %, `gateway`, `description`, `createdAt`, `updatedAt`) | #3 403 대체 |
| 상세 네트워크 인터페이스 탭 | #4 | 디자인 미정의 — 표시 여부는 차이 대응표 DIFF-009 |
| 하단 패널 서브넷/네트워크 인터페이스/행위 이력 탭 | — | Figma 내용 미정의, 요청하지 않음 |
| 생성·편집·삭제 모달/다이얼로그 | **계약 없음** | 차이 대응표 DIFF-002 |
| 서브넷 탭 툴바 생성·편집·삭제·내보내기 | **계약 없음** | DIFF-010 |
