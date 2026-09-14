# Data Model: IP 주소 관리 UI

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

> 아래 타입은 **화면 표시용 ViewModel**이다(FR-024). 실제 API 계약이 아니며, 백엔드 연동 시 서버 스키마 기준 타입·매퍼를 별도 도입한다. IP 형식·충돌·할당 정책은 정의하지 않는다.

## ViewModel (`features/ip-address/types/ipAddress.ts`)

### IpAddressViewModel — 기존(006 subnet feature) 타입의 이관·확장

| 필드 | 타입 | 규칙 | 화면 표시 | 비고 |
|---|---|---|---|---|
| id | `string` | 유일. getRowId·라우트 `:ipId` | 비표시 | 기존 |
| subnetId | `string` | 서브넷 참조 — 링크 경로·필터 키 | 비표시 | 기존 |
| **subnetCidr** | `string` | **신규 — 비정규화(R-02)** | 목록 서브넷 링크 셀, 상세 | 신규 |
| **zoneId / zoneName** | `string` | **신규 — 비정규화** | 목록 구역 링크 셀, 필터 키, 상세 | 신규 |
| ip | `string` | | 목록·상세·삭제 확인 문구 | 기존 |
| status | `'allocated' \| 'reserved'` | **확장** — Figma 확정 '할당됨' + 생성 안내문 근거 '예약됨' | IpStatusBadge 칩 | 확장 |
| macAddress | `string \| null` | null → "-" | | 기존 |
| resourceType | `'openstack' \| null` | | 목록=텍스트, 상세 할당 자원=아이콘 | 기존 |
| resourceName | `string \| null` | | 아이콘+링크 스타일(무동작) | 기존 |
| **resourceId** | `string \| null` | **신규** — 상세 "할당 자원 (ID)"의 "이름 (id)" 병기 | 상세·패널 | 신규 |
| alias | `string \| null` | null → "-" | | 기존 |
| portGroup | `string \| null` | | | 기존 |
| **portGroupId** | `string \| null` | **신규** — "연결된 포트 그룹 (ID)" 병기 | 상세·패널 | 신규 |
| description | `string \| null` | | | 기존 |
| **creator / updater** | `string` | **신규** — 14필드에 필요 | 상세·패널 | 신규 |
| createdAt / updatedAt | `string` | `YYYY-MM-DD HH:mm:ss`. 목록엔 createdAt만 표시 | | 기존 |

상태 매핑(IpStatusBadge): `allocated` → 라벨 "할당됨"·Badge `important`(초록 기판정) / `reserved` → 라벨 "예약됨"·color는 R-08a 판정(1순위 warning).

### ActivityLogViewModel — 신규

| 필드 | 타입 | 규칙 | 화면 표시 |
|---|---|---|---|
| id | `string` | 유일 | 비표시 |
| ipAddressId | `string` | IpAddressViewModel.id 참조 (IP 1 : 이력 N) | 비표시(필터 키) |
| user | `string` | | 사용자 컬럼 |
| accessIp | `string \| null` | null → "-" | 접속 IP |
| action | `string` | 예: 생성, 할당 | 작업 |
| content | `string \| null` | null → "-" | 내용 |
| result | `string \| null` | **일반 텍스트**(칩 아님 — Figma) | 결과 |
| description | `string \| null` | null → "-" | 설명 |
| startedAt / finishedAt | `string` | `YYYY-MM-DD HH:mm:ss` | 시작/완료 일시 |

### 폼 값 (IpAddressFormModal 지역 상태)

```
IpAddressFormValue = {
  method: 'single' | 'range'        // 라디오 — 전환만 동작(Q3), 기본 'single'
  zoneId: string | null
  subnetId: string | null           // 구역 종속 — 구역 변경 시 초기화
  octets: [string, string, string, string]  // 4옥텟 분할(Q2)
  description: string
}
```

- 필수(FR-018): `zoneId != null && subnetId != null && octets.every(o => o !== '')` — method는 기본 선택되어 항상 충족
- 옥텟 입력 제한(FR-016 — 검증의 전부): 숫자만, 최대 3자리, 3자리 입력 시 다음 옥텟 포커스. **0~255·IP 완전성 검증 없음**
- edit 프리필: 기존 ip를 "."로 분해해 octets에 배치

### 검색 컬럼

