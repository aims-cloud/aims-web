# Query·Mutation 계약: 가상서버 그룹 (Phase 2)

**Feature**: 022-virtual-server-group | **작성일**: 2026-09-09 | **의존**: [api-contract.md](./api-contract.md), 023 `src/shared/api`(apiClient·ApiError), `@tanstack/react-query` 5 | **선례**: 010 `alarmQueries.ts`, 024 `topologyQueries.ts`

## 1. Query keys (`api/vsgQueries.ts`)

```ts
export const vsgKeys = {
  all: ['vm-groups'] as const,
  list: ['vm-groups', 'list'] as const,                                   // 검색·정렬·페이지는 클라이언트 → key 미포함
  group: (groupId: string) => ['vm-groups', 'group', groupId] as const,
  servers: (groupId: string) => ['vm-groups', 'servers', groupId] as const,
  candidates: (groupId: string) => ['vm-groups', 'candidates', groupId] as const,
  networkMap: (groupId: string) => ['vm-groups', 'network-map', groupId] as const,
  deployZones: ['vm-groups', 'deploy-zones'] as const,                    // 024와 endpoint는 같지만 feature 간 import 금지 → 별도 key
}
export const GROUP_ID_PATTERN = /^\d+$/                                   // int64 라우트 파라미터 가드
```

`groupId`는 라우트·key에서 문자열, 요청 경로에 그대로 사용한다(int64 정밀도 손실 방지를 위해 `Number()` 변환 후 재직렬화하지 않음).

## 2. 조회 훅 (`hooks/useVsgQueries.ts`)

| 훅 | key | queryFn → mapper | enabled | 옵션 |
|---|---|---|---|---|
| `useGroupsQuery()` | `list` | `fetchGroups` → `mapGroups` | 항상 | `retry: shouldRetry`, focus/reconnect refetch off |
| `useGroupQuery(groupId)` | `group(id)` | `fetchGroup` → `mapGroup` | `GROUP_ID_PATTERN.test(id)` | 404 → not-found 상태 |
| `useGroupMembersQuery(groupId)` | `servers(id)` | `fetchGroupServers` → `mapMembers` | id 유효 | 상세·하단 패널 공유(중복 요청 없음) |
| `useCandidatesQuery(groupId, open)` | `candidates(id)` | `fetchCandidates` → `mapCandidates` | id 유효 && 모달 open | 모달 닫히면 요청 없음 |
| `useNetworkMapQuery(groupId)` | `networkMap(id)` | `fetchNetworkMap` → `mapNetworkMap` | id 유효 | 맵 페이지·해제 다이얼로그 간선 개수 |
| `useDeployZonesQuery()` | `deployZones` | `fetchDeployZones` → `mapDeployZones` | 폼 모달 open | |

공통: `refetchOnWindowFocus:false`, `refetchOnReconnect:false`, `refetchInterval` 없음(FR-068). 새로고침 버튼 = 해당 화면 key `refetch()`.

## 3. 변경 훅 (`hooks/useVsgMutations.ts`) 과 invalidate 매트릭스

| 훅 | 요청 | 성공 시 캐시 처리 | 실패 시 |
|---|---|---|---|
| `useCreateGroup()` | `POST /vm-groups` GroupRequest | `invalidate(list)`; 응답 GroupSummary는 `setQueryData(group(id))` | 모달 유지 + message |
| `useUpdateGroup(groupId)` | `PUT /vm-groups/{id}` GroupRequest(4필드 전체) | `setQueryData(group)`, `invalidate(list)` | 모달 유지 + message |
| `useDeleteGroup()` | `DELETE /vm-groups/{id}` | `invalidate(list)`, `removeQueries(group·servers·networkMap·candidates of id)`; 상세 화면이면 목록으로 이동 | 다이얼로그 유지 + message |
| `useAddMembers(groupId)` | `POST /servers {serverIds}` (단일 bulk) | `invalidate(servers, networkMap, candidates, list)`(memberCount) | 모달 유지 + message |
| `useRemoveMembers(groupId)` | `DELETE /servers/{memberId}` **순차** | 각 성공마다 진행 표시; 종료 시 `invalidate(servers, networkMap, candidates, list)` | 첫 실패에서 중단, `{ done: memberId[], failed: {memberId, message} }` 반환 → 다이얼로그에 표시(DIFF-025) |
| `useSaveNetworkMap(groupId)` | `PUT /network-map {edges}` (단일 전체 교체) | 응답 NetworkMap → `setQueryData(networkMap)` 후 `draft.markSaved()`; `invalidate(servers)`(connections)·`invalidate(list)`(connectionCount) | draft·dirty 유지 + message |

