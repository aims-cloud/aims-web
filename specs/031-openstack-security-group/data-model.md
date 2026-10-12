# Data Model: Openstack 네트워크 > 보안 그룹 UI

**Spec**: [spec.md](./spec.md) FR-070~075 | **Research**: R-07·R-08·R-09·R-13·R-14

## 1. 엔티티

접두어 `OsSecurityGroup*`으로 028 `OsServer*`·029 `OsFlavor*`·030 `OsImage*`·CMP 타입과 구분한다. 타입 파일은 `.ts`만, 렌더러는 컴포넌트 파일(메모리 030 노트).

### 1.1 OsSecurityGroup (보안 그룹)

| 필드 | 타입 | 제약 | Figma 라벨 | 표시 규칙 |
|---|---|---|---|---|
| `id` | `string` | `^00000000-0000-4000-8002-\d{12}$`, 유일 | ID | 원문 |
| `deploymentZone` | `string` | 비어 있지 않음 | 배포영역 | 원문 |
| `name` | `string` | 비어 있지 않음, 검색 대상 | 보안 그룹명 | 원문, 잘림 시 `title` |
| `description` | `string \| null` | – | 설명 | `textOrDash` |

정렬 accessor: 전부 표시 문자열(설명은 `textOrDash` 결과). 목록·하단 패널·별도 상세는 이 하나의 레코드를 `id`로 조회한다(FR-071).

### 1.2 OsSecurityGroupRule (보안 그룹 규칙) — 저장 형식

| 필드 | 타입 | 제약 |
|---|---|---|
| `id` | `string` | `^00000000-0000-4000-8012-\d{12}$`, 유일 |
| `securityGroupId` | `string` | `OsSecurityGroup.id` 중 하나(참조 무결성) |
| `direction` | `'ingress' \| 'egress'` | |
| `etherType` | `'IPv4' \| 'IPv6'` | |
| `ipProtocol` | `'tcp' \| 'udp' \| 'icmp' \| null` | null = 미지정(전체) |
| `portRangeMin` | `number \| null` | 1~65535 |
| `portRangeMax` | `number \| null` | ≥ `portRangeMin`. min·max는 둘 다 null이거나 둘 다 숫자 |
| `remoteIpPrefix` | `string \| null` | CIDR |
| `remoteSecurityGroupName` | `string \| null` | `remoteIpPrefix`와 상호 배타(둘 다 non-null 금지) |

### 1.3 OsSecurityGroupRuleView (규칙 표시 행) — `toRuleView(rule, group)`

Table `data`·정렬·검색이 이 타입을 쓴다(R-08).

| 필드 | 타입 | 값 |
|---|---|---|
| `id` | `string` | `rule.id` |
| `deploymentZone` | `string` | `group.deploymentZone` |
| `direction` | `string` | 원문 |
| `etherType` | `string` | 원문 |
| `ipProtocol` | `string` | null → `"전체"`, 그 외 대문자(`"TCP"`·`"UDP"`·`"ICMP"`) |
| `portRange` | `string` | 둘 다 null → `"전체"`; `min === max` → `"22"`; 그 외 `"80 - 443"` |
| `remoteIpPrefix` | `string` | null → `"-"` |
| `remoteSecurityGroup` | `string` | null → `"-"` |

검색 대상 = `[direction, etherType, ipProtocol, portRange, remoteIpPrefix, remoteSecurityGroup]` (배포영역 제외, R-04).

### 1.4 OsSecurityGroupHistory (행위 이력)

| 필드 | 타입 | 제약 |
|---|---|---|
| `id` | `string` | `^00000000-0000-4000-8022-\d{12}$`, 유일 |
| `targetId` | `string` | `OsSecurityGroup.id` 중 하나(참조 무결성) |
| `user` | `string` | `fixture-user-NN` 형식 |
| `clientIp` | `string` | `192.0.2.*` 또는 `198.51.100.*` (문서용 예약 대역) |
| `operation` | `string` | 화면 용어 범위 |
| `content` | `string` | |
| `result` | `'성공' \| '실패' \| '진행 중'` | |
| `description` | `string \| null` | |
| `createdAt` | `string` | `YYYY-MM-DD HH:mm:ss` 고정 문자열 |
| `completedAt` | `string \| null` | |

표시: `description`·`completedAt` null → "-". 검색 대상 = `[user]`.

### 1.5 OsSecurityGroupDetailTab (상세 영역 탭)

