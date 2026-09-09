# Data Model: 네트워크 구역 관리 UI

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

> 아래 타입은 **화면 표시용 ViewModel**이다. 실제 API 계약이 아니며(FR-026), 백엔드 연동 시 서버 스키마를 기준으로 별도 API 타입과 매퍼를 도입한다. endpoint/request/response/권한/서버 검증은 정의하지 않는다.

## ViewModel

### NetworkZoneViewModel

목록 행, 하단 패널 상세 탭, 상세 화면 기본 정보에 공용.

| 필드 | 타입 | 규칙 | 화면 표시 |
|---|---|---|---|
| id | `string` | fixture 내 유일. Table `getRowId`·라우트 `:zoneId`에 사용 | 비표시 |
| name | `string` | 비어 있지 않음(trim 기준) | 목록 이름 컬럼, 상세 이름, 삭제 확인 본문 |
| description | `string \| null` | 선택 값 | null → `"-"` |
| creator | `string` | | 하단 패널·상세 정보 카드 |
| updater | `string` | | 〃 |
| createdAt | `string` | `YYYY-MM-DD HH:mm:ss` 고정 포맷 문자열 | 목록·상세 |
| updatedAt | `string` | 〃 | 〃 |

### SubnetViewModel

상세 화면 서브넷 탭 테이블 전용.

| 필드 | 타입 | 규칙 | 화면 표시 |
|---|---|---|---|
| id | `string` | fixture 내 유일 | 비표시 |
| zoneId | `string` | NetworkZoneViewModel.id 참조 (구역 1 : 서브넷 N) | 비표시(필터 키) |
| cidr | `string` | 예 `192.168.110.0/24` | 서브넷 (CIDR) 컬럼 |
| ipRange | `string` | 예 `192.168.110.1 ~ 192.168.110.254` | IP 주소 범위 컬럼 |
| ipUsed | `number` | 0 ≤ ipUsed ≤ ipTotal | "ipUsed / ipTotal" 라벨 |
| ipTotal | `number` | > 0 | 〃 + 백분율 = round(ipUsed/ipTotal×100), Progress value |
| gateway | `string \| null` | | null → `"-"` |
| description | `string \| null` | | null → `"-"` |
| createdAt | `string` | `YYYY-MM-DD HH:mm:ss` | |
| updatedAt | `string` | 〃 | |

### 폼 값 (모달 내부 지역 상태)

```
NetworkZoneFormValue = { name: string; description: string }
```

- 유효성: `name.trim().length > 0` 일 때만 확정 버튼 활성 (FR-016)
- 확정·취소 모두 데이터 미반영 — 폼 값은 모달 생명주기와 함께 폐기 (FR-017/018)

## 화면 상태 (컴포넌트 지역 상태 — 전역 스토어 없음)

### 목록 페이지 (NetworkZonePage)

| 상태 | 타입 | 초기값 | 소유 |
|---|---|---|---|
| rowSelection | `RowSelection` (innogrid-ui) | `{}` | 페이지 |
| searchColumn | `'name' \| 'description' \| null` | `null` (전체 검색) | 페이지 |
| searchKeyword | `string` (확정된 검색어) | `''` | 페이지 |
| activePanelTab | 탭 인덱스 | 상세 탭 | 하단 패널 |
| formModal | `{ mode: 'create' } \| { mode: 'edit'; target: NetworkZoneViewModel } \| null` | `null` | 페이지 |
| deleteTarget | `NetworkZoneViewModel \| null` | `null` | 페이지 |
| sorting / pagination | useTableSort / useTablePagination | 기본 / pageSize 10 | 테이블 컴포넌트 |

파생 규칙:

- `selectedZone` = rowSelection의 유일 키로 fixture 조회. 검색 결과에 선택 행이 없으면 rowSelection을 비운다(선택 해제, US3-6)
- 편집/삭제 버튼 `disabled` = `selectedZone == null` (FR-013)
- 하단 패널 표시 = `selectedZone != null` (FR-011)