```
IpSearchColumn          = 'ip' | 'description' | null   // 이관 — 목록 검색, 기본 선택 'ip'(Figma)
ActivityLogSearchColumn = 'user' | 'content' | null      // 신규 — 행위 이력 검색(텍스트 대표 2종)
```

## 화면 상태 (전부 지역 상태)

### 목록 페이지 (IpAddressPage)

| 상태 | 타입 | 초기값 |
|---|---|---|
| rowSelection | `RowSelection` (다중 — useTableSelection+useMultiSelect) | `{}` |
| **activeRowId** | `string \| null` (작업 대상 행 — onClickRow로 지정) | `null` |
| zoneFilter / subnetFilter | `string \| null` — zoneFilter 변경 시 subnetFilter 초기화 | `null` / `null` |
| statusFilter | `'allocated' \| 'reserved' \| null` | `null` |
| searchColumn / searchKeyword | `IpSearchColumn` / `string` | `'ip'` / `''` |
| formModal / deleteTargets | `{mode:'create'}\|{mode:'edit'; target}\|null` / `IpAddressViewModel[] \| null`(다중 삭제) | `null` |
| toolbarKey | `number` | `0` |

파생 규칙:
- `filteredIps` = zone AND subnet AND status AND search 사전 필터링(R-04)
- `activeIp` = activeRowId 조회 — 필터 변경 핸들러에서 결과 미포함 시 `activeRowId` 해제(FR-014). 체크박스 rowSelection은 유지(Edge)
- 편집 활성 = 체크 선택 정확히 1건(Assumptions), 삭제 활성 = 1건 이상. 하단 패널 = activeIp 존재
- zoneOptions/subnetOptionsByZone/statusOptions는 페이지가 계산·주입(R-02)

### 상세 페이지 (IpAddressDetailPage)

| 상태 | 타입 | 초기값 |
|---|---|---|
| ipAddress | 파생: `:ipId` fixture 조회(`undefined` → 미존재 안내, FR-022) | — |
| 행위 이력: searchColumn/searchKeyword/toolbarKey | `ActivityLogSearchColumn`/`string`/`number` | `null`/`''`/`0` |
| formModal / deleteTarget | edit·삭제용(대상 = 현재 IP) | `null` |

- `filteredLogs` = ipAddressId AND matchesActivityLogSearch

## Mock Fixture 규칙 (`features/ip-address/model/fixtures.ts`)

- `IP_ADDRESS_FIXTURES: IpAddressViewModel[]` — **12건**(pageSize 10 초과): 기존 006 8건을 zoneName·subnetCidr·creator 등 보강해 승계 + 4건 추가
  - zoneId/zoneName·subnetId/subnetCidr는 기존 구역·서브넷 fixture와 일치(링크 이동 검증) — 최소 3개 구역·4개 서브넷 분산(종속 필터 검증: 구역 선택 시 서브넷 옵션이 좁혀지는 조합)
  - **status 'reserved' 행 3건 이상**(상태 필터·예약 칩 검증), resourceType/resourceName/alias/portGroup null 행 유지("-")
  - IP에만 있는 검색어와 설명에만 있는 검색어 구분
- `ACTIVITY_LOG_FIXTURES: ActivityLogViewModel[]` — **6건**: 특정 IP(ip-01)에 4건 + 타 IP 2건, 이력 0건 IP 존재(빈 상태), result·content null 혼재
- 모듈 상수·런타임 불변(Q1). setTimeout·가짜 fetch 금지(FR-024)
- **기존 `features/subnet`의 IP fixture·타입·검색은 제거**(R-01 이관) — 서브넷 상세 IP 탭은 이 파일 참조

## 상태 전이 요약

```
[목록 진입] → 필터 전체·선택 없음·작업 대상 없음
  구역 선택 → 서브넷 필터 활성(해당 구역 옵션) / 구역 변경·해제 → 서브넷 필터 초기화·비활성
  체크박스 → 다중 선택 (편집=1건일 때·삭제=1건 이상 활성)
  행 본문 클릭 → 작업 대상 지정 (하이라이트 + 하단 패널) — 체크박스·링크 셀 클릭은 미유발
    구역/서브넷 링크 → 각 상세 화면 이동
    상세 보기 → /network/ip-address/:ipId
  생성 → 모달 (라디오 전환·구역→서브넷 종속·4옥텟 입력) → 확정/취소 → 닫힘만 (fixture 불변)
  편집(1건) → 프리필 모달 / 삭제(N건) → 건수 표기 확인 대화상자 → 닫힘만
[상세 진입] → 14필드 + 행위 이력 탭(검색·정렬·페이징)
```

