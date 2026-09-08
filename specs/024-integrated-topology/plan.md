# Implementation Plan: 통합 토폴로지 (UI + API 연동)

**Branch**: `024-integrated-topology` | **Date**: 2026-09-08 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/024-integrated-topology/spec.md`

## Summary

`/topology/integrated`에 통합 토폴로지 페이지를 신설한다. 배포영역 Select·컴퓨트/네트워크 Switch·새로고침 툴바, 두 레이어(네트워크: 프로젝트→라우터/외부 게이트웨이→네트워크 카드(서브넷·포트 행); 컴퓨트: 가용영역→물리노드→프로젝트 카드(VM 행)) + 그룹 박스 3종을 결정론적 계층 배치로 그리는 줌·팬·미니맵 캔버스, 노드 클릭 시 유형별 상세 API를 지연 조회하는 우측 패널을 구현한다. 데이터는 023 공통 `apiClient` + TanStack Query로 실제 API(`통합 토폴로지` 태그 8 endpoint 중 7)에서 조회하고, 토글은 로컬 표시 상태만 바꾼다. Swagger `NetworkNode` 충돌은 실측 계약으로 대체하고(DIFF-012), 검색·별칭·잠금·페이지로 이동은 근거를 기록하고 제외한다.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (기존 스택)

**Primary Dependencies**: `@innogrid/ui@0.0.54`(Select·Switch·IconButton·Badge·Table·Loading·Button·Tooltip), `@tanstack/react-query` 5, react-router-dom 7, Tailwind CSS 4. **신규 패키지 없음**(그래프·레이아웃·줌은 직접 구현, research R-07·R-08).

**Storage**: 없음. 서버 상태는 Query 캐시, UI 상태는 페이지 로컬(`useState`/커스텀 훅). Zustand 미사용(전역 공유 상태 없음).

**Testing**: `npm run lint`, `npm run build`(tsc -b 타입 게이트), quickstart.md 수동 시나리오 S1~S8(네트워크 탭 요청 수 검증 포함). 테스트 러너 없음.

**Target Platform**: 데스크톱 웹(1920px Figma 기준), Vite dev proxy → 백엔드 `101.79.72.52:8080`

**Project Type**: React SPA — `features/integrated-topology` 신설 + `pages/IntegratedTopologyPage.tsx` + `router.tsx` 1줄

**Performance Goals**: 실측 규모(프로젝트 수 개, 네트워크 수십, 포트 수백)에서 레이아웃 `useMemo` 1회 계산 < 50ms, 줌/팬은 CSS transform만 변경(재레이아웃 없음). 카드 내부 행 8행 초과 시 내부 스크롤로 DOM 상한.

**Constraints**: 토글·탐색 시 네트워크 요청 0(SC-002), polling 없음(FR-019), 편집 없음(FR-027), 가짜 데이터 금지(FR-031), MCP 미검증 컴포넌트(Drawer) 금지, Figma 임시 asset URL 코드 잔존 금지.

**Scale/Scope**: 라우트 1, 페이지 1, feature 파일 약 30(api 3, hooks 3, model 6, components 15, types 1), 상세 패널 유형 6.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS (직접 구현 4건 justified) | Select·Switch·IconButton(icon 유니온 실측)·Badge(color 유니온)·Table·Loading·Button·KeyValueTable(shared) 전부 MCP 문서 + d.ts 대조(research R-02). 직접 구현: 그래프 캔버스/배치/줌·미니맵(innogrid-ui에 없음), 우측 패널(Drawer가 MCP 문서에 없어 미검증 → SidePanel 선례 승계, DIFF-015), 노드 카드/그룹 박스(대응 컴포넌트 없음), 상태 점(선례 CollectStatusPanel). Complexity Tracking 참조 |
| II. Spec-Driven | PASS | spec FR-001~035 + Clarifications(사용자 2건, AI 결정 9건). API는 Swagger 실측 + 사용자 실측 응답 기준, 추측 없음. 충돌은 api-ui-differences DIFF-001~020에 기록, 미확정 3건 명시 |
| III. Reuse Before Creation | PASS | 023 `apiClient`/`ApiError` 재사용(토큰·refresh 미구현), alarm의 api/mapper/queries 파일 패턴·`shouldRetry`·`MappingError` 선례, `shared/components/KeyValueTable`, 페이지 골격·툴바 패턴(NetworkTopologyPage·TopologyToolbar), SidePanel 패턴. 신규 패키지 없음 |
| IV. Type Safety | PASS | DTO(optional 필드) → 도메인(필수 확정, 3종 상태 discriminated) → 그래프 모델 명시 타입. MappingError로 계약 불일치 노출, 빈 catch 없음. 서버 상태 Query·UI 상태 로컬 분리 |
| V. Minimal Change Scope | PASS | 신규 파일 + `router.tsx` `pageElements` 1줄. menuTree·AppLayout·기존 feature 무수정. SidePanel을 shared로 승격하지 않음(기존 코드 리팩터링 금지) |

**Post-design re-check (Phase 1 후)**: 변동 없음. Drawer 미사용 결정과 직접 구현 4건은 research R-02·DIFF-015에 근거 기록 완료.

## Project Structure

### Documentation (this feature)

```text
specs/024-integrated-topology/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── api-ui-differences.md          # TOPOLOGY-API-UI-DIFF-001~020 (+ 구현 중 021~)
├── contracts/
│   ├── api-contract.md
│   └── ui-contract.md
├── checklists/requirements.md
└── tasks.md                       # /speckit-tasks 생성
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                   # 수정: pageElements['/topology/integrated'] 추가
├── pages/
│   └── IntegratedTopologyPage.tsx                   # 신규: 쿼리 훅 1회 호출, 로컬 상태(zone·visibility·selection) 소유, 조합만
└── features/integrated-topology/
    ├── api/
    │   ├── topologyApi.ts                           # DTO(실측 계약, DIFF-012 주석) + fetchDeployZones/fetchTopologyTree/fetch*Detail (apiClient.get)
    │   ├── topologyMapper.ts                        # MappingError, mapDeployZones, mapTopologyTree, map*Detail (순수)
    │   └── topologyQueries.ts                       # topologyKeys, shouldRetry, classifyTopologyError, topologyErrorMessage
    ├── hooks/
    │   ├── useDeployZonesQuery.ts
    │   ├── useTopologyTreeQuery.ts                  # (deployZone, enabled) → useQuery; 토글 무관
    │   ├── useTopologyDetailQuery.ts                # Selection → kind별 endpoint, enabled 가드(DIFF-014)
    │   └── useCanvasViewport.ts                     # scale/tx/ty, wheel/drag/fit/zoomStep/minimap 이동
    ├── model/
    │   ├── statusPresentation.ts                    # VmStatus/ResourceStatus/HostState 매핑·라벨·톤 (DIFF-017·019·020)
    │   ├── graphModel.ts                            # 도메인 → GraphModel(nodes/edges/groups), ID 규칙 (DIFF-008·009·010·011)
    │   ├── layoutConstants.ts
    │   ├── layout.ts                                # GraphModel + visibleLayers → LayoutResult (순수)
    │   ├── topologyGeometry.ts                      # 베지어 path, bbox, fit 계산
    │   └── detailPresentation.ts                    # 상세 KV·표 컬럼 정의(유형별), 포맷터(IPv{n}, MB/GB, 날짜)
    ├── components/
    │   ├── TopologyToolbar.tsx                      # Select + Switch×2 + IconButton refresh (DIFF-001·002·006)
    │   ├── TopologyCanvas.tsx                       # 상태 분기 + 변환 레이어 + 간선 SVG + 노드/그룹 렌더 + 선택 처리
    │   ├── CanvasControls.tsx                       # IconButton plus/minus/fullScreen (DIFF-003)
    │   ├── CanvasMinimap.tsx
    │   ├── CanvasStateMessage.tsx                   # loading/empty/error/unconfigured/no-zone/no-layer
    │   ├── nodes/
    │   │   ├── TopologyNode.tsx                     # variant 'node'
    │   │   ├── NetworkCard.tsx                      # 서브넷·포트 행, 포트 없음, vmId 강조
    │   │   ├── ProjectVmCard.tsx                    # VM 행 (DIFF-018)
    │   │   ├── GroupBox.tsx
    │   │   └── StatusDot.tsx                        # 점+텍스트
    │   ├── TopologyDetailPanel.tsx                  # 컨테이너·헤더·닫기·오버레이 (DIFF-005·015)
    │   └── detail/
    │       ├── NetworkDetailContent.tsx             # KV + 서브넷 표 + 포트 표 (DIFF-004)
    │       ├── RouterDetailContent.tsx
    │       ├── ProjectDetailContent.tsx
    │       ├── ServerDetailContent.tsx
    │       ├── HypervisorDetailContent.tsx
    │       ├── MainOnlyDetailContent.tsx            # 게이트웨이·가용영역 (DIFF-014)
    │       └── DetailSectionTable.tsx               # h3 + Table 공통 래퍼
    └── types/
        └── topology.ts                              # 도메인·상세·그래프 타입 (data-model.md)