```ts
type OsSecurityGroupDetailTabId = 'detail' | 'rules' | 'history'
interface OsSecurityGroupDetailTab { id; label; figmaNode }
LIST_PANEL_TABS = [
  { id: 'detail',  label: '상세',         figmaNode: '611:21873' },
  { id: 'rules',   label: '보안 그룹 규칙', figmaNode: '611:22384' },
  { id: 'history', label: '행위 이력',     figmaNode: '611:23143' },
]
DETAIL_PAGE_TABS = LIST_PANEL_TABS.filter((tab) => tab.id !== 'detail')   // Figma 611:23962
```

## 2. 상세 정보 항목 순서 (FR-030, KeyValueTable items)

| # | 라벨 | 값 |
|---|---|---|
| 1 | 배포영역 | `deploymentZone` |
| 2 | ID | `id` (Figma "-"는 자리표시자, SG-DIFF-001) |
| 3 | 보안 그룹명 | `name` (span + `title`) |
| 4 | 설명 | `textOrDash(description)` (span + `title`) |

짝수라 `fullWidthLastRow` 불필요. 하단 상세 탭과 상세 카드가 같은 `buildSecurityGroupDetailItems(group)`를 쓴다(FR-032).

## 3. 컬럼 라벨 상수

| 표 | 라벨(순서 고정) |
|---|---|
| 목록 | 배포영역 · 보안 그룹명 · 설명 |
| 규칙 | 배포영역 · Direction · Ether Type · IP Protocol · Port Range · Remote IP Prefix · Remote Security Group (Figma "배포 영역"은 SG-DIFF-002로 통일) |
| 행위 이력 | 사용자 · 접속 IP · 작업 · 내용 · 결과 · 설명 · 생성 일시 · 완료 일시 · 상세보기 |

## 4. Fixture 분포 (FR-072~074)

### 4.1 보안 그룹 — **26건** (10/10/6)

| 요건 | 설계 |
|---|---|
| 배포영역 2종 이상 | `Openstack-A팜` 14 · `Openstack-B팜` 12 |
| 같은 이름이 다른 배포영역에 존재 | `default`가 A팜·B팜에 각 1건(ID 다름) |
| 보안 그룹명 검색 | `default`, `web-`, `db-`, `k8s-`, `bastion-`, `monitoring-` 접두어 혼합. `"web"` ≥ 3건, `"DEFAULT"` = 2건(대소문자 무시) |
| 설명 없음 | `description: null` ≥ 6건(목록 "-"·정렬 검증) |
| 긴 값 | 60자 초과 설명 1건, 40자 초과 이름 1건 |
| 규칙 분포(§4.2) | 규칙 0건 ≥ 5건, 1~9건 다수, **10건 초과 1건**(`web-frontend-a`, 12건 → 규칙 탭 2페이지) |
| 이력 분포(§4.3) | 이력 0건 ≥ 15건, 1건·2건·3건 보안 그룹 각 ≥ 1 |
| ID | `00000000-0000-4000-8002-0000000000NN` (01~26) |
| 정의 순서 | 배열 순서 = 초기 표시. 배포영역·이름이 섞인 순서 |

Figma 예시 조합(`Openstack-A팜 / default / -`)은 전 필드 일치 레코드를 두지 않는다 — A팜 `default`에는 설명을 넣는다("기본 보안 그룹").

### 4.2 규칙 — 약 **45건**

| 요건 | 설계 |
|---|---|
| Direction | ingress ≈ 30 · egress ≈ 15 |
| Ether Type | IPv4 다수 · IPv6 ≥ 5 |
| IP Protocol | null("전체") ≥ 8 · tcp 다수 · udp ≥ 4 · icmp ≥ 3 |
| Port Range | null 쌍("전체") ≥ 8 · 단일(22·80·443·3306·6443) ≥ 10 · 범위(`30000-32767`, `8000-8999`) ≥ 4 |
| Remote | `remoteIpPrefix`만 ≥ 25(`0.0.0.0/0`, `::/0`, `10.0.0.0/8`, `192.168.10.0/24` 등) · `remoteSecurityGroupName`만 ≥ 8(fixture 보안 그룹명 참조) · 둘 다 null ≥ 3 |
| ID | `00000000-0000-4000-8012-0000000000NN` |

### 4.3 행위 이력 — 약 **12건**

보안 그룹 ≈ 8개에 분산(1건 × 5, 2건 × 2, 3건 × 1). `result` 3종 각 ≥ 1, `description` null ≥ 2, `completedAt` null ≥ 1("진행 중"). ID `00000000-0000-4000-8022-0000000000NN`.

