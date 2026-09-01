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