# Phase 2: API 연동 데이터 모델 (2026-09-10)

Phase 1 ViewModel·화면 상태는 유지한다. DTO 정의는 [contracts/api-contract.md](./contracts/api-contract.md) §1·§2, 매핑 규칙은 [contracts/api-query-contract.md](./contracts/api-query-contract.md) §4를 기준으로 하며 여기서는 ViewModel·폼·상태 변경만 적는다.

## 1. ViewModel·타입 변경 (`features/ip-address/types/ipAddress.ts`)

### IpAddressViewModel

| 필드 | Phase 1 | Phase 2 | 이유 |
|---|---|---|---|
| id / zoneId / subnetId | fixture 문자열 | `String(정수)` | DIFF-002. 선택·라우트·query key는 이 id |
| status / statusRaw / resourceKind | 006 Phase 2에서 이미 `'unknown'`·원문 추가 | 유지 | DIFF-003, 006 DIFF-015 |
| portGroupId | `string \| null` | 항상 null(계약 없음) — 표시는 이름만 | DIFF-004 |
| creator | `string` | `createdBy` 원문(`openstack-sync` 포함) | DIFF-003 |

### IpSearchColumn

`'ip' | 'resource' | 'description' | null` — `'resource'` 추가(서버 `RESOURCE`, DIFF-006). 서버 매핑: `ip→'IP'`, `resource→'RESOURCE'`, `description→'DESCRIPTION'`. 006 IP 탭의 클라이언트 `matchesIpAddressSearch`는 `'resource'`를 `resourceName` 대상으로 처리(하위 호환).

### IpListParams (신규 — query key·요청 파라미터 공용)

```
IpListParams = {
  zoneId?: string        // 구역 필터, 생략 = 전체
  subnetId?: string      // 서브넷 필터(구역 선택 시에만 존재)
  status?: 'ALLOCATED' | 'RESERVED'   // 상태 필터. 'unknown'은 필터 없음
  searchField?: 'IP' | 'RESOURCE' | 'DESCRIPTION'
  keyword?: string       // trim 후 비어 있으면 searchField와 함께 생략
}
```
- 정렬·페이지는 포함하지 않는다(서버 계약 없음, plan 결정). 값이 없는 키는 객체에 넣지 않아 key가 안정적이다.

### IpAddressFormValue (생성·편집 모달 지역 상태)

```
IpAddressFormValue = {
  method: 'single' | 'range'
  zoneId: string | null              // 종속 선택용 — 요청에 포함되지 않음
  subnetId: string | null
  octets: [string, string, string, string]      // 단일 주소 / 범위 시작
  endOctets: [string, string, string, string]   // [신규] 범위 끝 — single 모드에서는 비표시·값 유지
  description: string
}
```
- 필수(FR-018 개정): `zoneId && subnetId && octets.every(o => o !== '')`, range면 `endOctets.every(...)`도. 그 외 검증 없음(Q5=A).
- 편집 모드: `method`·`zoneId`·`subnetId`·`octets`는 프리필 후 잠금(비표시/비활성), `description`만 편집. 제출 = `{description}`.

### ReserveIpInput (mapper 입력 — 요청 모델 분리)

```
ReserveIpInput = { subnetId: string; description: string } & (
  | { kind: 'single'; ipStart: string }
  | { kind: 'range'; ipStart: string; ipEnd: string })
→ toReserveIpRequest(): ReserveIpRequest  // single: ipEnd 생략, range: 둘 다
```

### DeleteIpsResult (신규 — 다중 삭제 집계)

```
DeleteIpsResult = {
  succeeded: IpAddressViewModel[]
  failed: { target: IpAddressViewModel; error: unknown }[]
}
```
- 전부 실패면 mutation은 reject(첫 실패 error) → 025 실패 토스트. 그 외는 resolve → `success` 함수가 positive/issue 결정.

### ActivityLogViewModel

변경 없음. `mapIpHistories(HistoryResponse[])` 매핑: `user=performedBy`, `accessIp=clientIp`, `action=action`, `content=detail`, `result=result`, `description=null`(대응 없음), `startedAt/finishedAt` = `formatHistoryDateTime`(shared). `id=String(id)`, `ipAddressId`는 서브넷 단위 응답이라 채울 수 없음 → 필드는 유지하되 `''`(DIFF-016 — 표시·필터에 미사용).