### 상세 페이지 (NetworkZoneDetailPage)

| 상태 | 타입 | 초기값 |
|---|---|---|
| zone | 파생: `:zoneId`로 fixture 조회 (`NetworkZoneViewModel \| undefined`) | — |
| activeTab | 탭 인덱스 | 서브넷 탭 (FR-021) |
| 서브넷 테이블 검색·정렬·페이징·선택 | 목록과 동일 구조 | 〃 |
| formModal / deleteTarget | 목록과 동일 (편집/삭제 버튼용) | `null` |

`zone === undefined`(잘못된 zoneId) → 미존재 안내 + 목록으로 이동 링크 (plan.md 상세 라우트 절).

## Mock Fixture 규칙 (`features/network-zone/model/fixtures.ts`)

- `NETWORK_ZONE_FIXTURES: NetworkZoneViewModel[]` — **12건** (pageSize 10 초과 → 2페이지 페이징 검증)
  - description이 `null`인 행 최소 2건 ("-" 표시 검증, US1-4)
  - 이름·설명에 서로 구분되는 검색 키워드 포함 (컬럼 한정 검색 검증: 예. 특정 단어가 설명에만 존재하는 행)
  - createdAt/updatedAt은 정렬 검증이 가능하도록 서로 다른 값
- `SUBNET_FIXTURES: SubnetViewModel[]` — **5건** (zoneId는 첫 번째 구역 등 일부에만 연결, 서브넷 0건 구역도 존재 → 빈 상태 검증)
  - ipUsed/ipTotal 다양화 (0%, 5%, 50%, 100% 근처 — Progress 경계 확인)
- 데이터는 모듈 상수로 export하며 런타임 변경 없음 (Q1=B). setTimeout·가짜 fetch 금지 (FR-026)

## 상태 전이 요약

```
[목록 진입] → 선택 없음 (편집/삭제 disabled, 하단 패널 없음)
  행 클릭 → 선택 (하이라이트 + 하단 패널)
    다른 행 클릭 → 선택 이동 (패널 내용 갱신)
    같은 행 재클릭 → 선택 해제 (Table 기본 토글)
    검색/새로고침으로 행 소실 → 선택 해제
    상세 보기 → /network/zone/:zoneId 이동
  생성 클릭 → formModal(create) → 확정/취소/X → 닫힘 (데이터 불변)
  편집 클릭(선택 시) → formModal(edit, 프리필) → 동일
  삭제 클릭(선택 시) → deleteTarget 설정 → AlertDialog → 확인/취소 → 닫힘 (데이터 불변)
```

---

# Phase 2: API 연동 데이터 모델 (2026-09-09)

Phase 1 ViewModel·화면 상태는 유지한다. 아래는 DTO(실측 기준)와 mapper 규칙, 그리고 Phase 2에서 바뀌는 상태 소유다. DTO 필드 정의는 [contracts/api-contract.md](./contracts/api-contract.md)를 기준으로 하고 여기서는 매핑만 적는다.

## 1. DTO → ViewModel 매핑

### ZoneResponse → NetworkZoneViewModel

| ViewModel | DTO | 규칙 | DIFF |
|---|---|---|---|
| id | `id` | `requireId`(정수) → `String(id)` | 011 |
| name | `name` | `requireString`(빈 문자열 불가) | — |
| description | `description` | `undefined`/`null`/`''` → `null`(화면 "-") | 001 |
| creator | `createdBy` | `stringOrEmpty` | 013 |
| updater | `updatedBy` | 〃 | 013 |
| createdAt | `createdAt` | ISO → 로컬 `YYYY-MM-DD HH:mm:ss`, 파싱 불가 시 원문, 없음 `''`→"-" | 013 |
| updatedAt | `updatedAt` | 〃 | 013 |
| (미표시) | `subnetCount`·`interfaceCount` | 매핑하지 않음(향후 필요 시 추가) | 017 |

### SubnetResponse → SubnetViewModel (features/subnet)