## 5. 무결성 규칙 (테스트 대상)

- 보안 그룹 `id` 유일, ≥ 21건, 형식 일치. 규칙·이력 `id` 유일, 형식 일치, 세 집합 간 겹침 없음.
- 모든 규칙 `securityGroupId`·모든 이력 `targetId`가 보안 그룹 fixture에 존재.
- 규칙: `portRangeMin/Max`는 둘 다 null 또는 둘 다 숫자(min ≤ max). `remoteIpPrefix`·`remoteSecurityGroupName` 둘 다 non-null 0건. `remoteSecurityGroupName`은 fixture 보안 그룹명 중 하나.
- 분포: 배포영역 distinct ≥ 2, 같은 이름·다른 배포영역 쌍 ≥ 1, 설명 null ≥ 1, 규칙 0건 보안 그룹 ≥ 1, 규칙 > 10건 보안 그룹 ≥ 1, direction·etherType 각 2종, ipProtocol null·tcp·udp·icmp 각 ≥ 1, portRange 3형태 각 ≥ 1, remote 3형태 각 ≥ 1, 이력 0건·≥ 1건 보안 그룹 각 ≥ 1, result 3종 각 ≥ 1.
- 이력 `user`는 `fixture-user-`로 시작, `clientIp`는 `192.0.2.` 또는 `198.51.100.`으로 시작.
- Figma 행(`Openstack-A팜 / default / null`) 전 필드 일치 0건.
- `getSecurityGroup(id)`는 `listSecurityGroups()`의 같은 참조. `listRules(id)`·`listHistories(id)`는 같은 인자에 같은 참조(모듈 로드 시 Map 1회).

## 6. 화면 상태 모델

### 6.1 목록 페이지

| 상태 | 소유 | 초기값 | 변경 트리거 |
|---|---|---|---|
| `searchKeyword` | 페이지 | `''` | 검색 Enter / 새로고침(`''`) |
| `rowSelection` | 페이지(`useTableSelection`) | `{}` | 행 클릭 / 검색·새로고침(`{}`) / 선택 행 필터 이탈(`{}`) |
| `sorting`·`pagination` | 목록 Table 로컬 | 없음 / `{0,10}` | 헤더 클릭 / 페이지 조작 / `pageResetKey` / `refreshKey` |
| 활성 탭 | 비제어 `Tabs` 내부 | 상세 | 탭 클릭. 선택 변경에 영향받지 않음(패널 비재마운트) |
| 규칙 탭 `keyword`·`sorting`·`pagination` | 규칙 탭 컴포넌트 로컬 | `''` / 없음 / `{0,10}` | 탭 검색 Enter / 헤더 / 페이지 / 탭 새로고침 / **보안 그룹 전환(key 재마운트)** |
| 이력 탭 동일 | 이력 탭 컴포넌트 로컬 | 동일 | 동일 |

### 6.2 상세 페이지

입력은 `useParams().securityGroupId`뿐. 규칙·이력 탭 상태는 각 탭 컴포넌트 로컬(§6.1과 동일 규칙, key = securityGroupId).

## 7. 화면 모델 (R-14)

```ts
interface OsSecurityGroupScreenModel {
  group: OsSecurityGroup
  detailItems: KeyValueItem[]                  // §2
  rules: readonly OsSecurityGroupRuleView[]    // toRuleView(rule, group), repository.listRules(group.id)
  histories: readonly OsSecurityGroupHistory[] // repository.listHistories(group.id)
}
selectSecurityGroupScreenModel(repository, id): OsSecurityGroupScreenModel | null
```

| 소비자 | 입력 | 사용 필드 |
|---|---|---|
| 목록 표 | `repository.listSecurityGroups()` + `textOrDash` | `OsSecurityGroup` |
| 하단 패널 | `selectSecurityGroupScreenModel(repo, selectedId)` | 전부 |
| 상세 페이지 | `selectSecurityGroupScreenModel(repo, params.securityGroupId)` | `detailItems`·`rules`·`histories` |

## 8. 상세 경로 ID 계약 (R-13)

| 항목 | 값 |
|---|---|
| 경로 파라미터 | `:securityGroupId` |
| 형식 | fixture `OsSecurityGroup.id` 원문. 변환·인코딩 없음 |
| 조회 | `repository.getSecurityGroup(id)` → 동일 참조 또는 `undefined` |
| 미존재 | `null` 모델 → `OpenstackSecurityGroupUnavailable` |
| 직접 진입·새로고침 | 목록 상태 불필요. 같은 ID면 항상 같은 화면 |