- 모든 mutation: `isPending` 동안 트리거 버튼 `isLoading` + 닫기 차단(중복 제출 방지). 성공 콜백(`onSuccess`)에서만 닫기·이동·완료 처리.
- Optimistic update 없음. 변경 요청은 client 기본(GET 외 재시도 없음).
- VM 삭제 API(`/api/v1/vms/*`)는 이 feature에서 호출·import하지 않는다(DIFF-024).

## 4. 오류 분류

```ts
type VsgErrorKind = 'forbidden' | 'not-found' | 'network' | 'contract' | 'server' | 'unknown'
classifyVsgError(error)  // MappingError→contract, ApiError 403→forbidden, 404→not-found, 0→network, 그 외→server
vsgErrorMessage(error, fallback?)  // server: ApiError.message(서버 message) 우선, 없으면 종류별 한국어 기본 문구; contract: 필드명 포함
```

화면 상태: 목록/상세/맵 — `loading | not-found | forbidden | error(+retry) | empty | data`. 상세·맵의 `not-found`는 Phase 1 "그룹을 찾을 수 없습니다" 화면 재사용(DIFF-022).

## 5. 맵 저장 데이터 vs draft

```
useNetworkMapQuery(id).data  ──(saved, 참조 변경)──▶  useNetworkMapDraft(saved)
                                                        ├─ dirty=false: saved 변경 시 draft 재동기화(refetch 반영)
                                                        ├─ dirty=true : saved 변경 무시(미저장 draft 보호)
                                                        ├─ upsertEdge/removeEdge (연결 정보 모달·컨텍스트 메뉴) → dirty=true
                                                        ├─ reset()  = 취소 → clone(saved)
                                                        └─ markSaved() ← useSaveNetworkMap onSuccess(setQueryData 후)
```
저장은 단일 PUT이므로 부분 성공이 없다. 서버 원자성은 가정하지 않으며 응답 NetworkMap을 최종 상태로 신뢰한다(DIFF-013·026). 해제 다이얼로그의 "연결된 간선 N개" 안내는 `networkMap` 캐시에서 계산하고, 캐시가 없으면 개수를 표시하지 않는다(추측 금지).

## 6. 차이 주석 위치 (코드 ↔ api-ui-differences)

| 파일 | DIFF |
|---|---|
| `api/vsgApi.ts` | 001(ID), 024(VM 삭제 API 미사용 주석) |
| `api/vsgMapper.ts` | 003, 005, 008(자동 배치), 010(노드 없는 간선 제외), 011(그룹핑·직렬화), 016, 017, 029 |
| `api/vsgQueries.ts` | 002(클라이언트 검색), 014(오류), 026(충돌 감지 미지원) |
| `hooks/useVsgMutations.ts` | 007, 010, 013, 021, 023, 024, 025 |
| `hooks/useNetworkMapDraft.ts` | 013(refetch vs draft) |
| `components/VirtualServerGroupFormModal.tsx` | 004, 020, 028 |
| `components/VirtualServerPickerModal.tsx` | 006 |
| `components/GroupMemberTable.tsx`·`VirtualServerGroupBottomPanel.tsx` | 005, 012 |
| `components/MemberDetachDialog.tsx` | 010, 025 |
| `components/EdgeInfoModal.tsx` | 009, 011, 017 |
| `components/VirtualServerGroupToolbar.tsx`·`NetworkMapContextMenu.tsx` | 027, 018 |
| `pages/*` | 001, 015, 019, 021, 022 |
