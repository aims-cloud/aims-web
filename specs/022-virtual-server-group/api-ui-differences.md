# API ↔ UI 차이 대응표: 가상서버 그룹 (Phase 2)

**Feature**: 022-virtual-server-group | **작성일**: 2026-09-09 | **기준**: Figma Section 391-78169(= Phase 1 노드 1:33413·1:38091·1:51354·10:116771·15:183542·15:183754·15:183364 — 동일 확인), spec.md FR-001~054 + Clarifications 2026-09-07, contracts/api-contract.md, 현재 구현 `src/features/virtual-server-group`·`src/pages/VirtualServerGroup*Page.tsx`·`VirtualServerNetworkMapPage.tsx`

처리 원칙: API 계약·필수값·enum·서버 제약은 Swagger 기준. 기존 화면 흐름·INNOGRID UI 유지. 근거가 명확한 차이는 AI가 확정(사용자 허용). **계약 모순·의미 불명만 미확정**. API 미지원 값을 fixture·가짜 성공으로 감추지 않는다. Swagger에 있어도 화면과 무관한 기능은 추가하지 않는다. 022에 기존 DIFF ID가 없어 `VSG-API-UI-DIFF-001`부터 부여한다.

결정 상태: `판단 확정` / `유지` / `미확정(백엔드)` / `미확정(디자인)`.

## A. 식별자·데이터 접근

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VSG-API-UI-DIFF-001 | FR-005 결정적 ID · 라우트 `:groupId` | `GroupSummary.id` int64, `GroupServer.serverId` string(UUID), `GroupServer.memberId` int64, `NetworkEdge.id` int64 | fixture `vsg-###`/`vs-###`/`edge-###` ↔ 서버 숫자·UUID | **판단 확정**: 그룹 id는 `String(id)`로 라우트·key에 사용, 가상서버는 `serverId`, 소속 해제는 `memberId`. FR-005의 "결정적 ID 생성"은 서버 발급으로 대체(개정) | 라우트 `/topology/virtual-server-group/{숫자}` | `types/virtualServerGroup.ts`, 페이지 3종 |
| VSG-API-UI-DIFF-015 | FR-003 repository 경계 · research D-2 | 12 endpoint 전부 비동기 HTTP, 프로젝트 규칙 "서버 상태는 TanStack Query" | 동기 `VirtualServerGroupRepository` + `useSyncExternalStore` ↔ HTTP | **판단 확정**: `api/vsgApi.ts`·`vsgMapper.ts`·`vsgQueries.ts` + hooks(010·024 패턴)로 대체. fixture repository는 운영 경로에서 제거(fallback 금지). 셀렉터는 query 데이터 입력으로 개정. FR-003·FR-004 개정, R-3 D-2·D-3 이력 보존 | 데이터 로딩·오류 상태 신설 | `repository/*`(제거), `pages/*`(주입 1줄 → 훅) |
| VSG-API-UI-DIFF-002 | 1:33413 목록 · FR-012 검색·정렬·페이지네이션 | `listGroups` 파라미터 없음 | 서버 페이징·검색 없음 | **유지**: 클라이언트 필터·정렬·페이지네이션(`useTableSort`·`useTablePagination`) 그대로 | 없음 | `components/VirtualServerGroupTable.tsx`, `model/virtualServerGroupSearch.ts` |
| VSG-API-UI-DIFF-003 | 1:33413 7컬럼 · FR-011·FR-022 | `GroupSummary{deployZone,name,description,enabled,createdBy,createdAt,memberCount,connectionCount}` | 필드명 `deploymentZone`→`deployZone`; `createdAt` date-time 문자열; `memberCount`·`connectionCount` 추가 제공 | **판단 확정**: mapper에서 `deployZone`→도메인 `deploymentZone`, `createdAt`→로컬 `YYYY-MM-DD HH:mm:ss`(D-10 포맷터). `memberCount`는 FR-025 판정에 사용, `connectionCount`는 Figma에 없어 미표시 | 없음 | `api/vsgMapper.ts` |
| VSG-API-UI-DIFF-004 | 1:38091 배포영역 Select · FR-020 | `GET /topology/deploy-zones {name,provider,configured}`; `GroupRequest.deployZone` string | fixture 3개 문자열 ↔ 서버 목록(name) | **판단 확정**: 옵션 값 = `name`, `configured=false`는 `name (미설정)` 라벨(024 DIFF-007 준용). 미설정 선택 자체는 막지 않음(서버 소관) | 옵션 라벨 | `components/VirtualServerGroupFormModal.tsx`, `model/virtualServerGroupSelectors.ts selectDeploymentZones`(제거) |

