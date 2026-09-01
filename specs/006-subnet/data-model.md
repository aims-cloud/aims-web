# Data Model: 서브넷 관리 UI

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

> 아래 타입은 **화면 표시용 ViewModel**이다(FR-028). 실제 API 계약이 아니며, 백엔드 연동 시 서버 스키마 기준 타입·매퍼를 별도 도입한다. CIDR·IP의 형식·중복·범위 검증 정책은 정의하지 않는다(서브넷 제약).

## ViewModel (`features/subnet/types/subnet.ts`)

### SubnetViewModel — 기존(005) 타입의 이관·확장

| 필드 | 타입 | 규칙 | 화면 표시 | 비고 |
|---|---|---|---|---|
| id | `string` | 유일. `getRowId`·라우트 `:subnetId` | 비표시 | 기존 |
| zoneId | `string` | 구역 참조 — 링크 경로(`/network/zone/${zoneId}`)·필터 키 | 비표시 | 기존 |
| **zoneName** | `string` | **신규 — 비정규화(R-02)**. 구역 fixture와 이름 일치 유지 | 목록 "네트워크 구역" 링크 셀, 상세 | 신규 |
| cidr | `string` | 필수 개념(폼) | 목록·상세·삭제 확인 문구 | 기존 |
| ipRange | `string` | | | 기존 |
| ipUsed / ipTotal | `number` | 0 ≤ used ≤ total, total > 0. 백분율 = floor(used/total×100), 0~100 보정 | 이용률 라벨+Progress | 기존 |
| gateway | `string \| null` | null → "-" | | 기존 |
| description | `string \| null` | null → "-" | | 기존 |
| **creator / updater** | `string` | **신규** — 하단 패널·상세 10필드에 필요 | | 신규 |
| createdAt / updatedAt | `string` | `YYYY-MM-DD HH:mm:ss` | | 기존 |

### IpAddressViewModel — 신규

| 필드 | 타입 | 규칙 | 화면 표시 |
|---|---|---|---|
| id | `string` | 유일 | 비표시 |
| subnetId | `string` | SubnetViewModel.id 참조 (서브넷 1 : IP N) | 비표시(필터 키) |
| ip | `string` | | IP 주소 컬럼 |
| status | `'allocated'` | Figma 확인 상태는 "할당됨"뿐(spec Assumptions) — union은 확장 대비 단일 리터럴로 시작 | 상태 Badge("할당됨", 초록 계열) |
| macAddress | `string \| null` | null → "-" | |
| resourceType | `'openstack' \| null` | 아이콘 매핑 키. null → "-" | 아이콘 + 텍스트 |
| resourceName | `string \| null` | null → "-" | 링크 스타일 텍스트(이동 없음 — Q3) |
| alias | `string \| null` | null → "-" | |
| portGroup | `string \| null` | null → "-" | |
| description | `string \| null` | null → "-" | |
| createdAt / updatedAt | `string` | `YYYY-MM-DD HH:mm:ss` | |

### 폼 값 (SubnetFormModal 지역 상태)

```
SubnetFormValue = { zoneId: string | null; cidr: string; gateway: string; description: string }
```

- 유효성(FR-017): `zoneId !== null && cidr.trim() !== '' && gateway.trim() !== ''` — **이것만** 판정. CIDR/IP 문법 검증 없음
- 확정·취소 모두 데이터 미반영(Q1). 모달 생명주기와 함께 폐기

### 검색 컬럼

```
SubnetSearchColumn   = 'cidr' | 'description' | null   // 기존 이관
IpAddressSearchColumn = 'ip' | 'description' | null    // 신규 — IP 탭 검색(텍스트 검색이 유의미한 대표 컬럼)
```

## 화면 상태 (전부 지역 상태 — 전역 스토어·서버 상태 없음)

### 목록 페이지 (SubnetPage)

| 상태 | 타입 | 초기값 |
|---|---|---|
| rowSelection | `RowSelection` (useTableSelection) | `{}` |
| zoneFilter | `string \| null` (zoneId, null=전체) | `null` |
| searchColumn / searchKeyword | `SubnetSearchColumn` / `string` | `null` / `''` |
| formModal | `{mode:'create'} \| {mode:'edit'; target: SubnetViewModel} \| null` | `null` |
| deleteTarget | `SubnetViewModel \| null` | `null` |
| toolbarKey | `number` (새로고침 재마운트) | `0` |
| sorting / pagination | 테이블 내부(useTableSort/useTablePagination, pageSize 10) | 기본 |

