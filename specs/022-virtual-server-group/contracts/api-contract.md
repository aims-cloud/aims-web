# API 계약: 가상서버 그룹 (Phase 2 — API 연동)

**Feature**: 022-virtual-server-group Phase 2 | **작성일**: 2026-09-09 | **기준**: Swagger `/v3/api-docs` 태그 `토폴로지 > 가상서버 그룹`(2026-09-09 실측) + `토폴로지 > 통합 토폴로지`의 `deploy-zones` | **공통**: 023 `apiClient`(Bearer 자동 주입, envelope `{success,data,message}` 언래핑, 401/403 갱신 1회, `ApiError(status,message,{code,body})`)

Swagger에는 required·nullable·enum·오류 응답 스키마가 **하나도 기재되지 않았다**(전 필드 optional, 200 응답만 정의). 따라서 필수·nullable 판단은 실측 후 mapper에서 확정하고, 이 문서는 "필수(UI 동작에 필요)"를 기준으로 표기한다. 인증 정보·토큰은 어디에도 기록하지 않는다.

## 0. Endpoint 목록 (12개)

| # | Method | Path | operationId | 용도 | 화면 |
|---|---|---|---|---|---|
| 1 | GET | `/api/v1/vm-groups` | listGroups | 그룹 목록(전체, 파라미터 없음) | 목록 |
| 2 | POST | `/api/v1/vm-groups` | createGroup | 그룹 생성 | 생성 모달 |
| 3 | GET | `/api/v1/vm-groups/{groupId}` | getGroup | 그룹 상세(GroupSummary 동일 스키마) | 상세·하단 패널 |
| 4 | PUT | `/api/v1/vm-groups/{groupId}` | updateGroup | 그룹 편집(전체 교체) | 편집 모달 |
| 5 | DELETE | `/api/v1/vm-groups/{groupId}` | deleteGroup | 그룹 삭제 | 삭제 다이얼로그 |
| 6 | GET | `/api/v1/vm-groups/{groupId}/servers` | listServers | 소속 가상서버 목록(실시간 상태) | 상세 가상서버 탭·하단 패널 |
| 7 | POST | `/api/v1/vm-groups/{groupId}/servers` | addServers | 가상서버 추가(복수) | 선택 모달 저장 |
| 8 | DELETE | `/api/v1/vm-groups/{groupId}/servers/{memberId}` | removeServer | 가상서버 제거(단건) | 해제 다이얼로그 |
| 9 | GET | `/api/v1/vm-groups/{groupId}/candidates` | listCandidates | 추가 후보("배포영역의 OpenStack 서버 중 미담김 항목") | 선택 모달 목록 |
| 10 | GET | `/api/v1/vm-groups/{groupId}/network-map` | getNetworkMap | 네트워크 맵(노드·방향성 간선) | 맵 화면 |
| 11 | PUT | `/api/v1/vm-groups/{groupId}/network-map` | saveNetworkMap | 맵 저장("연결 전체 교체") | 맵 저장 버튼 |
| 12 | GET | `/api/v1/vm-groups/{groupId}/histories` | getHistories | 행위 이력 | **미사용**(디자인 미확정, VSG-API-UI-DIFF-012) |
| + | GET | `/api/v1/topology/deploy-zones` | — | 배포영역 목록 | 생성·편집 모달 Select |

미사용: `/api/v1/dashboards/topology/vm-groups`(대시보드 세대), `/api/v1/vms*`(VM 관리 — 그룹과 무관).

## 1. 그룹

```ts
interface GroupSummaryResponse {          // 목록 항목 = 상세 응답 (동일 스키마)
  id?: number                              // int64 — 라우트 파라미터·query key (문자열 변환)
  deployZone?: string                      // 배포영역 name (DeployZone.name)
  name?: string
  description?: string
  enabled?: boolean
  createdBy?: string
  createdAt?: string                       // date-time, 시간대 미기재 → 로컬 표시
  memberCount?: number                     // int32 — 배포영역 변경 제한 판정(FR-025)
  connectionCount?: number                 // int32 — 화면 요구 없음(미표시)
}
interface GroupRequest { deployZone?: string; name?: string; description?: string; enabled?: boolean }
```
- 목록: query 파라미터 없음 → 검색·정렬·페이지네이션은 **클라이언트**(FR-012 유지).
- 생성·편집 응답 `data: GroupSummary`. 삭제 `data: object`(Void).
- 필수(UI): `id` number, `name`·`deployZone` string. `description`·`createdBy` 부재는 `-`. `memberCount` 부재 시 배포영역 Select를 활성으로 두지 않고 **비활성 + "소속 정보 확인 불가"**(추측 금지).

## 2. 배포영역

`GET /api/v1/topology/deploy-zones` → `DeployZone { name, provider, configured }[]`. 옵션 값 = `name`, `configured=false`는 `name (미설정)` 라벨. id 없음.

## 3. 소속 가상서버 · 후보

