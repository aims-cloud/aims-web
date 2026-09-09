# Data Model: 가상서버 그룹 UI

**Feature**: 022-virtual-server-group | **Date**: 2026-09-07 | **Spec**: [spec.md](./spec.md)

모든 타입은 화면 표시용 도메인 모델이다. 실제 API 계약이 아니며, 백엔드 연동 시 별도 API 타입과 매핑 계층을 둔다(004·021 선례). 파일 위치: `src/features/virtual-server-group/types/virtualServerGroup.ts`.

## 1. 엔티티

### VirtualServerGroup (가상서버 그룹)

| 필드 | 타입 | 규칙 |
|------|------|------|
| `id` | `string` | `vsg-001` 형식. fixture는 고정, 신규는 카운터 증가 (`vsg-${n}` 3자리 zero-pad) |
| `deploymentZone` | `string` | 배포영역명. 생성 시 필수. 소속 가상서버가 있으면 편집 불가 (FR-025) |
| `name` | `string` | 그룹명. 필수, trim 후 1자 이상. 중복 검사 없음 (spec Q5 미확정) |
| `description` | `string` | 빈 문자열 허용. 표시 시 빈 값은 `-` |
| `enabled` | `boolean` | 사용 여부. Badge `사용`/`미사용` |
| `createdBy` | `string` | fixture 고정값. 신규 생성 시 `'관리자'` |
| `createdAt` | `string` | `YYYY-MM-DD HH:mm:ss`. 신규 생성 시 `formatDateTime(new Date())` |

### VirtualServer (가상서버)

그룹과 독립적으로 존재한다. 그룹 삭제·소속 해제로 변하지 않는다(SC-006).

| 필드 | 타입 | 규칙 |
|------|------|------|
| `id` | `string` | `vs-001` 형식. fixture 고정. 이 feature에서 생성·삭제하지 않음 |
| `deploymentZone` | `string` | 선택 모달 후보 필터 기준 (그룹과 동일 영역만) |
| `host` | `string` | 상세 표 Host 컬럼 |
| `name` | `string` | 노드 라벨, 선택 모달 검색 대상 |
| `ipAddresses` | `string[]` | 1개 이상. 표에는 쉼표 join. 연결 정보 모달의 출발지/도착지 IP Select 옵션 출처 |
| `status` | `VirtualServerStatus` | `'powered-on' \| 'powered-off'` 최소 집합 |
| `createdAt` | `string` | `YYYY-MM-DD HH:mm:ss` |

```ts
export type VirtualServerStatus = 'powered-on' | 'powered-off'
export const VIRTUAL_SERVER_STATUS_LABELS: Record<VirtualServerStatus, string> = {
  'powered-on': 'Powered On',
  'powered-off': 'Powered Off',
}
```

### GroupMembership (소속)

| 필드 | 타입 | 규칙 |
|------|------|------|
| `groupId` | `string` | FK → VirtualServerGroup |
| `virtualServerId` | `string` | FK → VirtualServer |

- 다대다. (`groupId`, `virtualServerId`) 쌍은 고유하다.
- 한 가상서버는 여러 그룹에 소속될 수 있다 (Clarification Q4).
- 소속 가상서버의 `deploymentZone`은 그룹의 `deploymentZone`과 같아야 한다. 선택 모달 후보 필터로 보장하고, 그룹 편집 시 배포영역 변경 차단(FR-025)으로 유지한다.
- 저장 구조: `Map<groupId, string[]>`이 아닌 단순 배열 `GroupMembership[]`로 두고 파생 함수로 조회한다(단일 출처).

### NetworkMapNode (맵 노드)

가상서버 소속 1건당 노드 1개. 노드 존재 여부는 GroupMembership에서 파생하고, 좌표만 별도로 저장한다.

| 필드 | 타입 | 규칙 |
|------|------|------|
| `groupId` | `string` | |
| `virtualServerId` | `string` | 노드 id로 사용 (`nodeId === virtualServerId`, 그룹 안에서 고유) |
| `position` | `{ x: number; y: number }` | 캔버스 좌상단 기준 px. fixture 고정. 신규 소속 노드는 결정적 자동 배치(§4) |

### NetworkMapEdge (간선)

| 필드 | 타입 | 규칙 |
|------|------|------|
| `id` | `string` | `edge-001` 형식. 카운터 증가 |
| `groupId` | `string` | |
| `sourceId` | `string` | 출발 가상서버 id. `sourceId !== targetId` (자기 연결 차단) |
| `targetId` | `string` | 도착 가상서버 id |
| `style` | `EdgeStyle` | 아래 |
| `endpoints` | `ConnectionEndpointPair[]` | 1개 이상 |