## B. 소속 가상서버 · 후보 · 추가/해제

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VSG-API-UI-DIFF-005 | 1:51354 가상서버 탭 7컬럼 · FR-031 | `GroupServer{memberId,serverId,deployZone,vmName,host,ip,connections[],status}` — **생성 일시 없음**, `ip` 단일, `connections` 서버 계산 | ① 생성 일시 컬럼 데이터 없음 ② 연결 (IP:PORT) 컬럼을 간선에서 계산(FR-031) ↔ 서버 `connections[]` ③ `ipAddresses[]`↔`ip` | **판단 확정**: ① 생성 일시 컬럼 **제거**(값 없는 컬럼에 `-` 채우기 금지, FR-031 개정) ② `connections`를 쉼표 join으로 표시(형식은 서버 정의, 빈 배열 `-`), 간선 파생 계산 제거 ③ 단일 `ip` 표시. 하단 패널 가상서버 탭도 동일 | 컬럼 7→6 | `components/GroupMemberTable.tsx`, `VirtualServerGroupBottomPanel.tsx`, `model/virtualServerGroupSelectors.ts selectConnectionText`(제거) |
| VSG-API-UI-DIFF-016 | 상태 Badge · data-model `powered-on|powered-off` | `status` 자유 문자열(실측 예 `ACTIVE`; OpenStack enum 미기재) | 2값 ↔ 자유 문자열 | **판단 확정**: `ACTIVE`→`powered-on`(important), `SHUTOFF`→`powered-off`(neutral), 그 외→`unknown`(neutral + 원문 병기). 미지 값을 켜짐으로 취급하지 않음. `VirtualServerStatus`에 `unknown` 추가 | Badge 라벨 | `types/virtualServerGroup.ts`, `model/virtualServerGroupPresentation.ts` |
| VSG-API-UI-DIFF-006 | 10:116771 선택 모달 · FR-032 · Clarification 4(다중 그룹 소속 허용) | `listCandidates` desc "배포영역의 OpenStack 서버 중 미담김 항목" | 클라이언트 필터(같은 배포영역, 현재 그룹만 제외) ↔ 서버 필터. "미담김"이 현재 그룹 기준인지 모든 그룹 기준인지 미기재 | **판단 확정(사용자 Option A, 2026-09-09)**: 후보는 서버 응답을 그대로 사용하고 클라이언트 재필터 없음. Clarification 4 "다중 그룹 소속 허용"은 "후보 범위는 서버 정의"로 개정(FR-071). **미확정(백엔드)**: 타 그룹 소속 VM 포함 여부는 확인 요청 항목으로 유지 | 없음(모달 내 검색·선택만 보기 유지) | `components/VirtualServerPickerModal.tsx`, `selectCandidates`(제거) |
| VSG-API-UI-DIFF-007 | FR-033 저장 시 소속 + 연결 없는 노드 추가 | `POST /servers {serverIds}` → Void; 맵 노드는 `GET /network-map`이 반환 | 노드 생성은 서버 소관 | **판단 확정**: 추가 성공 시 `servers`·`network-map`·`list` invalidate. 노드 좌표는 클라이언트 자동 배치(DIFF-008) | 저장 후 로딩 | `hooks/useVsgMutations.ts`(신규) |
| VSG-API-UI-DIFF-010 | FR-034 해제 = 소속 제거 + 관련 간선 제거 + 개수 표시 | `DELETE /servers/{memberId}` 단건, Void. 서버의 간선 cascade 여부 미기재 | 복수 선택 해제 ↔ 단건 API; 간선 제거 주체 | **판단 확정**: 선택 항목을 순차 `DELETE`(실패 시 중단·실패 항목 표시). 다이얼로그 간선 개수는 현재 맵 캐시에서 계산(FR-034 유지). 완료 후 `network-map` refetch. **미확정(백엔드)**: 서버가 제거 VM의 간선을 함께 삭제하는지 — 클라이언트는 mapper에서 노드 없는 간선을 방어적으로 제외 | 부분 실패 안내 | `hooks/useVsgMutations.ts`, `components/MemberDetachDialog.tsx`, `api/vsgMapper.ts` |
| VSG-API-UI-DIFF-020 | FR-025 소속 있으면 배포영역 변경 불가 · Clarification 5 | `PUT /vm-groups/{id}` `GroupRequest.deployZone` — 서버 제약 미기재; `memberCount` 제공 | 클라이언트 규칙 ↔ 서버 미기재 | **유지**: `memberCount > 0`이면 Select 비활성 + 사유 안내(기존). `memberCount` 부재 시에도 비활성(추측 금지). 서버가 별도 오류를 주면 message 표시 | 없음 | `components/VirtualServerGroupFormModal.tsx` |