파생 규칙:
- `filteredSubnets` = fixture.filter(zoneFilter AND matchesSubnetSearch) — Table 밖 사전 필터링(R-04)
- `selectedSubnet` = rowSelection 유일 키 조회. 필터·검색 변경 핸들러에서 결과 미포함 시 선택 해제(US3-5)
- 편집/삭제 disabled = 선택 없음. 하단 패널 표시 = 선택 있음
- 구역 필터·모달의 구역 옵션 = 페이지가 `NETWORK_ZONE_FIXTURES`에서 생성해 주입(R-02)

### 상세 페이지 (SubnetDetailPage)

| 상태 | 타입 | 초기값 |
|---|---|---|
| subnet | 파생: `:subnetId` fixture 조회 (`undefined` → 미존재 안내, FR-026) | — |
| activeTab | 탭 인덱스 | IP 주소 탭(FR-021) |
| IP 테이블: ipRowSelection | `RowSelection` — **다중**(useTableSelection + useMultiSelect) | `{}` |
| IP 검색: searchColumn / searchKeyword / toolbarKey | 목록과 동형 | 초기값 동일 |
| formModal / deleteTarget | 목록과 동일(편집/삭제 버튼용, 대상=현재 subnet) | `null` |

- `filteredIps` = IP_ADDRESS_FIXTURES.filter(subnetId AND matchesIpSearch)
- IP 툴바 편집/삭제 활성 = `Object.keys(ipRowSelection).length > 0` (US5-6). 클릭 동작 없음(표시 전용 — FR-025)
- IP 다중 선택은 검색으로 행이 화면에서 사라져도 유지(Edge — 다중 선택 특성, id 기반)

## Mock Fixture 규칙 (`features/subnet/model/fixtures.ts`)

- `SUBNET_FIXTURES: SubnetViewModel[]` — **12건**(pageSize 10 초과 → 페이징 검증). 기존 005 서브넷 5건을 zoneName·creator·updater를 채워 승계하고 7건 추가
  - zoneId/zoneName은 `NETWORK_ZONE_FIXTURES`의 실제 구역과 일치시킴(링크 이동 검증 가능) — 최소 3개 구역에 분산(구역 필터 검증), 구역 필터 결과 0건이 가능한 조합 포함
  - gateway·description null 행 각 1건 이상("-"), 이용률 0%·5%·50%·98%·100% 경계 유지, CIDR에만 있는 검색어와 설명에만 있는 검색어 구분 유지
- `IP_ADDRESS_FIXTURES: IpAddressViewModel[]` — **8건**: 특정 서브넷(예: subnet-01)에 6건 + 다른 서브넷에 2건, IP 0건 서브넷 존재(빈 상태 검증). status는 전부 `'allocated'`(Figma 확인 값만). resourceType openstack/null 혼재, resourceName·alias·portGroup null 행 포함
- 모듈 상수, 런타임 변경 없음(Q1). setTimeout·가짜 fetch 금지(FR-028)
- **기존 `features/network-zone/model/fixtures.ts`의 `SUBNET_FIXTURES`는 제거**(R-01 이관) — 구역 상세 서브넷 탭은 이 파일을 참조

## 상태 전이 요약

```
[목록 진입] → 필터 "전체"·선택 없음
  구역 필터 선택 → 즉시 좁힘 (선택 행 소실 시 해제)
  검색 확정 → AND 적용
  행 클릭 → 단일 선택 (하이라이트 + 하단 패널 + 편집/삭제 활성)
    구역 링크 클릭 → 행 선택 없이 /network/zone/:zoneId 이동 (data-skip-row-click)
    상세 보기 → /network/subnet/:subnetId
  생성/편집/삭제 → 모달·대화상자 열림 → 확정/취소 → 닫힘만 (fixture 불변)
[상세 진입] → IP 주소 탭 활성
  IP 체크박스 → 다중 선택 (편집/삭제 활성 토글, 동작 없음)
  행위 이력 탭 → 빈 상태
```