- 고유성: 같은 `groupId` 안에서 (`sourceId`, `targetId`) 방향 쌍은 하나만 존재한다(FR-045). 반대 방향 (`targetId`, `sourceId`)은 별도 간선으로 허용한다.
- 그룹 삭제 시 그 그룹의 간선 전체 삭제. 소속 해제 시 `sourceId` 또는 `targetId`가 해제 대상인 간선 전체 삭제(FR-034).

### EdgeStyle

| 필드 | 타입 | 기본값(신규 간선) | 옵션 |
|------|------|------------------|------|
| `color` | `string` | `'#525252'` | `#RRGGBB` 6자리 hex, 대문자 저장 |
| `width` | `number` | `1` | 정수 ≥ 1 |
| `lineType` | `'solid' \| 'dashed' \| 'dotted'` | `'solid'` | 실선·파선·점선 |
| `shape` | `'straight' \| 'curved' \| 'orthogonal'` | `'straight'` | 직선·곡선·직각 |
| `arrow` | `'forward' \| 'backward' \| 'both' \| 'none'` | `'forward'` | 정방향·역방향·양방향·없음 |

옵션 집합은 spec Q10 [제안] 값이다. 확정 시 라벨 상수만 바꾼다.

### ConnectionEndpointPair (연결 행)

| 필드 | 타입 | 규칙 |
|------|------|------|
| `sourceIp` | `string` | 출발 가상서버의 `ipAddresses` 중 하나 |
| `sourcePort` | `number` | 정수 1~65535 |
| `targetIp` | `string` | 도착 가상서버의 `ipAddresses` 중 하나 |
| `targetPort` | `number` | 정수 1~65535 |

- 한 간선 안에서 (`sourceIp`,`sourcePort`,`targetIp`,`targetPort`) 4-tuple은 중복 불가(US5 시나리오 9).
- 맵 라벨 표기: `${targetIp}:${targetPort}` (Figma 15:183542의 `10.0.0.245:80`은 단일 라벨). 연결 행이 2개 이상이면 첫 행 라벨 뒤에 ` 외 N` 을 붙인다. [제안]
- 상세 표 "연결 (IP:PORT)" 컬럼: 해당 가상서버가 `sourceId`인 간선의 모든 행을 `${targetIp}:${targetPort}`로, `targetId`인 간선의 모든 행을 `${sourceIp}:${sourcePort}`로 모아 쉼표 join. 없으면 `-`. [제안: 양쪽 모두 표시]

### GroupActionHistory (행위 이력)

**정의하지 않는다.** Clarification Q3에 따라 범위 제외이며 탭은 `EmptyTabContent`로 채운다. 타입·fixture·repository 메서드를 만들지 않는다.

## 2. 저장 상태 vs 파생 값

repository가 보유하는 원본(저장) 컬렉션은 4개다.

| 컬렉션 | 원본 |
|--------|------|
| `groups: VirtualServerGroup[]` | ✅ |
| `virtualServers: VirtualServer[]` | ✅ (읽기 전용, 변경 메서드 없음) |
| `memberships: GroupMembership[]` | ✅ |
| `nodePositions: NetworkMapNode[]` | ✅ |
| `edges: NetworkMapEdge[]` | ✅ |

파생 값은 컴포넌트나 `model/` 순수 함수에서 계산하고 저장하지 않는다.

| 파생 값 | 계산 |
|--------|------|
| 그룹의 소속 가상서버 목록 | `memberships.filter(m => m.groupId === id).map(→ virtualServers)` |
| 선택 모달 후보 | `virtualServers.filter(v => v.deploymentZone === group.deploymentZone && !member(v))` |
| 가상서버의 연결 컬럼 문자열 | §1 ConnectionEndpointPair 규칙 |
| 맵 노드 집합 | 소속 가상서버 × `nodePositions` (좌표 없으면 자동 배치) |
| 소속 해제 시 삭제될 간선 개수 | `edges.filter(e => e.groupId===g && (e.sourceId===v \|\| e.targetId===v)).length` |
| 편집 폼 배포영역 비활성 여부 | 소속 수 > 0 |

## 3. 검증 규칙

### 그룹 폼 (GroupFormDraft)

```ts
interface GroupFormDraft { deploymentZone: string; name: string; enabled: boolean; description: string }
isGroupDraftSubmittable(d) = d.deploymentZone !== '' && d.name.trim() !== ''
```
저장 시 `name.trim()`, `description.trim()` 적용.

### 연결 정보 모달 (EdgeFormDraft)

