# Implementation Plan: 가상서버 그룹 UI

**Branch**: `022-virtual-server-group` | **Date**: 2026-09-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/022-virtual-server-group/spec.md`

## Summary

토폴로지 > 가상서버 그룹(`/topology/virtual-server-group`)의 목록·하단 탭 패널, 그룹 생성/편집 모달·삭제 다이얼로그, 그룹 상세(소속 가상서버 표 + 선택 모달), 그룹별 편집 가능 네트워크 맵(노드·간선·컨텍스트 메뉴·연결 정보 모달)을 fixture 기반으로 구현한다. price-policy의 목록+하단 패널+상세 이동 골격, subnet의 폼 모달 골격, network-topology의 SVG+HTML 그래프 렌더 방식과 노드 아이콘 자산을 승계한다. 저장 데이터는 하나의 repository 스냅샷(그룹·가상서버·소속·좌표·간선)이 소유하고 `useSyncExternalStore`로 구독하며, 맵은 저장 버튼까지 draft 훅에서 편집한다. 상세 결정은 [research.md](./research.md), 상태 전이는 [contracts/ui-contract.md](./contracts/ui-contract.md).

## Technical Context

**Language/Version**: TypeScript ~6.0, React 19.2, Vite 8
**Primary Dependencies**: `@innogrid/ui` 0.0.54 (Button·IconButton·SearchInput·Table+훅·Tabs·Modal·AlertDialog·DropdownMenu·Input·Textarea·Select·NumberField·Switch·Badge), react-router-dom 7 (`createBrowserRouter`, `useParams`, `useNavigate`, `useBlocker`), Tailwind CSS 4(레이아웃·간격·직접 구현 요소)
**Storage**: N/A — 메모리 fixture, repository interface 뒤. 영속화 없음(리로드 = 초기화)
**Testing**: 테스트 러너 미구성 — `npm run lint`, `npm run build`, [quickstart.md](./quickstart.md) 수동 시나리오 S1~S6
**Target Platform**: 데스크톱 브라우저 1920x1080 (Figma 기준)
**Project Type**: 웹 SPA 프론트엔드 (`src/app | features | pages | shared`)
**Performance Goals**: fixture 그룹 12·가상서버 18·간선 ≤ 20 — 즉시 렌더. 필터 결과 useMemo 참조 고정(tanstack pageIndex 리셋 방지). 캔버스 SVG 요소 수 < 100
**Constraints**: fetch/axios/localStorage 금지, `Math.random`/`randomUUID` 금지(신규 생성 `createdAt`만 `new Date()`), 신규 패키지 금지, innogrid-ui 우선(미검증 export·props 사용 금지), zustand·TanStack Query 미사용(프로젝트 관례; Phase 2에서 TanStack Query 사용으로 해제 — 아래 Phase 2 섹션), cross-feature import 금지
**Scale/Scope**: 화면 3개 + 모달 3종 + 다이얼로그 4종, 신규 파일 약 26개, 수정 파일 1개(router.tsx)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS (예외 3건 보고) | 매핑 표 research R-2: 모든 버튼·입력·표·탭·모달·다이얼로그·메뉴·뱃지·스위치·숫자 입력이 MCP + dist d.ts 검증 컴포넌트. 직접 구현은 (1) 색상 선택 팝오버 — ColorPicker·범용 Popover 부재 확인, (2) 네트워크 맵 캔버스 — 그래프 컴포넌트 부재(004 재확인), (3) 1px 세로 구분선 — Divider 부재(020·021 선례). 정의 리스트·카드·빈 탭은 기존 shared 구현 재사용. Tailwind는 레이아웃과 위 3건에만 사용 |
| II. Spec-Driven | PASS | spec + Clarifications 5건 기준. Figma-spec 충돌 3건(선택 모달 제목, 연결 정보 저장 버튼 활성 표기, 네트워크 맵 컬럼 정렬 아이콘)을 research R-1에 기록하고 스펙 우선 판정. API 없음 → Swagger 대조 대상 없음. 미확정(Q4·Q5·Q8·Q10)은 상수 1곳으로 격리 |
| III. Reuse Before Creation | PASS | 라우터·LNB 활성·repository 주입·목록/상세/폼 모달/삭제 다이얼로그 골격·그래프 렌더 방식·노드 아이콘(바이트 동일) 모두 기존 패턴 승계. 신규 라이브러리·전역 상태·추상화 없음. `useNetworkMapDraft`는 맵 페이지 전용 훅(feature 내부) |
| IV. Type Safety | PASS | 엔티티·스냅샷·Props·draft 타입 명시(data-model). 파생 값은 셀렉터 순수 함수로 계산해 불일치 원천 제거. `any`/단언/`@ts-ignore`/빈 catch 계획 없음. 상태 배치: 서버 상태 없음, 저장 데이터 = repository 스냅샷(useSyncExternalStore), 화면 상태 = 로컬 useState |
| V. Minimal Scope | PASS | router.tsx에 pageElements/pageHandles 1항목 + children 2항목만 추가. menuTree·shared·타 feature 무수정(아이콘은 복사). 노드 드래그·줌·행위 이력·동작/액션 메뉴·노드 수정 폼은 스펙대로 미구현 |

**Post-Phase 1 재평가**: data-model·contracts·quickstart 작성 후 위반 없음. 직접 구현 3건은 Complexity Tracking에 기록.

## Project Structure

### Documentation (this feature)

```text
specs/022-virtual-server-group/
├── plan.md                                    # 이 문서
├── research.md                                # Figma 판독 R-1, 컴포넌트 매핑 R-2, 재사용 D-1~D-12, 맵 설계 R-4, 상태 경계 R-5
├── data-model.md                              # 7 엔티티, 저장/파생 구분, 검증 규칙, 결정성, 상태 전이
├── quickstart.md                              # 수동 검증 S1~S6 + 게이트
├── contracts/
│   ├── virtual-server-group-repository.md     # 스냅샷·9 메서드 계약·주입 규약·셀렉터
│   └── ui-contract.md                         # 라우트·화면별 상태/전이·컬럼·문구·시각 체크리스트
├── checklists/requirements.md
└── tasks.md                                   # /speckit-tasks 산출 (미생성)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                                  [수정] pageElements/pageHandles '/topology/virtual-server-group'
│                                                                          + children 'topology/virtual-server-group/:groupId', '.../:groupId/network-map'
├── pages/
│   ├── VirtualServerGroupPage.tsx                                  [신규] 목록: repository 주입, 스냅샷 구독, 검색/선택/리셋 키, 모달·다이얼로그 조합, navigate
│   ├── VirtualServerGroupDetailPage.tsx                            [신규] 상세: useParams, 미존재 안내, 카드+탭, 멤버 표·선택 모달·해제 다이얼로그 조합
│   └── VirtualServerNetworkMapPage.tsx                             [신규] 맵: useNetworkMapDraft, connectMode, 컨텍스트 메뉴 상태, 연결 정보 모달, useBlocker 가드, 저장/취소
└── features/virtual-server-group/
    ├── assets/
    │   └── node-server.svg                                         [신규] network-topology/assets/node-server.svg 바이트 복사
    ├── types/
    │   └── virtualServerGroup.ts                                   [신규] VirtualServerGroup, VirtualServer(+Status), GroupMembership, NetworkMapNode, NetworkMapEdge, EdgeStyle(+3 union), ConnectionEndpointPair, GroupInput, NetworkMapInput
    ├── repository/
    │   ├── virtualServerGroupRepository.ts                         [신규] VirtualServerGroupSnapshot + interface (9 메서드)
    │   └── fixtureVirtualServerGroupRepository.ts                  [신규] 결정적 fixture(그룹 12·가상서버 18·소속·좌표·간선), 카운터 ID, 불변 스냅샷 교체 + listener
    ├── model/
    │   ├── virtualServerGroupSelectors.ts                          [신규] selectGroup/Members/Candidates/GroupEdges/Nodes/ConnectionText, countEdgesTouching, selectDeploymentZones, autoPlaceNode
    │   ├── virtualServerGroupSearch.ts                             [신규] matchesGroupSearch(name), matchesVirtualServerSearch(name)
    │   ├── virtualServerGroupPresentation.ts                       [신규] formatDateTime, textOrDash, STATUS_LABELS/BADGE_COLORS, ENABLED 라벨, EDGE 옵션 라벨(LINE_TYPE/SHAPE/ARROW), PICKER_TITLE 상수(Q4)
    │   ├── virtualServerGroupForm.ts                               [신규] GroupFormDraft, emptyGroupDraft, draftFromGroup, isGroupDraftSubmittable
    │   ├── edgeForm.ts                                             [신규] EdgeFormDraft, draftFromEdge, newEdgeSeed, isEdgeDraftValid, findDuplicateEndpointRows, edgeFromDraft
    │   ├── colorUtils.ts                                           [신규] isHexColor, hexToRgb, rgbToHex, PALETTE(24색)
    │   └── networkMapGeometry.ts                                   [신규] NODE_SIZE, edgePath(shape, offset), edgeLabelPosition, parallelOffset(양방향), dashArray(lineType)
    ├── hooks/
    │   └── useNetworkMapDraft.ts                                   [신규] draft/dirty, removeEdge, upsertEdge, reset, markSaved, saved 재동기화 규칙
    └── components/
        ├── VirtualServerGroupToolbar.tsx                           [신규] 생성·편집·삭제·동작(비활성)·구분선·SearchInput·refresh
        ├── VirtualServerGroupTable.tsx                             [신규] 7컬럼, 단일 선택, 보기 버튼(data-skip-row-click), 정렬·페이지, pageResetKey
        ├── VirtualServerGroupBottomPanel.tsx                       [신규] Tabs 3개 + 절대 배치 상세 보기, KeyValueTable, 읽기 전용 멤버 표, EmptyTabContent
        ├── VirtualServerGroupFormModal.tsx                         [신규] 생성/편집 공통 폼(Select·Input·Switch·Textarea), 배포영역 비활성 규칙
        ├── VirtualServerGroupDeleteDialog.tsx                      [신규] AlertDialog error
        ├── GroupMemberTable.tsx                                    [신규] 체크박스 + 6컬럼, 연결 컬럼(셀렉터 결과), 멀티 선택, 검색·페이지
        ├── GroupMemberToolbar.tsx                                  [신규] 추가·삭제(비활성 규칙)·구분선·SearchInput·list(비활성)·refresh
        ├── VirtualServerPickerModal.tsx                            [신규] 1280 모달, 검색, 선택한 항목만 보기 Switch, 멀티 선택 표, 저장 비활성 규칙
        ├── MemberDetachDialog.tsx                                  [신규] AlertDialog error, n대 + 간선 k개 문구
        ├── NetworkMapToolbar.tsx                                   [신규] 요소간 연결 Switch·구분선·취소·저장
        ├── NetworkMapCanvas.tsx                                    [신규] SVG 간선(path·marker·라벨·히트영역) + HTML 노드, connect 드래그, onContextMenu 콜백
        ├── NetworkMapContextMenu.tsx                               [신규] 좌표 트리거 + DropdownMenu 제어 모드(노드/간선 메뉴 세트)
        ├── EdgeInfoModal.tsx                                       [신규] 720 모달, Edge 정보 5필드, 연결 행 반복(plus/minus), 검증 표시
        └── ColorSwatchPicker.tsx                                   [신규] swatch 버튼 + 팔레트 패널(hex Input, RGB NumberField), 외부 클릭 닫기