## C. 네트워크 맵

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VSG-API-UI-DIFF-008 | 15:183542 맵 · FR-040 · data-model NetworkMapNode.position | `NetworkNode{serverId,vmName,ip,status}` **좌표 없음**, `NetworkMapRequest{edges}` 노드 미전송 | 좌표 저장 불가 | **판단 확정**: 좌표는 클라이언트가 결정적 자동 배치(기존 규칙 `x = 80 + 160*(index%6)`, serverId 정렬 순)로 매 조회 시 계산. 노드 드래그는 Phase 1부터 범위 밖이라 영향 없음. `nodePositions` 저장 컬렉션 제거(data-model 개정) | 없음 | `model/networkMapGeometry.ts`(자동 배치 함수 이동), `api/vsgMapper.ts` |
| VSG-API-UI-DIFF-009 | 15:183364 연결 정보 모달 스타일 5필드 · FR-050·051 · data-model EdgeStyle | `EdgeRequest{sourceServerId,sourceEndpoint,targetServerId,targetEndpoint}` — 색·두께·선 종류·형태·화살표 **없음** | 스타일 저장 불가 | **판단 확정(미지원 → 비활성)**: 모달의 색상·두께·선 종류·형태·화살표 필드는 **비활성 + "서버 미지원(저장되지 않음)" 안내**로 레이아웃 유지(010 DIFF-004 방식). 렌더는 `DEFAULT_EDGE_STYLE`(직선·실선·1px·forward). 검증(FR-051 hex·두께)은 비활성 필드에 적용하지 않음 | 모달 상단 5필드 비활성 | `components/EdgeInfoModal.tsx`, `model/edgeForm.ts`(스타일 검증 분리) |
| VSG-API-UI-DIFF-011 | FR-045·Clarification 2 "같은 방향 여러 IP:PORT = 한 간선의 연결 행" · data-model ConnectionEndpointPair{sourceIp,sourcePort,targetIp,targetPort} | 간선 1건 = endpoint 문자열 1쌍(`sourceEndpoint`,`targetEndpoint`), 형식 미기재 | UI 간선(행 N개) ↔ API 간선 N건 | **판단 확정**: 읽기 시 같은 (sourceServerId,targetServerId)의 API 간선을 **UI 간선 1개로 그룹핑**, 각 API 간선 → 연결 행 1개. 저장 시 역변환(UI 간선 행 N → EdgeRequest N). UI 간선 id = `${source}->${target}`(API `id`는 행 단위로 보존). 자기 연결·같은 방향 중복 차단·반대 방향 허용 규칙은 UI 그룹핑으로 그대로 성립. **직렬화 확정(사용자 Option A, 2026-09-09)**: `"{ip}:{port}"`, 읽기 시 마지막 `:` 기준 분리, 파싱 실패 문자열은 읽기 전용 원문 표시하고 편집 시 재입력 요구(FR-064). 백엔드 형식 확인은 **미확정(백엔드)**로 유지 | 없음(성공 시) / 파싱 실패 시 행 읽기 전용 | `api/vsgMapper.ts`(groupEdges·toEdgeRequests), `model/edgeForm.ts` |
| VSG-API-UI-DIFF-017 | 15:183364 출발지/도착지 IP Select 옵션 · data-model `ipAddresses[]` | `NetworkNode.ip` 단일 | 다중 IP 옵션 ↔ 단일 | **판단 확정**: 옵션 = 노드 `ip` 1개(빈 값이면 옵션 없음 → 행 저장 불가 안내). `ipAddresses[]`→`ip` 개정 | Select 옵션 1개 | `components/EdgeInfoModal.tsx`, `types` |
| VSG-API-UI-DIFF-013 | FR-042·FR-054 저장 시 반영·취소 시 복원 | `PUT /network-map {edges}` "연결 전체 교체", 응답 NetworkMap | draft 전체 교체 ↔ 서버 전체 교체 | **유지**: draft 저장 = PUT 1회(edges 전체). 성공 응답으로 `network-map` 캐시 갱신 후 `markSaved`. 실패 시 draft 유지 + 서버 message. 취소는 마지막 조회/저장 상태로 복원. 이탈 가드(FR-044) 유지 | 저장 버튼 로딩 | `pages/VirtualServerNetworkMapPage.tsx`, `hooks/useNetworkMapDraft.ts` (2026-09-09 025: 결과 알림은 공통 Mutation 토스트로 이관, inline 문구 제거 — specs/025-common-mutation-toast) |
| VSG-API-UI-DIFF-018 | 15:183754 컨텍스트 메뉴 "가상서버 노드 수정"(비활성) · Clarification 3 | 노드 수정 API 없음 | — | **유지**: 비활성 | 없음 | `components/NetworkMapContextMenu.tsx` |
| VSG-API-UI-DIFF-019 | 맵 간선 `id` 발급 · `nextEdgeId()` fixture 결합 | 간선 id는 저장 응답의 `NetworkEdge.id` | 클라이언트 id 발급 ↔ 서버 발급 | **판단 확정**: draft의 새 UI 간선 id는 `${source}->${target}`(결정적), 페이지의 `nextEdgeId` import 제거 | 없음 | `pages/VirtualServerNetworkMapPage.tsx` |