```ts
interface EdgeFormDraft {
  style: { color: string; width: string; lineType: LineType | ''; shape: Shape | ''; arrow: Arrow | '' }
  endpoints: { sourceIp: string; sourcePort: string; targetIp: string; targetPort: string }[]
}
```
- `color`: `/^#[0-9A-Fa-f]{6}$/`
- `width`: 정수 문자열, 값 ≥ 1
- `lineType`, `shape`, `arrow`: `''` 아님
- endpoints 길이 ≥ 1, 각 행 4필드 모두 유효(IP는 Select 옵션 중 하나, 포트 1~65535 정수)
- endpoints 4-tuple 중복 없음 → 중복이면 저장 차단 + 해당 행 오류 표시
- 위 전부 통과 시에만 저장 버튼 활성

### 간선 생성 (맵)

- `sourceId === targetId` → 차단 안내
- 같은 방향 간선 존재 → 기존 간선의 연결 정보 수정 모달 열기

## 4. 결정적 규칙

- **ID**: 카운터 기반. 초기 카운터는 fixture 최대 번호. `Math.random`, `crypto.randomUUID` 금지.
- **날짜**: 신규 생성 `createdAt`만 현재 시각 사용(020·014 선례). fixture는 리터럴.
- **자동 배치**: 좌표 없는 노드는 기존 노드 최대 y 아래 행에 `x = 80 + 160 * (index % 6)`, `y = rowY` 식으로 배치. 인덱스는 소속 순서. 저장 시 `nodePositions`에 기록한다.
- **초기 fixture 규모**: 그룹 12건(페이지네이션 2페이지 검증), 배포영역 3종(`vcenter-43`, `vcenter-44`, `openstack-01`), 가상서버 18건, 첫 그룹은 Figma 15:183542와 동일한 5노드·5간선(양방향 1쌍 포함) 구성.

## 5. 상태 전이

### 맵 편집 draft

```
[saved] --enter map--> [draft = clone(saved)] 
[draft] --간선 삭제 / 연결 생성+모달 저장 / 연결 정보 수정 저장 / 노드 드래그--> [draft*, dirty=true]
[draft*] --저장--> repository.saveNetworkMap(groupId, draft) --> [saved' = draft, dirty=false]
[draft*] --취소--> [draft = clone(saved), dirty=false]
[draft*] --이탈 시도--> AlertDialog(폐기 확인) --확인--> navigate / --취소--> stay
```

### 연결 정보 모달 draft

```
open(edge | newEdgeSeed) → EdgeFormDraft (문자열 필드)
저장(valid) → onSubmit(NetworkMapEdge) → 맵 draft에 upsert → close
취소/X → close, 맵 draft 불변. 신규 간선 seed였다면 간선 미생성
```

### 소속 해제

```
체크 n개 → 삭제 클릭 → AlertDialog("가상서버 n대 소속 해제, 연결 k개 삭제") → 확인
→ repository.removeMembers(groupId, ids) : memberships·nodePositions·edges 저장본 즉시 갱신 (맵 draft 미경유)
```

---

# Phase 2 — API 연동 데이터 모델 (2026-09-09)

Phase 1 §1~§5는 이력으로 보존한다. 아래는 API 연동 시 개정되는 부분만 기술한다. DTO는 [contracts/api-contract.md](./contracts/api-contract.md) §1~§4.

## 6. 계층

```
DTO (api/vsgApi.ts, 전 필드 optional) --mapper(api/vsgMapper.ts, MappingError)--> 도메인 (types/virtualServerGroup.ts) --> UI/셀렉터/draft
```
DTO를 컴포넌트가 직접 참조하지 않는다. mapper는 필수 구조(식별자·배열)만 검증하고 선택 필드는 `undefined` 또는 `''`로 통과시킨다. `0`·`false`·빈 배열은 값이다.

## 7. 개정 엔티티

