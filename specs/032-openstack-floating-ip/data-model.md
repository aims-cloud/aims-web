# Data Model: Openstack 네트워크 > 유동 IP UI

**Spec**: [spec.md](./spec.md) FR-060~065 | **Research**: R-07·R-08·R-09·R-10·R-14·R-15

## 1. 엔티티

접두어 `OsFloatingIp*`로 028 `OsServer*`·029 `OsFlavor*`·030 `OsImage*`·031 `OsSecurityGroup*`·CMP 타입과 구분한다. 타입 파일은 `.ts`만, 렌더러(Badge)는 컴포넌트 파일(메모리 030 노트).

### 1.1 OsFloatingIp (유동 IP)

| 필드 | 타입 | 제약 | Figma 라벨(목록 / 상세) | 표시 규칙 |
|---|---|---|---|---|
| `id` | `string` | `^00000000-0000-4000-8003-\d{12}$`, 유일 | – / ID | 원문 |
| `deploymentZone` | `string` | 비어 있지 않음 | 배포영역 / 배포영역 | 원문 |
| `pool` | `string` | 비어 있지 않음, 소문자 | Pool / Pool | 원문 |
| `ipAddress` | `string` | IPv4 점 표기, **fixture 내 유일**, 검색 대상, RFC 5737 대역 | IP 주소 / IP 주소 | 원문 |
| `fixedIpAddress` | `string \| null` | `status === 'Active'` ⇔ non-null | Fixed 주소 / Fixed IP | `textOrDash` |
| `status` | `'Active' \| 'Down' \| 'Error'` | | 상태 / 상태 | `Badge` (§1.3) |
| `description` | `string \| null` | – | – / 설명 | `textOrDash` |

정렬 accessor: 전부 표시 문자열(Fixed 주소는 `textOrDash` 결과, 상태는 원문). 목록·하단 패널·별도 상세는 이 하나의 레코드를 `id`로 조회한다(FR-061).

### 1.2 OsFloatingIpHistory (행위 이력)

| 필드 | 타입 | 제약 |
|---|---|---|
| `id` | `string` | `^00000000-0000-4000-8023-\d{12}$`, 유일 |
| `targetId` | `string` | `OsFloatingIp.id` 중 하나(참조 무결성) |
| `user` | `string` | `fixture-user-NN` 형식 |
| `clientIp` | `string` | `192.0.2.*` 또는 `198.51.100.*` (문서용 예약 대역) |
| `operation` | `string` | 화면 용어 범위("프로젝트에 IP 할당"·"IP 연결"·"IP 연결 해제"·"설명 변경") |
| `content` | `string` | 현재 상태와의 인과를 암시하지 않는 문구(R-07) |
| `result` | `'성공' \| '실패' \| '진행 중'` | |
| `description` | `string \| null` | |
| `createdAt` | `string` | `YYYY-MM-DD HH:mm:ss` 고정 문자열 |
| `completedAt` | `string \| null` | |

표시: `description`·`completedAt` null → "-". 검색 대상 = `[user]`.

### 1.3 상태 Badge 매핑 (`statusBadgeColor`, clarify 확정 FIP-DIFF-004)

| `status` | `BadgeProps['color']` | 의미 |
|---|---|---|
| `Active` | `important` | 긍정(초록, 028·030 Active 동일) |
| `Down` | `neutral` | 중립(Figma 회색 "Down") |
| `Error` | `neutral` | 중립 |

`FloatingIpStatusBadge({ status })` 1개 컴포넌트를 목록 셀과 상세 항목이 공유한다. `renderFloatingIpStatus: (status) => ReactNode`를 model 빌더에 주입한다.

### 1.4 OsFloatingIpDetailTab (상세 영역 탭)

```ts
type OsFloatingIpDetailTabId = 'detail' | 'history'
interface OsFloatingIpDetailTab { id; label; figmaNode }
LIST_PANEL_TABS = [
  { id: 'detail',  label: '상세',     figmaNode: '611:25251' },
  { id: 'history', label: '행위 이력', figmaNode: '611:25903' },
]
DETAIL_PAGE_TABS = LIST_PANEL_TABS.filter((tab) => tab.id !== 'detail')   // Figma 611:26683 — 행위 이력 1개
```