## 2. 화면 상태 (Phase 2 변경)

### 목록 페이지

| 상태 | Phase 1 | Phase 2 |
|---|---|---|
| 목록 데이터 | `IP_ADDRESS_FIXTURES` | `useIpsQuery(params)` — `params`는 zoneFilter·subnetFilter·statusFilter·searchColumn·searchKeyword에서 파생 |
| 구역 옵션 | `NETWORK_ZONE_FIXTURES` | `useNetworkZonesQuery()`(005) → `{value: String(id), label: name}` |
| 서브넷 옵션 | `SUBNET_FIXTURES.filter` | `useSubnetsQuery(zoneFilter)`(006, `zoneFilter` null이면 호출 안 함 — `enabled`) → `{value: String(id), label: cidr}`. 모달용은 모달 내부 선택 구역으로 별도 `useSubnetsQuery(modalZoneId)`(같은 key면 캐시 공유) |
| rowSelection | id 기반 유지 | id 기반, **필터·검색 변경 시 `{}`**, 페이지 이동 유지(Q2·Q3). 헤더 전체 선택 = 현재 페이지 |
| activeRowId(작업 대상, 하단 패널) | 필터 변경 시 사전 판정 해제 | 응답 도착 후 결과에 없으면 해제. 체크 선택과 독립 |
| formModal / deleteTargets | 지역 상태 | 유지 + `isPending` 가드. `deleteTargets`는 실패 잔여로 갱신 |
| 하단 패널 활성 탭 | Tabs 내부 | 제어 상태(행위 이력 탭 활성 시에만 `useIpHistoriesQuery(ip.subnetId, active)`) |
| 로딩·오류 | 없음 | query 상태 파생 → Table `isLoading/isError/errorMessage`, Select `isLoading/isError` |

### 상세 페이지

| 상태 | Phase 1 | Phase 2 |
|---|---|---|
| ipAddress | fixture `find` | `useIpQuery(ipId)` — `IP_ID_PATTERN` 불일치 시 요청 없이 미존재. 5상태(loading/not-found/forbidden/error/success) |
| 행위 이력 | `ACTIVITY_LOG_FIXTURES.filter(ipAddressId)` | `useIpHistoriesQuery(ipAddress.subnetId, true)` + 안내문. 검색(사용자/내용)·정렬·페이지 클라이언트 |
| 편집·삭제 | 닫힘만 | `useUpdateIp(id)`·`useDeleteIps([ip])` — 삭제 성공 시 목록 이동 |

## 3. 상태 전이 (Phase 2 추가)

```
[목록 진입] → zones 로딩 ∥ ips(list {}) 로딩 → 표 / 빈("등록된 IP 주소가 없습니다.") / 오류
  구역 선택 → subnets(zoneId) 조회(옵션) + ips(list {zoneId}) 조회 → 체크 선택 초기화, 작업 대상은 응답 후 판정
  서브넷·상태·검색 변경 → 새 key 조회(캐시 있으면 즉시, 재요청 없음) → 체크 초기화
  페이지 이동 → 요청 0건, 체크 유지
  새로고침 → 필터·검색·선택·작업 대상 초기화 + list({}) refetch
  생성(단일/범위) 확정 → POST reserve → 성공: 닫힘·"IP 주소가 예약되었습니다."·ipKeys.all·['subnets'] invalidate / 실패: 모달·입력 유지·message 토스트
  편집(1건) 확정 → PUT {description} → 성공: 닫힘·토스트·detail setQueryData·목록 invalidate / 실패: 유지
  삭제(N건) 확정 → DELETE 순차 N회 → 전부 성공: 닫힘·"N건 삭제"·선택 해제·페이지 보정 / 일부 실패: 실패 건만 남겨 유지·issue 토스트 / 전부 실패: 유지·실패 토스트. IP 관련 다른 요청 0건
[상세 진입] → id 패턴 불일치: 미존재(요청 없음) → 로딩 → 404 미존재 / 403 권한 / 오류+재시도 / 성공
  행위 이력 탭(단독·기본) → histories?subnetId= 1회 조회 → 표+안내문 / 빈 / 오류. 새로고침만 refetch
  삭제 성공 → 목록 이동 + 토스트
```