| 엔티티 | Phase 1 | Phase 2 | DIFF |
|---|---|---|---|
| `VirtualServerGroup.id` | `vsg-###` | `string`(서버 int64를 문자열로) | 001 |
| `VirtualServerGroup.deploymentZone` | fixture 문자열 | `deployZone` 매핑, 옵션은 deploy-zones `name` | 003·004 |
| `VirtualServerGroup.createdAt` | `YYYY-MM-DD HH:mm:ss` 저장 | date-time → 동일 포맷 표시(D-10) | 003 |
| `VirtualServerGroup.memberCount` | 소속 배열 길이 파생 | 서버 `memberCount`(number 또는 undefined) — FR-025 게이트. undefined면 배포영역 Select 비활성 | 020 |
| `VirtualServer` | 전역 컬렉션 | **제거** → `GroupMember`·`CandidateServer`로 대체 | 005·006 |
| `GroupMember` (신규) | — | `{ memberId: string; serverId: string; deploymentZone: string; name: string; host: string; ip: string; connections: string[]; status: VirtualServerStatus }` | 005 |
| `CandidateServer` (신규) | — | `{ serverId; deploymentZone; name; ip; status }` | 006 |
| `VirtualServerStatus` | `'powered-on' / 'powered-off'` | `+ 'unknown'`(원문 `raw` 병기) — `ACTIVE→powered-on`, `SHUTOFF→powered-off`, 그 외 unknown | 016 |
| `GroupMembership` | 저장 컬렉션 | **제거**(서버 `servers` 응답이 소속 그 자체) | 015 |
| `NetworkMapNode` | `{groupId, virtualServerId, position}` 저장 | `{ serverId; name; ip; status; position }` — position은 `autoLayoutNodes`가 매 조회 시 계산(비저장) | 008 |
| `NetworkMapEdge` | `{id, groupId, sourceId, targetId, style, endpoints[]}` 저장 | `{ id: source + '->' + target; sourceId; targetId; style: EdgeStyle(항상 DEFAULT, 비저장); endpoints: ConnectionEndpoint[] }` | 009·011·019 |
| `ConnectionEndpointPair` | `{sourceIp, sourcePort, targetIp, targetPort}` | `ConnectionEndpoint = { apiEdgeId?: string; sourceIp; sourcePort; targetIp; targetPort; raw?: { source: string; target: string } }` — `raw`는 파싱 실패 시 원문(읽기 전용, 저장 시 그대로 전송) | 011 |
| `EdgeStyle` | 저장·편집 | 표시 전용 상수 `DEFAULT_EDGE_STYLE`. 모달 필드 비활성 | 009 |
| `GroupActionHistory` | 미정의 | 미정의 유지(API `HistoryRow` 존재하나 미연결) | 012 |
| `DeployZoneOption` (신규) | — | `{ name; provider; configured }` | 004 |

## 8. 직렬화 규칙 (endpoint)

- 저장: `sourceEndpoint = sourceIp + ':' + sourcePort`, `targetEndpoint = targetIp + ':' + targetPort`. 행이 `raw`를 가지면 `raw.source`/`raw.target`을 그대로 전송(유실 방지).
- 읽기: 마지막 `:` 기준으로 분리, 포트가 1~65535 정수이고 IP가 비어 있지 않으면 성공. 실패 시 `raw` 보존, 모달에서 해당 행은 읽기 전용 + "형식 확인 필요" 표시.
- 그룹핑 키: `sourceServerId + '->' + targetServerId`. 같은 키의 API 간선을 하나의 UI 간선으로 모으고 API `id`를 행의 `apiEdgeId`로 보존한다.

## 9. 검증 규칙 개정

- 그룹 폼: Phase 1 유지(배포영역·그룹명 필수, trim). 배포영역 변경 가능 조건 = `memberCount === 0`.
- 연결 정보 모달: 스타일 5필드 검증 **비활성**(필드 비활성). 연결 행 검증(IP ∈ 노드 ip 1개, 포트 1~65535, 4-tuple 중복 금지, ≥1행) 유지. `raw` 행은 검증 대상에서 제외하고 저장 시 원문 전송.
- 간선 생성: 자기 연결 차단, 같은 (source,target) 존재 시 기존 간선 모달 열기, 반대 방향 허용 — UI 간선(그룹핑 결과) 기준.

## 10. 상태 배치 (Phase 2)

| 상태 | 도구 |
|---|---|
| 그룹 목록·상세·소속·후보·맵·배포영역 | TanStack Query 캐시(api-query-contract §1) |
| 목록 검색어·정렬·페이지·선택 행·하단 탭 | 페이지 로컬 useState + Table 훅(변경 없음) |
| 그룹 폼·선택 모달·연결 정보 모달 draft | 모달 로컬(변경 없음) |
| 맵 draft(edges, dirty) | `useNetworkMapDraft(saved from query)` — dirty면 refetch 무시 |
| mutation 진행·오류 | 각 mutation 훅 `isPending`/`error` → 모달·다이얼로그 표시 |

## 11. 상태 전이 개정

- 그룹 생성/편집: 저장 클릭 → pending(버튼 로딩, 닫기 차단) → 성공: invalidate·닫기 / 실패: draft 유지 + message.
- 소속 해제(복수): 확인 → memberId 순차 DELETE → 각 성공 반영 → 첫 실패에서 중단, 다이얼로그에 완료/실패 목록 → 닫으면 invalidate 결과 표시.
- 맵 저장: 저장 클릭 → PUT → 성공: 응답으로 캐시 갱신 → `markSaved` / 실패: draft·dirty 유지 + message. 취소: `reset()`. 이탈: dirty면 확인 다이얼로그(기존).