## 2. 상세 정보 항목 순서 (FR-030, KeyValueTable items, R-10)

| # | 라벨 | 값 | 위치 |
|---|---|---|---|
| 1 | 배포영역 | `deploymentZone` | 1행 좌 |
| 2 | ID | `id` (Figma "-"는 자리표시자, FIP-DIFF-001) | 1행 우 |
| 3 | IP 주소 | `ipAddress` | 2행 좌 |
| 4 | 상태 | `renderStatus(status)` | 2행 우 |
| 5 | Fixed IP | `textOrDash(fixedIpAddress)` | 3행 좌 |
| 6 | Pool | `pool` | 3행 우 |
| 7 | 설명 | `textOrDash(description)` (span + `title`) | 4행 전폭 (`fullWidthLastRow`) |

`FLOATING_IP_DETAIL_LABELS = ['배포영역','ID','IP 주소','상태','Fixed IP','Pool','설명'] as const`. 하단 상세 탭과 상세 카드가 같은 `buildFloatingIpDetailItems(floatingIp, renderStatus)`를 쓴다(FR-032).

## 3. 컬럼 라벨 상수

| 표 | 라벨(순서 고정) |
|---|---|
| 목록 | 배포영역 · Pool · IP 주소 · Fixed 주소 · 상태 |
| 행위 이력 | 사용자 · 접속 IP · 작업 · 내용 · 결과 · 설명 · 생성 일시 · 완료 일시 · 상세보기 |

## 4. Fixture 분포 (FR-062~064)

### 4.1 유동 IP — **27건** (10/10/7)

| 요건 | 설계 |
|---|---|
| 배포영역 2종 이상 | `Openstack-A팜` 15 · `Openstack-B팜` 12 |
| Pool 2종 이상, 같은 Pool이 다른 배포영역에 존재 | `external` A팜·B팜 각 다수 · `public` ≥ 5 · `dmz-ext` ≥ 2 |
| 상태 3종 | `Active` ≥ 10 · `Down` ≥ 12 · `Error` ≥ 2 |
| Active ↔ Fixed 주소 | Active 행 전부 `fixedIpAddress` non-null(`10.0.x.y`), Down·Error 행 전부 null |
| IP 주소 | `203.0.113.NN`(A팜) · `198.51.100.NN`(B팜) 혼합, 전부 상이. `"203.0.113"` 검색 ≥ 10건, `"198.51.100.1"` 검색 다건, `".250"` 검색 1건 |
| 설명 없음 | `description: null` ≥ 10건(상세 "-" 검증), 60자 초과 설명 1건 |
| 이력 분포(§4.2) | 이력 0건 ≥ 15건, 1건·2건·3건 유동 IP 각 ≥ 1 |
| ID | `00000000-0000-4000-8003-0000000000NN` (01~27) |
| 정의 순서 | 배열 순서 = 초기 표시. 배포영역·Pool·상태가 섞인 순서(정렬 검증) |

Figma 예시 조합(`Openstack-A팜 / external / 192.168.110.221 / - / Down`, 상세 `192.168.110.152`)은 IP 주소를 쓰지 않으므로 전 필드 일치 레코드가 없다.

### 4.2 행위 이력 — 약 **12건**

유동 IP ≈ 8개에 분산(1건 × 5, 2건 × 2, 3건 × 1). `result` 3종 각 ≥ 1, `description` null ≥ 2, `completedAt` null ≥ 1("진행 중"). 이력이 있는 유동 IP에 Active·Down 양쪽을 포함(이력 ↔ 상태 인과 없음을 드러냄). ID `00000000-0000-4000-8023-0000000000NN`.

## 5. 무결성 규칙 (테스트 대상)