## D. 그 외

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VSG-API-UI-DIFF-012 | 1:33413·1:51354 행위 이력 탭 · FR-014·FR-030 · Clarification 3 | `GET /histories` `HistoryRow{performedBy,clientIp,target,action,result,detail,startedAt,completedAt}` 존재 | Phase 1 "디자인 없음 → empty 안내" ↔ API는 존재 | **미확정(디자인)**: 탭 내용 디자인이 Figma에 없어 이번 단계 미연결(empty 안내 유지). API 존재 사실만 기록. 디자인 확정 시 별도 단계 | 없음 | `components/VirtualServerGroupBottomPanel.tsx`, `pages/VirtualServerGroupDetailPage.tsx` |
| VSG-API-UI-DIFF-014 | FR-021 필수값·중복 미차단 · Edge Cases | 400/409 오류 스키마 미기재; `GroupRequest` required 미기재 | 오류 형태 미확정 | **판단 확정**: 클라이언트 필수 검증(배포영역·그룹명) 유지, 중복은 서버 message 표시. 오류는 `classifyVsgError`(403 권한/404 없음/0 네트워크/그 외 서버 message 우선) | 모달 내 오류 문구 | `api/vsgQueries.ts`, 모달 3종 (2026-09-09 025: 결과 알림은 공통 Mutation 토스트로 이관, inline 문구 제거 — specs/025-common-mutation-toast) |
| VSG-API-UI-DIFF-021 | FR-006 새로고침·초기화 | Query refetch | fixture 불변 재조회 ↔ 서버 재조회 | **판단 확정**: 새로고침 = `list` refetch(+ 상세 화면은 `group`·`servers`·`network-map`), 화면 상태 초기화 규칙 유지 | 로딩 표시 | 페이지 3종 |
| VSG-API-UI-DIFF-022 | 라우트 진입 · Edge Cases "존재하지 않는 그룹" | `getGroup` 404 `{success:false,message}` 예상 | fixture "그룹 없음 안내" ↔ 404 | **판단 확정**: 404 → 기존 "그룹을 찾을 수 없습니다" 화면 재사용, 403 → 권한 안내, 그 외 오류 + 다시 시도 | 오류 상태 | 상세·맵 페이지 |
| VSG-API-UI-DIFF-023 | FR-024 삭제 시 그룹·멤버십·맵 제거 | `DELETE /vm-groups/{id}` Void, cascade 미기재 | 클라이언트 cascade ↔ 서버 소관 | **판단 확정**: 삭제 성공 시 `list` invalidate + 관련 key(`group`·`servers`·`network-map`) remove. cascade는 서버 소관으로 두고 검증하지 않음 | 없음 | `hooks/useVsgMutations.ts` |