```

**Structure Decision**: 기존 기능 중심 구조(`features/<domain>/{assets,types,repository,model,hooks,components}` + `pages/`)를 020·021·price-policy와 동일하게 적용한다. `shared/`에는 추가하지 않는다(ContentCard·KeyValueTable·EmptyTabContent는 기존 것을 import만 한다). network-topology와의 공유는 아이콘 파일 복사와 렌더 방식 복제로 처리하고 cross-feature import는 하지 않는다. 화면 3개가 같은 fixture 인스턴스를 보도록 repository는 모듈 싱글턴이며, 주입 선언은 page 파일 상단 1줄(프로젝트 관례)이다.

## 구현 순서 (tasks 단계 입력)

1. **기반**: types → repository interface → fixture(초기 데이터 + 카운터 + 스냅샷 교체) → selectors → presentation/search → router 3 라우트(임시 Placeholder). 게이트: `tsc -b`.
2. **US1 목록**: Toolbar → Table → BottomPanel → VirtualServerGroupPage(스냅샷 구독, 선택, 리셋 키, navigate). quickstart S1.
3. **US2 CRUD**: form model → FormModal → DeleteDialog → 페이지 연결. S2.
4. **US3 상세·멤버십**: DetailPage(카드·탭·미존재 안내) → GroupMemberToolbar/Table → PickerModal → MemberDetachDialog → repository addMembers/removeMembers 연결. S3.
5. **US4 맵**: geometry → useNetworkMapDraft → NetworkMapCanvas(표시) → NetworkMapToolbar → ContextMenu → NetworkMapPage(저장/취소/useBlocker) → connect 드래그. S4.
6. **US5 연결 정보**: colorUtils → ColorSwatchPicker → edgeForm → EdgeInfoModal → 맵 페이지 연결(수정·신규 seed). S5.
7. **마감**: S6 데이터 경계 grep, lint, build, 시각 체크리스트, 직접 구현 3건 보고.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 색상 선택 팝오버 직접 구현(Tailwind) | Figma 15:183364에 팔레트 그리드·hex·RGB 입력이 명시. innogrid-ui에 ColorPicker 없음, 설치본 `Popover`는 `iconPath` 필수 정보용이며 MCP 미문서 | 네이티브 `<input type="color">`는 OS 다이얼로그로 Figma와 불일치. hex Input만 두는 안은 Figma 팔레트 그리드 요구를 충족 못 함 |
| 네트워크 맵 캔버스 직접 구현(SVG + 절대 배치 HTML) | 그래프 컴포넌트가 innogrid-ui에 없고 패키지 추가 금지. 편집(연결 드래그·컨텍스트 메뉴·스타일 반영) 필요 | 정적 이미지 대체는 사용자 요구로 금지. 기존 `TopologyGraph`는 인터랙션 0이고 cross-feature import 관례 위반이라 확장 불가 |
| 1px 세로 구분선 div | Figma 툴바 구분선. Divider 컴포넌트 없음 | 020·021 동일 선례 |

---

# Phase 2 — API 연동 계획 (2026-09-09)

**Spec**: spec.md Phase 2(FR-060~073, Clarifications 2026-09-09) | **계약**: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md) | **차이**: [api-ui-differences.md](./api-ui-differences.md) VSG-API-UI-DIFF-001~029 | Phase 1 계획(위)은 이력으로 보존한다.

## Summary (Phase 2)

Phase 1 화면·INNOGRID UI·정책을 유지한 채 데이터 소스를 `/api/v1/vm-groups*` + `/topology/deploy-zones`로 교체한다. 동기 repository + `useSyncExternalStore`를 TanStack Query(조회)·Mutation(변경) 훅으로 대체하고, fixture repository는 운영 경로에서 제거한다(fallback 없음). API DTO ↔ UI 모델은 mapper로 분리하고, 목록 검색·정렬·페이지네이션은 서버 파라미터가 없어 클라이언트에 유지한다. 맵은 서버 저장 데이터(query 캐시)와 편집 draft를 분리하고 저장 버튼에서 `PUT /network-map {edges}` 1회로 전체 교체한다. API가 지원하지 않는 좌표·스타일은 영속화하지 않는다.

## Technical Context (Phase 2 변경분)

- **Primary Dependencies 추가**: `@tanstack/react-query` 5(이미 설치, 010·011·024 사용), 023 `src/shared/api`(apiClient·ApiError).
- **Storage**: 서버(OpenStack 연동 백엔드). 클라이언트 영속화 없음.
- **Constraints 개정**: Phase 1의 "TanStack Query 미사용" 제약은 **해제**(프로젝트 규칙 "서버 상태 = Query"가 우선). `fetch` 직접 호출 금지는 유지(apiClient만). 토큰·계정을 소스·명세·로그에 남기지 않는다. 인증 만료·403·refresh·logout은 023 client 소관.
- **Scale/Scope**: 신규 파일 5(api 3 + hooks 2), 제거 2(repository), 수정 약 12(pages 3, selectors, presentation, types, 모달 4, 표 2, geometry).
- **Testing**: lint·build + quickstart Phase 2 시나리오 A1~A8(실제 백엔드, DevTools 요청 확인). fixture는 `specs/…/fixtures/`에만 두고 DevTools 오버라이드로 경계 검증.

## Constitution Check (Phase 2)

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 컴포넌트 변경 없음(기존 검증 컴포넌트 유지). 스타일 5필드는 disabled prop으로 비활성 + 안내 문구(010 DIFF-004 방식). 새 직접 구현 없음 |
| II. Spec-Driven | PASS | Swagger 12 endpoint 실측 계약(api-contract) + spec Phase 2 FR-060~073. 계약 미기재(required·enum·오류)는 추측하지 않고 mapper 검증 + 서버 message 표시. 미확정 5건은 안내·읽기 전용·방어적 처리 |
| III. Reuse Before Creation | PASS | 023 apiClient·ApiError, 010/024의 api·mapper·queries 3파일 패턴·`shouldRetry`·`MappingError` 선례, 기존 셀렉터·모달·표·맵 캔버스 재사용. 신규 패키지 없음 |
| IV. Type Safety | PASS | DTO(optional) → 도메인(mapper 확정) 분리. `VirtualServerStatus`에 `unknown` 추가로 미지 값 표현. 빈 catch 없음. 서버 상태 Query·UI 상태 로컬 |
| V. Minimal Scope | PASS | feature 내부 + pages 3개만 수정. router·shared·타 feature 무수정. 행위 이력·동작/액션·노드 수정은 API 존재와 무관하게 미구현(DIFF-012·018·027) |

**Post-Phase 1 재평가**: 위반 없음. repository 제거는 Phase 1 자체 결정의 개정이며 외부 코드에 영향 없음(cross-feature import 0건 — research R-3).

## Project Structure (Phase 2 변경)

```text
src/features/virtual-server-group/
├── api/                                        [신규]
│   ├── vsgApi.ts                               # DTO(api-contract §1~§4) + fetch/mutate 함수(apiClient), BASE '/api/v1/vm-groups'
│   ├── vsgMapper.ts                            # MappingError, mapGroup(s)/mapMembers/mapCandidates/mapNetworkMap(간선 그룹핑·좌표 배치)/toGroupRequest/toEdgeRequests
│   └── vsgQueries.ts                           # vsgKeys, shouldRetry, classifyVsgError, vsgErrorMessage
├── hooks/
│   ├── useVsgQueries.ts                        [신규] useGroupsQuery·useGroupQuery·useGroupMembersQuery·useCandidatesQuery·useNetworkMapQuery·useDeployZonesQuery
│   ├── useVsgMutations.ts                      [신규] useCreateGroup·useUpdateGroup·useDeleteGroup·useAddMembers·useRemoveMembers(순차)·useSaveNetworkMap
│   └── useNetworkMapDraft.ts                   [수정] saved 입력을 query 데이터로, dirty일 때 refetch 무시 규칙 유지
├── repository/                                 [제거] virtualServerGroupRepository.ts, fixtureVirtualServerGroupRepository.ts
├── model/
│   ├── virtualServerGroupSelectors.ts          [수정] 스냅샷 입력 → query 데이터 입력; selectCandidates·selectConnectionText·selectDeploymentZones 제거
│   ├── virtualServerGroupPresentation.ts       [수정] statusLabel/Color에 unknown, VM status 원문 매핑
│   ├── edgeForm.ts                             [수정] 스타일 검증 분리(비활성 시 미적용), endpoint 직렬화/파싱 헬퍼
│   └── networkMapGeometry.ts                   [수정] 결정적 자동 배치 함수(autoLayoutNodes) 이동
├── types/virtualServerGroup.ts                 [수정] id 문자열(서버 숫자), GroupMember{memberId,...}, status unknown, ip 단일, nodePositions·EdgeStyle 영속 제거
└── components/
    ├── VirtualServerGroupFormModal.tsx         [수정] 배포영역 옵션 query, memberCount 게이트, 제출 중 disabled, 서버 오류 표시
    ├── VirtualServerPickerModal.tsx            [수정] 후보 query(열릴 때 enabled), 로딩·오류·빈 상태
    ├── GroupMemberTable.tsx                    [수정] 컬럼 7→6, connections 표시
    ├── VirtualServerGroupBottomPanel.tsx       [수정] servers query 기반
    ├── MemberDetachDialog.tsx                  [수정] 순차 해제 진행·부분 실패 표시
    ├── VirtualServerGroupDeleteDialog.tsx      [수정] pending·오류
    └── EdgeInfoModal.tsx                       [수정] 스타일 5필드 비활성+안내, IP 옵션 단일
