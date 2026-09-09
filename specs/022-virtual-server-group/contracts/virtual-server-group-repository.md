# Contract: VirtualServerGroupRepository

> **Phase 2(2026-09-09)**: 이 인터페이스와 fixture 구현은 API 연동에서 TanStack Query 훅으로 대체된다(VSG-API-UI-DIFF-015, [api-query-contract.md](./api-query-contract.md)). 아래 내용은 Phase 1 이력이다.

**Feature**: 022-virtual-server-group | 파일: `src/features/virtual-server-group/repository/virtualServerGroupRepository.ts` (interface), `fixtureVirtualServerGroupRepository.ts` (구현)

## 1. 인터페이스

```ts
export interface VirtualServerGroupSnapshot {
  groups: VirtualServerGroup[]
  virtualServers: VirtualServer[]
  memberships: GroupMembership[]
  nodePositions: NetworkMapNode[]
  edges: NetworkMapEdge[]
}

export interface GroupInput {          // 생성·편집 공통 (trim 적용 전 원본을 받지 않는다)
  deploymentZone: string
  name: string
  enabled: boolean
  description: string
}

export interface NetworkMapInput {
  nodes: NetworkMapNode[]              // 그룹 소속 전체 노드 좌표
  edges: NetworkMapEdge[]              // 그룹 간선 전체 (교체)
}

export interface VirtualServerGroupRepository {
  getSnapshot(): VirtualServerGroupSnapshot
  subscribe(listener: () => void): () => void

  createGroup(input: GroupInput): VirtualServerGroup
  updateGroup(id: string, input: GroupInput): VirtualServerGroup | undefined
  removeGroup(id: string): void

  addMembers(groupId: string, virtualServerIds: string[]): void
  removeMembers(groupId: string, virtualServerIds: string[]): void

  saveNetworkMap(groupId: string, input: NetworkMapInput): void
}
```

가상서버 자체를 변경하는 메서드는 **없다**(FR-007, SC-006).

## 2. 메서드 계약

| 메서드 | 사전조건 | 효과 | 사후조건 / 반환 |
|--------|---------|------|----------------|
| `getSnapshot` | — | 없음 | 마지막 `emit` 이후 동일 참조 반환(useSyncExternalStore 안정성) |
| `subscribe` | — | listener 등록 | unsubscribe 함수. 모든 변경 메서드는 성공 시 listener 1회 호출 |
| `createGroup` | `input.name.trim() !== ''`, `deploymentZone !== ''` (UI가 보장) | `groups`에 추가. `id = nextGroupId()`, `createdBy='관리자'`, `createdAt=formatDateTime(now)`, name/description trim | 생성된 그룹 반환 |
| `updateGroup` | id 존재 | 해당 그룹의 4필드 교체(id·createdBy·createdAt 유지). **배포영역 변경은 소속이 0일 때만 허용**: 소속 > 0이고 `deploymentZone`이 다르면 기존 값 유지(UI 비활성이 1차 방어, repository는 2차 방어) | 갱신 그룹, 미존재 시 `undefined` |
| `removeGroup` | — | `groups`·`memberships`·`nodePositions`·`edges`에서 `groupId === id` 전부 제거. `virtualServers` 불변 | 미존재 id는 no-op(emit 안 함) |
| `addMembers` | 그룹 존재 | 이미 소속인 id는 무시(중복 방지). 새 소속마다 `memberships` 추가 + `nodePositions`에 자동 배치 좌표 추가(data-model §4) | 추가 0건이면 emit 안 함 |
| `removeMembers` | 그룹 존재 | 해당 (groupId, vsId) 소속 제거, 좌표 제거, `sourceId` 또는 `targetId`가 해당 vsId인 그룹 간선 제거 | `virtualServers` 불변 |
| `saveNetworkMap` | 그룹 존재. `edges`는 FR-045 고유성·`sourceId!==targetId`·endpoints ≥ 1을 만족(UI가 보장) | 그룹의 `nodePositions`·`edges`를 입력으로 **교체**. 소속이 아닌 노드 id를 참조하는 간선·좌표는 버린다 | |

## 3. 결정성

- ID: `vsg-###`, `edge-###` 카운터. 초기값 = fixture 최대 번호. `Math.random`/`randomUUID` 금지.
- fixture 초기 데이터는 모듈 로드 시 리터럴로 구성 → 브라우저 리로드 = 초기화(FR-006). 새로고침 버튼은 repository를 건드리지 않는다.
- `createdAt`은 신규 생성 시에만 `new Date()` 사용.

## 4. 주입 규약

```ts
/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다. */
const virtualServerGroupRepository: VirtualServerGroupRepository = fixtureVirtualServerGroupRepository
```
- `pages/VirtualServerGroupPage.tsx`, `pages/VirtualServerGroupDetailPage.tsx`, `pages/VirtualServerNetworkMapPage.tsx` 각 상단에 선언.
- `features/**/components/*`는 repository도 fixture도 import하지 않고 props로 데이터·콜백을 받는다.
- 파생 조회(소속 목록·후보·연결 문자열·삭제될 간선 수)는 `model/virtualServerGroupSelectors.ts` 순수 함수가 스냅샷을 입력으로 계산한다.

## 5. 셀렉터 계약 (`model/virtualServerGroupSelectors.ts`)

```ts
selectGroup(s, groupId): VirtualServerGroup | undefined
selectMembers(s, groupId): VirtualServer[]                       // 소속 순서 유지
selectCandidates(s, groupId): VirtualServer[]                    // 같은 배포영역 ∧ 미소속
selectGroupEdges(s, groupId): NetworkMapEdge[]
selectNodes(s, groupId): NetworkMapNode[]                        // 소속 × 좌표(없으면 자동 배치)
selectConnectionText(s, groupId, vsId): string                   // 'ip:port, ip:port' | '-'
countEdgesTouching(s, groupId, vsIds): number
selectDeploymentZones(s): string[]                               // 정렬된 distinct
```