| ViewModel | DTO | 규칙 | DIFF |
|---|---|---|---|
| id | `id` | `String(id)` | — |
| zoneId | `zoneId` | `String(zoneId)`. 요청 networkId와 다르면 행 제외 | 005 |
| zoneName | `zoneName` | `stringOrEmpty` | 007 |
| cidr | `cidr` | `requireString` | — |
| ipRange | `ipRangeFirst`·`ipRangeLast` | 둘 다 있으면 `"${first} ~ ${last}"`, 하나라도 없으면 `''`→"-" | 006 |
| ipUsed | `usedCount` | 숫자 아니면 `MappingError` | 006 |
| ipTotal | `totalHosts` | 〃. `Number.isSafeInteger` 아니면 표시는 원문 문자열 | 006 |
| (표시용) 백분율 | `usagePercent` | 있으면 `floor(usagePercent)`, 없으면 `ipUsagePercent(used,total)`(버림, total≤0→0), 0~100 보정 | 006 |
| gateway | `gateway` | `null`/없음 → `null`("-") | — |
| description | `description` | 〃 | — |
| creator/updater | `createdBy`/`updatedBy` | | 013 |
| createdAt/updatedAt | ISO → 로컬 포맷 | | 013 |

`SubnetViewModel`에 표시용 백분율 필드를 추가하지 않고 `IpUsageIndicator`가 `usagePercent`(선택 필드, 신규 `usagePercent?: number`)를 우선 사용하도록 한다 — 006 화면(fixture)은 필드 부재 시 기존 계산 경로 유지.

### InterfaceResponse → ZoneInterfaceViewModel (신규)

```ts
interface ZoneInterfaceViewModel {
  id: string              // String(id)
  deploymentZone: string  // deployZone, 없음 ''
  networkName: string     // networkName, 없음 ''
  openstackNetworkId: string
  datacenter: string | null
}
```

## 2. 화면 상태 (Phase 2 변경)

| 상태 | Phase 1 | Phase 2 |
|---|---|---|
| 목록 데이터 | fixture 상수 | `useNetworkZonesQuery()` (TanStack Query 캐시가 source of truth) |
| 상세 데이터 | fixture `find` | `useNetworkZoneQuery(zoneId)` |
| 서브넷 탭 데이터 | `SUBNET_FIXTURES.filter(zoneId)` | `useZoneSubnetsQuery(zoneId)` (탭 활성 시 enabled) |
| 인터페이스 탭 | 빈 상태 | `useZoneInterfacesQuery(zoneId)` (탭 활성 시 enabled) |
| 행위 이력 탭 | 빈 상태 | 빈 상태("API 미지원") |
| 검색·정렬·페이지·선택·활성 탭 | 페이지/컴포넌트 지역 상태 | 동일(유지) |
| formModal / deleteTarget | 지역 상태 | 유지하되 진입 버튼 disabled(DIFF-002) — 상태는 항상 `null` |
| 로딩·오류 | 없음 | query 상태 파생(`isPending`·`isError`·`error`) |

## 3. 상태 전이 (Phase 2 추가)

```
[목록 진입] → list 로딩 → 성공: 테이블 / 빈 배열: "등록된 네트워크 구역이 없습니다." / 오류: errorMessage(권한·네트워크·서버)
  새로고침 → 검색·선택 초기화 → refetch → 선택 행 소실 시 패널 해제
  상세 보기 → /network/zone/:zoneId
[상세 진입] → zoneId 패턴 불일치: 미존재 안내(요청 없음)
           → detail 로딩(목록 캐시 initialData 있으면 즉시 표시) → 404: 미존재 / 403: 권한 / 기타: 오류+재시도 / 성공: 카드
  서브넷 탭(기본) → byZone 조회 → 표 / 빈: "서브넷이 없습니다." / 오류
  네트워크 인터페이스 탭 → interfaces 조회(최초 활성 시) → 임시 4컬럼 표
  행위 이력 탭 → "API 미지원" 빈 상태
```