```ts
interface GroupServerResponse {           // GET /servers
  memberId?: number                        // int64 — 제거 API 경로 파라미터
  serverId?: string                        // OpenStack 서버 UUID — 노드·간선 참조 키
  deployZone?: string
  vmName?: string
  host?: string
  ip?: string                              // 단일 문자열
  connections?: string[]                   // 서버가 계산한 연결 표시 문자열 목록 (형식 미기재)
  status?: string                          // 자유 문자열(실측 예: "ACTIVE")
}
interface CandidateServerResponse { serverId?: string; deployZone?: string; vmName?: string; ip?: string; status?: string }
interface AddServersRequest { serverIds?: string[] }
```
- 추가: `POST /servers { serverIds }` → Void. 제거: `DELETE /servers/{memberId}` **단건**(복수 해제는 순차 호출).
- 후보: 서버가 배포영역 필터를 수행. "미담김"의 범위(현재 그룹만 제외 vs 모든 그룹 제외)는 미기재 → **미확정**(DIFF-006).

## 4. 네트워크 맵

```ts
interface NetworkMapResponse { groupId?: number; nodes?: NetworkNodeResponse[]; edges?: NetworkEdgeResponse[] }
interface NetworkNodeResponse { serverId?: string; vmName?: string; ip?: string; status?: string }     // 좌표 없음
interface NetworkEdgeResponse { id?: number; sourceServerId?: string; sourceEndpoint?: string; targetServerId?: string; targetEndpoint?: string }
interface NetworkMapRequest { edges?: EdgeRequestBody[] }                                           // 노드 미전송
interface EdgeRequestBody { sourceServerId?: string; sourceEndpoint?: string; targetServerId?: string; targetEndpoint?: string }
```
- 저장 = `PUT /network-map { edges }` "연결 전체 교체". 응답 `data: NetworkMap`(저장 결과).
- **API가 지원하지 않는 것**: 노드 좌표, 간선 스타일(색·두께·선 종류·형태·화살표 방향), 간선 단위의 다중 endpoint 배열. 간선 1건 = (source, sourceEndpoint, target, targetEndpoint) 한 쌍.
- `sourceEndpoint`/`targetEndpoint` 문자열 형식 미기재(IP:PORT 여부) → **미확정**(DIFF-008).
- 참고: 태그 `통합 토폴로지`의 `NetworkNode`와 이름이 같은 스키마다. 024에서 "문서 충돌"로 판정한 `NetworkNode{serverId,vmName,ip,status}`의 실제 소유자는 **이 vm-groups 맵 노드**다(024 api-ui-differences DIFF-012 보강 근거).

## 5. 행위 이력 (미사용)

`HistoryRow { id, performedBy, clientIp, target, action, result, detail, startedAt, completedAt }`. Figma에 탭 내용 디자인이 없어(022 Clarification 3) 이번 단계에서는 연결하지 않는다.

## 6. 오류·인증

- 미인증·만료·권한 부족: 023 실측대로 **403 빈 body** → client가 갱신 1회 후 재시도, 잔여 403은 "권한 없음".
- 404: `{success:false, message}` 예상(023 `/users` 실측 형태) — 그룹 상세·맵 진입 시 "그룹을 찾을 수 없음" 상태.
- 400/409(중복 이름·존재하지 않는 serverId 등): **스키마 미기재** → 서버 `message`를 그대로 표시하고 화면 유지. 그룹명 중복 규칙은 서버 소관(FR-021 "클라이언트 중복 미차단" 유지).
- 재시도: 401/403/404·MappingError 무재시도, 그 외 1회(010·024 선례). 변경 요청(POST/PUT/DELETE)은 client 기본(`retryOnAuthFailure` GET 전용)으로 재시도 없음.

## 7. Query·Mutation 설계 (TanStack Query — 프로젝트 규칙)

| Key | fetch → map | enabled / 비고 |
|---|---|---|
| `['vm-groups','list']` | listGroups → `VirtualServerGroup[]` | 목록·하단 패널 |
| `['vm-groups','group', id]` | getGroup | 상세·맵 헤더 |
| `['vm-groups','servers', id]` | listServers → `GroupMember[]` | 상세 탭·하단 패널·해제 |
| `['vm-groups','candidates', id]` | listCandidates | 선택 모달 열릴 때만 |
| `['vm-groups','network-map', id]` | getNetworkMap → `{nodes, edges}` (간선 그룹핑·좌표 계산은 mapper/selector) | 맵 화면 |
| `['vm-groups','deploy-zones']` | deploy-zones | 생성·편집 모달 |

Mutation → invalidate: create/update/delete → `list`(+`group`); addServers/removeServer → `servers`·`network-map`·`list`(memberCount); saveNetworkMap → 응답으로 `network-map` setQueryData + `servers`(connections). `refetchInterval` 없음. 새로고침(FR-006) = 해당 key `refetch`.

기존 `VirtualServerGroupRepository`(동기 인터페이스 + `useSyncExternalStore`)는 HTTP로 구현할 수 없어 **query 훅으로 대체**한다(VSG-API-UI-DIFF-015). 도메인 타입(`types/virtualServerGroup.ts`)은 mapper 출력 형태로 유지·개정한다.
