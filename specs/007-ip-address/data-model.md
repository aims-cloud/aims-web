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