## E. /speckit-clarify 2026-09-09 추가 (AI 결정)

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VSG-API-UI-DIFF-024 | FR-024 삭제 시 VM 유지 · 삭제 다이얼로그 문구 | `DELETE /vm-groups/{groupId}`만 존재. VM 삭제는 태그 `VM 관리` `DELETE /vms/{vmName}`(별도 도메인) | 그룹 삭제 ↔ VM 삭제 혼동 가능성 | **판단 확정**: 그룹 삭제 API만 호출, VM 삭제 API는 이 기능에서 절대 호출하지 않음. 다이얼로그 "가상서버는 삭제되지 않습니다" 유지(FR-070) | 없음 | `hooks/useVsgMutations.ts`, `components/VirtualServerGroupDeleteDialog.tsx` |
| VSG-API-UI-DIFF-025 | FR-034 복수 해제 | `DELETE /servers/{memberId}` 단건만, bulk 없음. `POST /servers {serverIds[]}`는 bulk | 복수 해제의 부분 실패 | **판단 확정**: 선택 순서대로 순차 호출, 첫 실패에서 중단. 성공분은 `servers`·`network-map` invalidate로 반영, 실패 항목명 + 서버 message를 다이얼로그에 표시(FR-072). 추가는 단일 요청이라 부분 실패 없음 | 다이얼로그 오류 상태 | `hooks/useVsgMutations.ts`, `components/MemberDetachDialog.tsx` |
| VSG-API-UI-DIFF-026 | FR-042·054 저장 · Edge Cases 동시 수정 | 모든 스키마에 version·updatedAt·ETag 없음, 조건부 요청 헤더 미기재 | 동시 수정 감지 불가 | **판단 확정(미지원)**: 충돌 감지·안내를 만들지 않음. last-write-wins. 저장 성공 응답(NetworkMap)을 캐시에 반영해 최종 상태를 표시(FR-073) | 없음 | `hooks/useVsgMutations.ts` |
| VSG-API-UI-DIFF-027 | 1:33413 "동작"·1:51354 "액션" 드롭다운 · Clarification 3 | 대응 API 없음(그룹 CRUD는 별도 버튼으로 이미 연결) | — | **유지**: 비활성. API 발견을 이유로 메뉴 항목을 만들지 않음 | 없음 | `components/VirtualServerGroupToolbar.tsx`, `pages/VirtualServerGroupDetailPage.tsx` |
| VSG-API-UI-DIFF-028 | FR-025 배포영역 변경 | `PUT /vm-groups/{id}` 서버 제약 미기재 | 클라이언트 규칙만 존재 | **판단 확정**: DIFF-020 유지(`memberCount > 0` 비활성). 서버가 거부하면 message 표시. 서버 규칙 확인은 요청 항목 | 없음 | `components/VirtualServerGroupFormModal.tsx` |
| VSG-API-UI-DIFF-029 | FR-045 간선 규칙 · 영속화 | 좌표·스타일 필드 없음, 간선 = endpoint 1쌍 | 영속 범위 | **판단 확정**: 좌표·스타일 비영속(DIFF-008·009), 복수 연결 행 = API 간선 N건(DIFF-011). 부분 수정 API 없음 → 전체 교체(DIFF-013) | 없음 | `api/vsgMapper.ts` |