```

**Structure Decision**: 기존 기능 중심 구조(`features/<domain>/{api,hooks,model,components,types}`)를 따른다. mapper는 alarm 선례대로 `api/`에 둔다. 그래프 변환·배치는 UI 무관 순수 함수로 `model/`에 두어 페이지가 `useMemo`로 호출한다. 우측 패널·캔버스는 이 도메인 전용이므로 `shared/`에 두지 않는다.

## 구현 단계 개요 (tasks.md 입력)

1. **기반**: types → topologyApi(DTO·fetch) → topologyMapper(+MappingError) → topologyQueries(keys·retry·error) → hooks 3종. quickstart S1 요청 수 검증 가능 상태.
2. **그래프 모델·배치**: statusPresentation → graphModel → layoutConstants/geometry/layout. 실측 응답 형태로 수동 스냅샷 확인(콘솔).
3. **캔버스 UI**: StatusDot·TopologyNode·NetworkCard·ProjectVmCard·GroupBox → TopologyCanvas(간선 SVG, 선택) → useCanvasViewport → CanvasControls·CanvasMinimap → CanvasStateMessage.
4. **툴바·페이지·라우트**: TopologyToolbar → IntegratedTopologyPage(상태 소유, 선택 정리 effect) → router.tsx.
5. **상세 패널**: detailPresentation → TopologyDetailPanel → 유형별 Content 6종 → useTopologyDetailQuery 연결.
6. **검증**: lint·build, quickstart S1~S8, api-ui-differences 주석 대조(ui-contract §9 목록 전수).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 그래프 캔버스·배치·줌·미니맵 직접 구현 | innogrid-ui에 그래프/캔버스 컴포넌트 없음(MCP 46종 확인). 기존 TopologyGraph/NetworkMapCanvas는 줌·팬·계층 배치 없음 | 그래프 라이브러리 추가는 헌장 III(패키지 승인 필요) 위반. 기존 정적 캔버스는 수백 포트 규모에서 탐색 불가(US6) |
| 우측 상세 패널 직접 구현 | 설치본 `Drawer`는 MCP 문서에 없어 사용 불가(헌장 I). Modal은 중앙 배치라 캡처(우측 슬라이드)와 불일치 | resource-explorer `SidePanel` 재사용은 feature 간 import(도메인 결합) 또는 shared 승격(기존 코드 리팩터링)이 필요해 헌장 V와 충돌. 동일 패턴을 feature 내에 재구현 |
| 노드 카드·그룹 박스·상태 점 직접 구현 | 대응 innogrid-ui 컴포넌트 없음. Badge는 카드 헤더 밀도(11px)에 맞지 않음 | Badge를 노드 상태에 쓰면 카드 높이·폭 규격 초과. 상세 패널 표에서는 Badge 사용 |
| 유형별 상세 Content 6종 | 사용자 결정 Option B(DIFF-013): 응답 스키마가 유형마다 달라 KV·표 정의가 상이 | 단일 제네릭 KV 렌더러는 배열 표(인터페이스·보안그룹 규칙 등) 컬럼을 표현할 수 없음 |