src/pages/
├── VirtualServerGroupPage.tsx                  [수정] 주입 1줄 제거 → useGroupsQuery, 상태 분기
├── VirtualServerGroupDetailPage.tsx            [수정] useGroupQuery·useGroupMembersQuery, 404/403/오류 분기
└── VirtualServerNetworkMapPage.tsx             [수정] useGroupQuery·useNetworkMapQuery·useSaveNetworkMap, nextEdgeId import 제거
```

**Structure Decision**: 010·024와 동일한 `api/{Api,Mapper,Queries}` + `hooks/` 배치. repository 디렉터리는 삭제한다(Phase 1 계약 문서는 이력으로 보존, 헤더에 "Phase 2에서 대체" 표기). 도메인 타입은 mapper 출력으로 재정의하되 컴포넌트가 쓰는 필드명은 최대한 유지해 UI 수정을 최소화한다.

## 핵심 설계 결정 (Phase 2)

1. **조회 키 분리**: `vsgKeys.list / group(id) / servers(id) / candidates(id) / networkMap(id) / deployZones`. 목록에 검색·정렬·페이지 조건은 **key에 넣지 않는다**. 서버가 지원하지 않아 전체 배열을 받고 클라이언트가 처리하기 때문이다(서버 페이지네이션 중복 없음, 검색은 전체 목록 대상이라 "현재 페이지만 검색" 문제 없음).
2. **URL 직접 접근**: 상세·맵은 `useParams().groupId`로 `group(id)` 조회. 404 → "그룹을 찾을 수 없습니다" 화면, 403 → 권한 안내, 0/5xx → 오류 + 다시 시도, 로딩 → Loading. 숫자 형식이 아닌 id는 요청 없이 미존재 화면(`GROUP_ID_PATTERN`, 010 `ID_PATTERN` 선례).
3. **변경 규칙**: 모든 mutation은 `isPending` 동안 제출 버튼 로딩·닫기 차단(중복 제출 방지). 성공 콜백에서만 모달 닫기·이동·목록 갱신. 실패 시 모달·draft 유지 + `vsgErrorMessage`. invalidate 범위는 api-query-contract §3 매트릭스대로 최소화.
4. **PUT 전체 교체 보존**: `GroupRequest`는 UI 폼 4필드(deployZone·name·description·enabled)와 정확히 일치하므로 UI가 편집하지 않는 서버 필드는 없다. 편집 모달은 항상 현재 그룹 값으로 draft를 채워 4필드를 모두 전송한다(부분 전송 금지).
5. **소속 해제**: `DELETE /servers/{memberId}` 순차. VM 삭제 API(`/vms/*`)는 import조차 하지 않는다. 첫 실패에서 중단, 성공분 invalidate, 실패 항목 표시(DIFF-025).
6. **맵 저장/취소/refetch**: `saved = useNetworkMapQuery(id).data`, draft는 `useNetworkMapDraft(saved)`. dirty일 때는 `saved` 변경(refetch)을 draft에 반영하지 않는다(기존 규칙 유지). 저장 = `PUT` 1회(단일 요청이므로 부분 성공 없음, 서버 원자성은 가정하지 않고 응답 NetworkMap을 캐시에 반영해 최종 상태를 표시). 취소 = `reset()`(마지막 saved). 저장 실패 시 draft·dirty 유지.
7. **좌표·스타일**: `mapNetworkMap`이 노드에 `autoLayoutNodes(serverId 정렬)` 좌표를 부여하고 간선에 `DEFAULT_EDGE_STYLE`을 채운다. 저장 요청에는 포함하지 않는다(DIFF-008·009).
8. **간선 그룹핑**: `groupApiEdges(edges)`가 (source,target)별로 UI 간선 1개 + endpoints[](각 API 간선 → 행, `ip:port` 파싱, 실패 시 raw 보존·읽기 전용). `toEdgeRequests(uiEdges)`가 역변환(DIFF-011). raw 행은 저장 시 원문 그대로 전송한다(유실 방지).
9. **차이 주석**: 각 처리 지점에 `// VSG-API-UI-DIFF-0NN: <Figma/FR 요구> ↔ <Swagger 계약> → <처리·제한>` 한 줄. 위치는 api-query-contract §6과 api-ui-differences "관련 코드 위치" 열과 1:1.

## 구현 순서 (Phase 2 tasks 입력)

1. **기반**: types 개정 → `api/vsgApi.ts` → `api/vsgMapper.ts`(간선 그룹핑·자동 배치) → `api/vsgQueries.ts` → `hooks/useVsgQueries.ts`·`useVsgMutations.ts`. 게이트 `tsc -b`.
2. **US1 목록**: `VirtualServerGroupPage` query 전환·상태 분기, BottomPanel servers query. 새로고침 = refetch. A1.
3. **US2 CRUD**: FormModal(deploy-zones query·memberCount 게이트·pending·오류) → create/update/delete mutation → 성공 후 닫기/이동. A2.
4. **US3 상세·멤버십**: DetailPage query·404/403 분기 → GroupMemberTable 6컬럼·connections → PickerModal candidates query → addMembers → MemberDetachDialog 순차 해제. A3·A4.
5. **US4·US5 맵**: NetworkMapPage query + draft 분리 → EdgeInfoModal 스타일 비활성·IP 단일·endpoint 직렬화 → saveNetworkMap → 취소/이탈 가드. A5·A6.
6. **정리**: repository 삭제, `nextEdgeId` 등 잔여 import 제거, 셀렉터 정리, 차이 주석 전수 대조, lint·build, quickstart A1~A8, api-ui-differences 위치 열 갱신.

## Complexity Tracking (Phase 2 추가)

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 간선 그룹핑/역변환 mapper | API 간선 = endpoint 1쌍인데 UI·정책은 간선당 다중 연결 행 | UI를 API 형태(행마다 간선 1개)로 바꾸면 Figma 모달 구조와 Clarification 2 정책이 깨짐 |
| 순차 DELETE + 부분 실패 처리 | bulk 제거 API 없음 | 단건 해제만 허용하면 Figma 다중 선택 해제 흐름을 잃음 |
| 스타일 5필드 비활성 유지 | API 미지원이지만 Figma 모달 레이아웃·기존 컴포넌트 유지 | 필드 제거는 Figma 훼손, 가짜 저장은 금지 |