## 미확정 요약 (백엔드·디자인 확인 필요)

1. DIFF-006 후보 목록이 타 그룹 소속 VM을 포함하는지 — UI는 서버 응답을 신뢰(Option A), 정책 문구 확정용 확인 요청.
2. DIFF-011 `sourceEndpoint`/`targetEndpoint` 서버 기대 형식 — UI는 `"{ip}:{port}"`로 진행(Option A), 다르면 직렬화 함수만 교체.
3. DIFF-010 소속 제거 시 서버의 간선 cascade 여부.
4. DIFF-012 행위 이력 탭 디자인(API는 존재).
5. 오류 응답(400/409) 형태와 그룹명 중복 규칙(DIFF-014).

## Swagger 실측 요약 (FR-034 대응 기록)

- 12 endpoint 모두 200 응답만 정의, required·nullable·enum·오류 스키마 없음.
- 목록·후보·소속·이력 전부 비페이징 배열.
- 맵 저장은 edges만, 노드 좌표·스타일 없음.
- `NetworkNode{serverId,vmName,ip,status}`는 이 태그의 맵 노드 스키마이며, 024 통합 토폴로지가 문서 충돌로 판정한 스키마의 실제 정의다(024 DIFF-012 근거 보강 — 024 문서에 상호 참조 추가).

## F. 구현 중 확인 사항 (2026-09-09 /speckit-implement)

| ID | 항목 | 내용 | 코드 위치 |
|---|---|---|---|
| VSG-API-UI-DIFF-030 | 서버 중복 간선·raw 라벨 | 같은 (source,target)에 endpoint 4-tuple까지 동일한 API 간선이 오면 행을 모두 보존(`apiEdgeId`로 구분)하고 UI 4-tuple 중복 검증이 편집 시 안내한다. 파싱 실패(raw) 행의 맵 라벨은 서버 원문을 그대로 쓴다(`:0` 위장 금지 — 브라우저 검증에서 발견·수정) | `api/vsgMapper.ts groupApiEdges`, `model/networkMapGeometry.ts edgeLabelText` |
| (기록) 503 | 024와 동일 — StrictMode 이중 마운트로 abort된 요청을 Vite dev 프록시가 503으로 기록. 직접 호출 200 | quickstart 실행 기록 |

실제 코드 주석 위치(`grep -rn VSG-API-UI-DIFF src`): 001(types·mapper), 002(vsgQueries·목록 페이지), 003(mapper), 004(mapper·FormModal), 005(types·mapper·GroupMemberTable·BottomPanel·presentation), 006(types·mapper·PickerModal), 007(useVsgMutations), 008(types·geometry·mapper), 009(types·presentation·edgeForm·EdgeInfoModal·ColorSwatchPicker), 010(mapper·useVsgMutations·DetailPage·DetachDialog), 011(types·edgeForm·mapper·EdgeInfoModal·geometry), 012(vsgApi·BottomPanel·DetailPage), 013(useVsgMutations·useNetworkMapDraft·NetworkMapToolbar·MapPage), 014(vsgQueries·FormModal), 015(selectors·페이지 3종), 016(types·mapper·presentation), 017(mapper·EdgeInfoModal), 018(ContextMenu·MapPage), 019(types·MapPage), 020(FormModal·목록/상세 페이지), 021(useVsgMutations·목록 페이지), 022(상세·맵 페이지), 023(useVsgMutations), 024(vsgApi·useVsgMutations·DeleteDialog·DetachDialog), 025(vsgApi·useVsgMutations·DetachDialog·DetailPage), 026(vsgQueries), 027(Toolbar·DetailPage), 028(FormModal), 029(mapper), 030(mapper·geometry).