- 유동 IP `id` 유일, ≥ 21건, 형식 일치. 이력 `id` 유일, 형식 일치, 두 집합 간 겹침 없음.
- `ipAddress` 유일, IPv4 점 표기, `203.0.113.` 또는 `198.51.100.` 접두어(RFC 5737).
- `status === 'Active'` ⇔ `fixedIpAddress !== null`. non-null Fixed 주소는 `10.` 접두어.
- 모든 이력 `targetId`가 유동 IP fixture에 존재.
- 분포: 배포영역 distinct ≥ 2, pool distinct ≥ 2, 같은 pool·다른 배포영역 쌍 ≥ 1, status 3종 각 ≥ 1, description null ≥ 1, 이력 0건·≥ 1건 유동 IP 각 ≥ 1, result 3종 각 ≥ 1.
- 이력 `user`는 `fixture-user-`로 시작, `clientIp`는 `192.0.2.` 또는 `198.51.100.`으로 시작.
- Figma IP(`192.168.110.221`·`192.168.110.152`) 0건.
- `getFloatingIp(id)`는 `listFloatingIps()`의 같은 참조. `listHistories(id)`는 같은 인자에 같은 참조(모듈 로드 시 Map 1회).

## 6. 화면 상태 모델

### 6.1 목록 페이지

| 상태 | 소유 | 초기값 | 변경 트리거 |
|---|---|---|---|
| `searchKeyword` | 페이지 | `''` | 검색 Enter / 새로고침(`''`) |
| `rowSelection` | 페이지(`useTableSelection`) | `{}` | 행 클릭 / 검색·새로고침(`{}`) / 선택 행 필터 이탈(`{}`) |
| `sorting`·`pagination` | 목록 Table 로컬 | 없음 / `{0,10}` | 헤더 클릭 / 페이지 조작 / `pageResetKey` / `refreshKey` |
| 활성 탭 | 비제어 `Tabs` 내부 | 상세 | 탭 클릭. 선택 변경에 영향받지 않음(패널 비재마운트) |
| 이력 탭 `keyword`·`sorting`·`pagination` | 이력 탭 컴포넌트 로컬 | `''` / 없음 / `{0,10}` | 탭 검색 Enter / 헤더 / 페이지 / 탭 새로고침 / **유동 IP 전환(key 재마운트)** |

### 6.2 상세 페이지

입력은 `useParams().floatingIpId`뿐. 이력 탭 상태는 탭 컴포넌트 로컬(§6.1과 동일 규칙, key = floatingIpId). 목록 페이지의 이력 탭 상태와 공유하지 않는다(화면 이동 시 언마운트).

## 7. 화면 모델 (R-15)

```ts
interface OsFloatingIpScreenModel {
  floatingIp: OsFloatingIp
  detailItems: KeyValueItem[]                   // §2, 7항목
  histories: readonly OsFloatingIpHistory[]     // repository.listHistories(floatingIp.id)
}
selectFloatingIpScreenModel(repository, id, renderStatus): OsFloatingIpScreenModel | null
```

| 소비자 | 입력 | 사용 필드 |
|---|---|---|
| 목록 표 | `repository.listFloatingIps()` + `textOrDash` + `FloatingIpStatusBadge` | `OsFloatingIp` |
| 하단 패널 | `selectFloatingIpScreenModel(repo, selectedId, renderFloatingIpStatus)` | 전부 |
| 상세 페이지 | `selectFloatingIpScreenModel(repo, params.floatingIpId, renderFloatingIpStatus)` | `detailItems`·`histories` |

## 8. 상세 경로 ID 계약 (R-14)

| 항목 | 값 |
|---|---|
| 경로 파라미터 | `:floatingIpId` |
| 형식 | fixture `OsFloatingIp.id` 원문. 변환·인코딩 없음. IP 주소가 아닌 ID(IP 재할당 시에도 안정) |
| 조회 | `repository.getFloatingIp(id)` → 동일 참조 또는 `undefined` |
| 미존재 | `null` 모델 → `OpenstackFloatingIpUnavailable` |
| 직접 진입·새로고침 | 목록 상태 불필요. 같은 ID면 항상 같은 화면 |
