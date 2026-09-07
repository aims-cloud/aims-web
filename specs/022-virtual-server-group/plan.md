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
**Constraints**: fetch/axios/localStorage 금지, `Math.random`/`randomUUID` 금지(신규 생성 `createdAt`만 `new Date()`), 신규 패키지 금지, innogrid-ui 우선(미검증 export·props 사용 금지), zustand·TanStack Query 미사용(프로젝트 관례), cross-feature import 금지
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
