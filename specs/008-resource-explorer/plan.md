# Implementation Plan: 자원 탐색기 UI

**Branch**: `008-resource-explorer` | **Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-resource-explorer/spec.md`

## Summary

관측 > 자원 탐색기 페이지를 Figma `10:44081`(13화면+모달 1)의 정의대로 구현한다. 좌측 자원 트리(innogrid-ui **Tree**)에서 계층(역할→그룹→노드→메트릭 카테고리→개별 항목)을 탐색하면 우측 컨텍스트(헤더·탭·콘텐츠)가 전환된다. 노드 그룹 개요(카드·Top5·목록), 개별 노드 개요(지표·그래프·정보), 카테고리/항목 개요 5종, 모니터링 차트 그리드, 알람 발생 이력·정책, 역할 요약, 대상 자원 모달을 표시한다. 데이터는 표시용 ViewModel fixture — 트리·목록·Top5·카드가 같은 노드 fixture를 공유하고, 알람은 노드를 참조한다. API·서버 변경 동작 없음(버튼·링크·토글은 Figma 표시 범위까지).

## Technical Context

**Language/Version**: TypeScript 5.x (strict), React 18

**Primary Dependencies**: Vite, Tailwind CSS, @innogrid/ui@0.0.54 (**Tree·Switch·DateField·DropdownMenu 신규 사용** + Table/Select/SearchInput/Badge/Tabs/Modal/Button/IconButton 기검증), @innogrid/ui/charts **LineChart**(003 기검증), react-router-dom

**Storage**: N/A — 표시용 mock fixture (features/resource-explorer/model/fixtures.ts)

**Testing**: npm run lint, npm run build, 브라우저 실행 화면 vs Figma 스크린샷 대조 (quickstart.md)

**Target Platform**: 데스크톱 브라우저 (1920px 기준)

**Project Type**: SPA 프론트엔드 (기존 AppLayout/MainContent 내 콘텐츠)

**Performance Goals**: 트리 선택 → 우측 전환 즉시 반영(전부 클라이언트 상태)

**Constraints**: 백엔드 API 미연동·가짜 요청 금지, Figma 미정의 동작 추가 금지(FR-024~029), Figma 임시 asset URL 잔존 금지(R-10), 상태 관리는 지역 상태만(R-07 — Zustand·TanStack Query 미사용)

**Scale/Scope**: 라우트 1건, 화면 상태 13종 + 모달 1종, User Story 8건(P1×2·P2×4·P3×2), 신규 feature 1개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 신규 요소 전부 MCP props/examples/spec 조회 + 설치본 d.ts 교차 검증(R-05). 직접 구현 8건은 46종 목록 대조로 부재 확인(R-06). MCP 미문서 prop 사용 계획 없음 |
| II. Spec-Driven | PASS | spec FR-001~030 ↔ research R-01~R-12 ↔ 본 plan 매핑. Figma 미정의 영역은 FR-024~029로 경계 |
| III. Reuse Before Creation | PASS | Tree·LineChart·KeyValueTable·EmptyTabContent·페이지 사전 필터링(R-04)·Badge 래퍼 패턴 재사용. IpUsageIndicator는 feature 경계·표현 차이로 미재사용(R-06-5 정당화) |
| IV. Type Safety | PASS | ViewModel 전부 명시 타입(data-model.md), any/@ts-ignore 금지, 판별 유니언(NodeStatus·AlarmLevel·HealthLevel) |
| V. Minimal Change Scope | PASS | 기존 수정은 router.tsx 2줄뿐. 나머지 전부 신규 feature 내부 |

**Post-Phase 1 재평가**: PASS 유지 — 설계 산출물에서 새 위반 없음. Complexity Tracking 기재 사항 없음.

## Project Structure

### Documentation (this feature)

```text
specs/008-resource-explorer/
├── plan.md              # 이 파일
├── research.md          # Phase 0 — Figma 조사 이력·컴포넌트 결정 R-00~R-12
├── data-model.md        # Phase 1 — 표시용 ViewModel
├── quickstart.md        # Phase 1 — US별 수동 검증 절차
├── contracts/
│   └── ui-contract.md   # Phase 1 — 컴포넌트 계약
└── tasks.md             # /speckit-tasks 출력 (본 명령 생성 아님)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                          # [수정] pageElements·pageHandles 각 1줄
├── features/resource-explorer/
│   ├── assets/                             # [신규] Figma 원본 SVG (트리·카드 아이콘, R-10)
│   ├── types/explorer.ts                   # [신규] ViewModel 타입 (data-model.md)
│   ├── model/
│   │   ├── fixtures.ts                     # [신규] 트리·노드·메트릭·알람 fixture
│   │   ├── explorerTree.ts                 # [신규] 트리 데이터·선택 대상 해석(kind→화면)
│   │   └── listFilters.ts                  # [신규] 목록·알람 검색 술어 (react-refresh 제약)
│   ├── components/
│   │   ├── ExplorerTreePanel.tsx           # [신규] Tree 래퍼(adapter·아이콘·검색)
│   │   ├── ContextHeader.tsx               # [신규] 우측 헤더(대상명·경로)
│   │   ├── SectionCard.tsx                 # [신규] 컨텐츠_헤더 섹션 컨테이너 (R-06-3)
│   │   ├── PillTabs.tsx                    # [신규] 탭_xsmall pill (R-06-2)
│   │   ├── MetricCard.tsx                  # [신규] 지표/상태 카드 (R-06-1)
│   │   ├── GaugeCell.tsx                   # [신규] 테이블 게이지 셀 (R-06-5)
│   │   ├── NodeStatusBadge.tsx / AlarmLevelBadge.tsx  # [신규] Badge 래퍼 (R-06-7)
│   │   ├── NodeGroupOverview.tsx           # [신규] US2 (카드+Top5+노드 목록)
│   │   ├── NodeTopFive.tsx                 # [신규] US2 Top5 (리스트·미수집)
│   │   ├── NodeListSection.tsx             # [신규] US2·US8 공용 노드 목록
│   │   ├── NodeOverview.tsx                # [신규] US3 (지표+모니터링 요약+정보)
│   │   ├── CpuOverview.tsx / FileSystemOverview.tsx / FileSystemDetail.tsx
│   │   ├── GpuOverview.tsx / GpuDetail.tsx # [신규] US4 (+GpuHealthSummary)
│   │   ├── MonitoringTab.tsx               # [신규] US5 (필터+Switch+차트 그리드+DropdownMenu)
│   │   ├── AlarmHistoryTab.tsx / AlarmPolicyTab.tsx   # [신규] US6·US7
│   │   ├── PolicyTargetModal.tsx           # [신규] US7 모달
│   │   └── RoleOverview.tsx                # [신규] US8
│   └── (빈 상태는 shared/EmptyTabContent 재사용 — R-08)
├── pages/
│   └── ResourceExplorerPage.tsx            # [신규] 트리 선택 상태 보유, kind별 화면 조합
└── shared/  # 수정 없음 (KeyValueTable·EmptyTabContent 재사용)
```

**Structure Decision**: 단일 라우트 페이지가 선택 상태(selectedId)를 보유하고 `explorerTree.ts`의 kind 해석으로 우측 화면 컴포넌트를 전환한다(R-07). feature 간 import 없음 — 다른 feature 참조 불필요(자원 탐색기는 독립 도메인).

## Figma → innogrid-ui 매핑 (요약 — 상세는 research.md R-11)

| Figma | 컴포넌트 | 검증 |
|---|---|---|
| 자원 트리 패널 | **Tree** + createTreeAdapter (selectMode 'all', autoCollapseOthers false, treeNodeIcon) | MCP 36 props·23예제 + d.ts ✔ |
| 자동 갱신 토글 | **Switch** | MCP + d.ts ✔ |
| 기간·일시 범위 | **DateField** (isRange, type 'date'/'datetime') | MCP 예제 + RangeFieldProps ✔ |
| 차트 ⋮ 메뉴 | **DropdownMenu** (children 트리거 + menus 2항목) | MCP + d.ts ✔ |
| 시계열 차트 | **LineChart** (@innogrid/ui/charts) | 003 실사용 ✔ |
| 탭_small / 목록·검색·칩·테이블·모달·페이지네이션 | Tabs / Select·SearchInput·Badge·Table·Modal (기검증) | 005~007 ✔ |
| 카드·pill 탭·섹션·Top5 리스트·게이지 셀·상태 요약 | 직접 구현 (부재 확인 R-06) | 46종 대조 ✔ |

## Complexity Tracking

> Constitution Check 위반 없음 — 기재 사항 없음.

## Phase 2 (API 연동) — 계획 이력

- 2026-09-15: 조사·명세 갱신 완료(spec "Phase 2 조사 결과", contracts/api-contract.md, api-ui-differences.md DIFF-001~030, research R-13~R-15). `/speckit-clarify` 5건 확정(Q-6·7·10·11 + 트리 방식). 아래 Phase 2 계획 작성(2026-09-15). Phase 1 내용은 보존.

---

# Phase 2 Implementation Plan: 자원 탐색기 API 연동

**Branch**: `main`(feature 브랜치 미생성 — 사용자 지시) | **Date**: 2026-09-15 | **Spec**: [spec.md](./spec.md) Phase 2 절 · FR-031~041 | **Contracts**: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md) · [api-ui-differences.md](./api-ui-differences.md)

## Summary

Phase 1 mock UI를 실제 자원 탐색기 API(82 endpoint 중 008 범위 ~30종)에 연결한다. 트리는 `GET /tree` 1회 조회 + 내장 검색, 선택 문맥을 트리 `type`별 판별 유니언(`ExplorerSelection`)으로 만들어 요청 파라미터·query key·탭 구성을 결정하고 URL(`?node&tab`)에 복원한다. 목록은 서버 검색·정렬·페이지(1-based 변환), 기간은 `interval`/`from,to,step` 두 계열로 분리, 위젯별 로딩/0/null/빈/오류/갱신 실패/501을 구분한다. 알람 탭은 010 컴포넌트에 스코프 prop을 추가해 재사용(010 파라미터 갱신 선행), 로그/트레이스 탭은 수집 서비스 목록만 조회한다. 자동 갱신은 60초 페이지 타이머. 변경 API는 008 범위에 없다.

## Technical Context

**Language/Version**: TypeScript 5.x strict, React 19 · **Dependencies**: 기존(@innogrid/ui 0.0.54 Tree·Table·Select·SearchInput·Badge·Tabs·Skeleton·Button·IconButton·Switch·DateField·DropdownMenu, `@innogrid/ui/charts` LineChart, TanStack Query 5, react-router 7) — **신규 패키지 없음** · **Storage**: TanStack Query 캐시(서버 상태) + URL Search Params(선택·탭) + 지역 상태(필터 draft·기간·자동 갱신 토글) · **Testing**: `npx tsc -b`·`npm run lint`·`npm run build` + quickstart §B 브라우저 검증(러너 없음 — 단위 테스트는 승인 시) · **Target**: 데스크톱 1920 · **Constraints**: 계약 외 endpoint·필드 금지, 데이터 생성·합산·보간 금지, 조회 토스트 금지, `refetchInterval` 미사용, 표시 이름·id 문자열 파싱 금지 · **Scale**: 화면 kind 9종, 탭 최대 5, 동시 활성 쿼리 최대 ~9(CPU 모니터링 6 + 요약).

**NEEDS CLARIFICATION**: 없음(Clarify 2026-09-15 완료). 실측 의존 항목 A-1·A-2(식별자 값 형식)는 구현 착수 시 물리 노드 데이터가 있어야 확인 가능 — 미확인 시 트리 `resourceId` 가정으로 구현하고 quickstart B0에 기록.

## Constitution Check

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 신규 UI 요소: Skeleton(003 검증)·Badge neutral(갱신 실패)·상태 스택바(MCP 확인 후 부재 시 직접 구현 — 006 IpUsageIndicator 선례 기록). 기존 Tree·Table·Select 유지 |
| II. Spec-Driven | PASS | FR-031~041·DIFF-001~030·Clarify 5건 ↔ 이 plan §Project Structure·§구현 순서 매핑. Figma 미정의 화면은 추가하지 않음 |
| III. Reuse Before Creation | PASS | 공통 apiClient·PageResponse·mutationToast, 010 알람 패널, 003 `useWidgetQuery` **shared 승격**(2 feature 사용 — 공통화 기준 충족) |
| IV. Type Safety | PASS | DTO 전 필드 optional, mapper null 보존·MappingError, `ExplorerSelection` 판별 유니언, any/단언 금지 |
| V. Minimal Change Scope | PASS(정당화) | feature 외 변경 3건: ① 010 파라미터·scope prop(Clarify Q-10 확정) ② 003→shared 승격(import 경로만) ③ 없음. `shared/api` 무변경 |

**Post-design 재평가**: PASS — 정당화 항목은 Complexity Tracking 참조.

## Project Structure (Phase 2)

```text
src/
├── shared/
│   ├── hooks/useWidgetQuery.ts                    [승격] 003에서 이동(오류 문구 함수 주입형)
│   └── model/widgetStatus.ts                      [승격]
├── features/gpu-dashboard/…                       [수정] useWidgetQuery import 경로만
├── features/alarm/                                [수정·선행] alarmApi(HistoryListParams·PolicyListParams 계약 교체)·alarmMapper·alarmQueries·AlarmHistoryPanel·AlarmPolicyPanel(scope prop, 역할·배포영역 Select 숨김)
├── pages/observability/ResourceExplorerPage.tsx   [수정] URL(node·tab) 상태, selection 해석, 60초 타이머, kind별 분기, vmScope→009 화면/빈 상태
└── features/resource-explorer/
    ├── api/
    │   ├── resourceExplorerApi.ts                 [신규] DTO ~40종 + fetch ~28종, page 1-based 변환
    │   ├── resourceExplorerMapper.ts              [신규] MappingError, map* (tree flatten, summary, list, trend, health, info)
    │   └── resourceExplorerQueries.ts             [신규] keys, selection→params, 컬럼→sort 필드 표, metric 표, shouldRetry, classify/errorMessage
    ├── hooks/useResourceExplorerQueries.ts        [신규] 화면별 훅(§5)
    ├── model/
    │   ├── explorerSelection.ts                   [신규] tree→ExplorerSelection, 탭 구성·기본 탭, 헤더 경로
    │   ├── explorerFormat.ts                      [신규] 단위·일시·'-' 규칙
    │   ├── period.ts                              [신규] interval 옵션 6종, from/to 프리셋·step 표
    │   ├── explorerTree.ts                        [삭제→selection으로 대체]
    │   ├── fixtures.ts / listFilters.ts           [삭제]
    │   └── fixtures.vm.ts                         [신규·임시] 009 vm 계열 컴포넌트 전용(런타임 fallback 아님 — 009 연동 시 삭제)
    ├── types/explorer.ts                          [수정] 화면 모델 재정의(data-model Phase 2), Alarm* 삭제, NodeStatus pending, Root/Area/RoleList/Service 모델
    └── components/
        ├── ExplorerTreePanel.tsx                  [수정] Query 데이터·type→아이콘·로딩/오류 상태
        ├── ContextHeader.tsx                      [수정] 경로 = 조상 name
        ├── RoleOverview.tsx                       [수정] root/role 공용, 카드 9(MDC 수·Namespace 수 분리), 도넛 빈 카드 유지
        ├── AreaListSection.tsx / StatusStackBar.tsx  [신규] 자원 영역·역할 목록 + 상태 스택바
        ├── NodeGroupOverview.tsx / NodeTopFive.tsx / NodeListSection.tsx / GaugeCell.tsx / NodeStatusBadge.tsx  [수정] 서버 목록·Pending·interval·"-" 빈 행
        ├── NodeOverview.tsx                       [수정] summary/trends/info 쿼리, 탭 5(알람=010, 로그/트레이스=목록), 배지
        ├── NodeServiceList.tsx                    [신규] 수집 서비스 목록(조회만, FR-039)
        ├── CpuOverview.tsx / FileSystemOverview.tsx / FileSystemDetail.tsx / GpuOverview.tsx / GpuDetail.tsx / GpuHealthSummary.tsx  [수정] API 모델·서버 페이지·상태 표시
        ├── MonitoringTab.tsx                      [수정] metric 6카드 독립 쿼리, from/to/step 프리셋+DateField, 자동 갱신 토글(60초) 연결
        ├── SeriesChart.tsx                        [수정] Unix 초 축·null 끊김·unit
        ├── WidgetStateNotice.tsx                  [신규] 오류/다시 시도/갱신 실패 배지/501 문구(003 동형 — feature 내)
        └── AlarmHistoryTab.tsx / AlarmPolicyTab.tsx / PolicyTargetModal.tsx / AlarmLevelBadge.tsx  [삭제 → 010]
```

**Structure Decision**: 003·021과 동형(api/mapper/queries/hooks/model). 선택 문맥이 모든 요청의 원천이므로 `explorerSelection.ts`를 단일 진입점으로 두고, 페이지는 URL ↔ selection ↔ 화면 분기만 담당한다. 009 컴포넌트는 건드리지 않되 fixture import를 `fixtures.vm.ts`로 격리해 빌드를 유지한다.

## 구현 순서 (tasks 단계 입력)

1. 003 `useWidgetQuery`·`widgetStatus` → `shared` 승격(003 import 수정, 회귀 0) → 2. **010 선행**: 파라미터 계약 교체 + `scope` prop(010 quickstart 회귀 확인) → 3. `types/explorer.ts` 재정의 → 4. `model/explorerFormat.ts`·`period.ts` → 5. `api/resourceExplorerApi.ts` → 6. `api/resourceExplorerMapper.ts` → 7. `model/explorerSelection.ts` → 8. `api/resourceExplorerQueries.ts` → 9. `hooks/useResourceExplorerQueries.ts` → 10. 트리 패널 + 페이지 URL/selection/빈 상태 분기 → 11. 전체 자원·역할(카드·영역 목록·스택바) → 12. MDC 그룹(카드·Top5·서버 목록) → 13. 노드 개요(카드·요약 차트·정보·배지) + 알람 탭(010) + 로그/트레이스 목록 → 14. CPU/FS/GPU 개요 5화면 → 15. CPU 모니터링(기간·step·6쿼리) + 60초 타이머·새로고침 → 16. fixture·listFilters·알람 4파일 삭제, `fixtures.vm.ts` 격리, 잔여 참조 0건 → 17. DIFF 주석 전수 확인(§9 매트릭스) → 18. 문서 갱신(quickstart §B 실측·B0) → 19. lint·build·브라우저 검증.

## 핵심 구현 규칙 (query contract 요약)

- **선택 문맥**: 트리 필드(`roleName·mdcId·resourceId`)만으로 `ExplorerSelection` 생성, 파싱 금지. 식별자 결손 → `unsupported(missing-identifier)` 안내, 요청 없음. 탭 미지원 시 기본 탭으로 URL replace.
- **동일 자원**: 트리·목록 링크·상세는 트리 `id`로만 선택 갱신. 목록 행 ↔ 트리 매칭 실패 시 링크 대신 텍스트.
- **key**: 범위 식별자 + 필터 + 기간 전부 포함, fetch에 `signal` 전달 → 늦은 응답 격리·취소.
- **목록**: 서버 page(1-based 변환)/size/sort/status/searchField/keyword. 총건수 = `totalElements`, 카드·합계·Top5는 전용 API.
- **기간**: `interval`(Top·요약 차트, DateField 없음) vs `from/to/step`(CPU 모니터링, 프리셋 today 기본 + 직접 지정). 서로 대체하지 않음.
- **표시**: 0/null/빈/오류/갱신 실패/501 구분(§6). 시계열 null 끊김, 보간·집계 생성 금지. Network = 전송률(B/s 자동 단위), Memory Free = Available 기준 라벨. 서버 stale 필드는 mapper 보존.
- **수명**: kind·tab 일치 쿼리만 enabled, 부분 실패는 위젯 안, 60초 타이머(hidden 생략·OFF/언마운트 정리·선택 변경 재시작), 조회 토스트 없음.
- **변경 작업**: 008 없음. 알람은 010 mutation·토스트·invalidate. 서비스 목록은 조회만(버튼 미렌더).
- **금지**: ~~Figma 없는 화면 추가(Q-1~5·8·9 기본값)~~(Phase 3에서 폐기 — 아래 Phase 3 계획), fixture fallback, 클라이언트 재계산, 표시 이름 파싱.

## Complexity Tracking

| 항목 | 필요 이유 | 대안 기각 근거 |
|---|---|---|
| 010 feature 수정(파라미터·scope prop) | Clarify Q-10 확정 — API 스코프 파라미터가 계약에 명시, 010이 현 계약과 불일치 | 008 자체 구현은 확인 모달·전송 이력·정책 액션 중복 |
| 003 → shared 승격 | 두 feature가 동일 위젯 상태 규칙 사용 | feature 내 복제는 중복(architecture 공통화 기준 충족) |
| `fixtures.vm.ts` 임시 파일 | 009 미연동 컴포넌트 빌드 유지 | fixtures.ts 전체 유지는 노드 계열 fallback 잔존 위험 |


---

# Phase 3 Implementation Plan: API 지원 화면 확장 (Figma 미정의 화면 설계·연동)

**Branch**: `main` | **Date**: 2026-09-15 | **Spec**: spec.md "화면 인벤토리 — Phase 3 구분"·FR-042~052·Clarify Session 3 | **설계 결정**: [ui-design-decisions.md](./ui-design-decisions.md) DESIGN-001~014 | **차이**: api-ui-differences.md DIFF-031~038 | **계약**: contracts/api-contract.md §7

## Summary

Phase 2에서 "Figma 미정의 → 빈 상태"로 남긴 화면을, API가 지원하는 범위에서 기존 008 화면 골격(그룹 개요·개별 개요·모니터링 탭·서버 목록)과 프로젝트 패턴(010 위저드·삭제 다이얼로그·공통 토스트)·innogrid 컴포넌트(DonutChart·Stepper·Tree.treeNodeIcon)를 재사용해 설계·연동한다. 009 표시용 fixture 화면은 실 API로 교체·삭제한다. 가상머신 계열은 트리 필드 제공 전제(DESIGN-001)로 구현하고, 식별자 부재·501·API 없음을 서로 다른 미지원 문구로 구분한다.

## Technical Context (변경분)

- 신규 endpoint 그룹: C4~C10(Namespace/Infra/NodeGroup), D4·D5, E4·E5·E8·E11·E15·E19, F 변경 5종(`discovered`·`validate`·POST·PUT·DELETE), G 6종(vm summary/info/trend·cpu/memory/network trend).
- 변경 작업 도입: 008에 처음 mutation이 생긴다 → 공통 `mutationToast`(`meta.toast`)·`useMutation`·invalidate 규칙은 010과 동일하게 적용.
- 라우트 추가: `observability/resource-explorer/node/:nodeId/services/create`·`…/:serviceId/edit`(위저드 페이지, `pages/observability/CollectServiceWizardPage.tsx`).
- 트리 DTO에 optional `nsId`·`infraId`·`nodeGroupId` 선언(계약에는 아직 없음 — 제공 전제, 있으면 사용).

## Constitution Check (Phase 3)

| 원칙 | 상태 | 근거 |
|---|---|---|
| I. innogrid 우선 | PASS | DonutChart·Stepper·AlertDialog·Tree.treeNodeIcon MCP 확인. 직접 구현은 StatusStackBar(Phase 2 결정)만 |
| II. Spec-Driven | PASS | FR-042~052 ↔ DESIGN-001~014 ↔ 본 계획 §구조·§순서 |
| III. 추측 금지 | PASS | 식별자 필드 제공 전제(사용자 결정), 빈 스키마(`VmCpuSummaryResponse`) 미사용, 합산 상태 분리 계산 금지, kind 클라이언트 필터 금지 |
| IV. 변경 안전 | PASS | 확인 다이얼로그·중복 제출 차단·서버 성공 후 토스트, 검증 시 실서버 변경 호출 금지(FR-052) |

## Project Structure (Phase 3 — 추가·변경만)

```text
src/features/resource-explorer/
├── api/
│   ├── resourceExplorerApi.ts          [수정] C4~C10·D4·D5·E4/E5/E8/E11/E15/E19·G 6종 fetch, F 변경 5종(POST/PUT/DELETE/validate/discovered) + CollectServiceRequest DTO, 트리 DTO optional nsId/infraId/nodeGroupId
│   ├── resourceExplorerMapper.ts       [수정] Namespace/Infra/NodeGroup/VM 목록·요약·정보(11항목) 매핑, DailyUsage, NodeVm, DiscoveredService, ValidationIssue
│   └── resourceExplorerQueries.ts      [수정] key 확장(ns/infra/nodeGroup/vm/services), metric 표(MEMORY_/NETWORK_/FS_/GPU_/VM_*), SORT_FIELDS 확장
├── hooks/
│   ├── useResourceExplorerQueries.ts   [수정] 신규 useQuery 훅
│   └── useCollectServiceMutations.ts   [신규] create/update/delete + validate(mutation, 토스트 없음) — meta.toast
├── model/
│   ├── explorerSelection.ts            [수정] kind 추가: namespace·infra·nodeGroup(+unclassified)·vm·vmCategory(cpu|memory|network)·physicalRoot·vmRoot; monitoringStatus 노출; tabsFor 확장(node: vms/usage 활성, memory/network: monitoring, fs/gpu: monitoring)
│   ├── collectServiceDraft.ts          [신규] 위저드 draft·단계 검증·CollectServiceRequest 변환·issues field 매핑
│   └── fixtures.vm.ts                  [삭제] (009 표시용 — DESIGN-004·005로 대체)
├── components/
│   ├── NamespaceOverview.tsx           [신규] DESIGN-002 (RoleOverview·AreaListSection 골격)
│   ├── InfraOverview.tsx               [신규] DESIGN-003
│   ├── NodeGroupVmOverview.tsx         [신규] DESIGN-004 (NodeGroupOverview 골격) — VmGroupOverview.tsx 삭제
│   ├── VmOverview.tsx                  [수정] DESIGN-005 API 연동, FixtureSeriesChart 삭제 → SeriesChart
│   ├── NodeVmListTab.tsx               [신규] DESIGN-006
│   ├── NodeUsageTab.tsx                [신규] DESIGN-007
│   ├── MonitoringTab.tsx               [수정] metrics·fetcher·rangeMode(from/to | interval) prop 일반화 (DESIGN-005·008·009)
│   ├── StatusDonutCard.tsx             [신규] DESIGN-010 (innogrid DonutChart)
│   ├── ExplorerTreePanel.tsx           [수정] treeNodeIcon 상태 점 + 툴팁 (DESIGN-011)
│   ├── ContextHeader.tsx               [수정] monitoringStatus Badge
│   ├── GroupRootNotice.tsx             [신규] DESIGN-012 (안내 + AreaListSection)
│   ├── CollectServiceToolbar.tsx       [신규] 추가·편집·삭제 버튼 + 검색 (Figma 10:47480) → NodeServiceList 수정(행 선택)
│   ├── CollectServiceDeleteDialog.tsx  [신규] AlertDialog (PolicyDeleteDialog 선례)
│   ├── CollectServiceStep*.tsx         [신규] 3단계 (WizardStep* 선례)
│   ├── VmGpuGroupOverview.tsx·VmGpuInstanceDetail.tsx [수정] fixture 제거 → 501 안내 골격 (DESIGN-014)
│   └── UnsupportedNotice.tsx           [신규] 미지원 3종 문구(식별자 미제공 / 구현 전 / API 없음)
src/pages/observability/
├── ResourceExplorerPage.tsx            [수정] kind 분기 확장, FixtureBanner·VmScopeContent 삭제
└── CollectServiceWizardPage.tsx        [신규] DESIGN-013 (AlarmPolicyWizardPage 선례)
src/app/router.tsx                      [수정] 위저드 라우트 2건
```

## 구현 순서 (tasks Phase 20~26 입력)

1. 계약 §7·DESIGN 주석 규칙 확정 → 2. 선택 모델·DTO·mapper·keys 확장(식별자 필드 전제, 미지원 3종 문구) → 3. Namespace/Infra/NodeGroup/VM 연동 + 009 fixture 삭제 → 4. 노드 가상머신·자원 사용 현황 탭 → 5. 모니터링 탭 일반화(Memory/Network/FS/GPU/VM) → 6. 상태 도넛·트리 표식·그룹 루트 화면 → 7. 수집 서비스 변경(위저드·삭제·mutation·라우트) → 8. 검증·문서(quickstart §C)·회귀.

## 핵심 구현 규칙 (Phase 3 추가)

- **식별자**: 트리 필드만. 부재 → `unsupported(missing-identifier)` 문구 "조회 식별자를 서버가 제공하지 않아…". 파싱 금지.
- **미지원 3종 구분**: 식별자 미제공 / 구현 전(501, 재시도 없음) / API 없음(빈 상태) — 문구·아이콘 다름, 가짜 데이터 금지.
- **기간**: 노드 하위 모니터링 = `from/to/step`(프리셋+직접 지정), VM 계열 = `interval`만(DateField 없음). 서로 대체 금지.
- **metric 표**: API별 상수 표(응답 metric이 표에 없으면 카드 미생성). FS/GPU trend는 계약이 "변경 가능" 명시 → 표 1곳만 수정하도록 격리.
- **변경 작업**: 확인 절차(삭제 다이얼로그·위저드 요약 단계) → `isPending` 중복 차단 → 서버 성공 후 `meta.toast` 1회 + 목록 invalidate. `validate` 성공은 단계 진행만. 저장 문구는 "설정 저장", 수집 시작 표현 금지.
- **목록**: 서버 page/sort만. 배열 응답(`infra/node-groups`)은 정렬·페이지 UI 없음. 클라이언트 kind 필터 금지.
- **009 잔재**: fixtures.vm·FixtureSeriesChart·VmGroupOverview·FixtureBanner 삭제. VM GPU는 골격 + 501 안내.

---

# Phase 4 Implementation Plan: 재검증 후속 — 실측 확정 후 재연동

**Branch**: `008-resource-explorer` | **Date**: 2026-09-16 | **Spec**: [spec.md](./spec.md)
**Input**: 2026-09-16 Swagger 전수 재대조 결과 — [api-ui-differences.md §J](./api-ui-differences.md) DIFF-039~046, [ui-design-decisions.md](./ui-design-decisions.md) DESIGN-015~018, [contracts/api-contract.md §8](./contracts/api-contract.md)
**사용자 입력(이번 계획의 범위 정의)**: ① 무인증 403으로 실행 검증 미수행 — `vm/gpu/*`의 501 vs 403, 신규 6 endpoint의 200 여부 확인 필요, 검증 목적 생성·수정·삭제 금지 ② A-10 알람 `resourceType=gpu`의 `resourceId` 규칙 미정 → GPU 장치 알람 탭 보류 ③ B-4 트리 `HW_*` ↔ 020 물리 자산 `serverId` 대응 규칙 유무

## Summary

Phase 4는 **"확정 → 연동" 순서의 게이트 방식**이다. 문서(OpenAPI)에 endpoint가 있다는 사실만으로는 화면을 붙이지 않는다. 먼저 로그인 세션에서 **읽기 전용 GET 실측**으로 상태코드·응답을 확정하고(G1), 백엔드에 식별자 규칙 2건을 확인한 뒤(G2·G3), 통과한 항목만 DESIGN-015~017로 연동한다. 실측이 되지 않은 항목은 **현재의 미지원 안내를 그대로 유지**한다 — 이것이 이번 계획의 기본값이며, 미확인 상태로 화면을 노출하는 것이 더 나쁜 결과이기 때문이다(잘못된 키의 0건이 "이상 없음"으로 읽힘).

## Technical Context (Phase 4 변경분)

- **Language/Stack**: 변경 없음 — React 19 + TypeScript + Vite + TanStack Query + Tailwind + innogrid-ui
- **신규 의존성**: 없음
- **신규 컴포넌트**: 없음(전부 기존 컴포넌트 일반화 — `CpuOverview`·`StatusDonutCard`·`AlarmHistoryPanel`)
- **신규 endpoint(연동 후보 6)**: `vm/cpu/summary` · `vm/cpu/devices` · `root/node-status` · `root/vm-status` · `role/{roleName}/node-status` · `role/{roleName}/vm-status`
- **선행 종속**: 트리 응답 `nsId`·`infraId`(백엔드 요청 B-1) — 미제공 시 DESIGN-015·017은 대체 응답으로만 검증 가능
- **NEEDS CLARIFICATION (Phase 4 시작 시점 미해소)**:
  - **A-9** `vm/gpu/*` 8종의 실제 상태코드(문서 "구현 전 — 501" vs 무인증/이전 실측 403), 신규 6 endpoint의 200 여부 — **자격 증명 필요, 이 세션에서 해소 불가**
  - **A-10** 알람 `resourceType=gpu`의 `resourceId` 값 규칙 — 백엔드 답변 필요
  - **B-4** 트리 `HW_*` ↔ 020 물리 자산 `serverId` 대응 규칙 — 백엔드 답변 필요
  - **Q-7** 로그/트레이스 서브탭·상세(API 12종·Figma 10:47347)의 008 편입 여부 — 사용자 결정 필요

## Constitution Check (Phase 4)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | **통과** | 신규 UI 없음. 기존 `CpuOverview`(카드·Table)·`StatusDonutCard`(innogrid DonutChart, Phase 3 MCP 확인)·010 `AlarmHistoryPanel` 재사용. 직접 구현 없음 |
| II. Spec-Driven | **통과(강화)** | 이번 계획 자체가 추측 계약을 실측으로 대체하는 절차다. A-9/A-10/B-4/Q-7을 해소 전까지 미해소로 명시하고 임의 결정하지 않는다 |
| III. Reuse Before Creation | **통과** | 새 컴포넌트·패키지·패턴 0. 스코프 prop 추가에 의한 일반화만 |
| IV. Type Safety / Error | **통과** | 신규 DTO 2종은 [data-model.md](./data-model.md) 2026-09-16 절에 명시. `statusCounts`의 미제공 버킷을 0으로 만들지 않고 생략 |
| V. Minimal Change Scope | **통과** | DIFF-039·040·041 3건 + 실측 태스크에 한정. Q-7(로그/트레이스)은 사용자 결정 전 착수 금지 |

**게이트 위반 없음.** 단, Phase 4는 미해소 항목이 있는 상태에서 **구현 착수가 차단**된다(아래 G1~G3). 이는 위반이 아니라 설계된 정지 조건이다.

## Phase 4 게이트 (구현 선행 조건)

| 게이트 | 내용 | 방법 | 통과 기준 | 실패 시 |
|---|---|---|---|---|
| **G1** | 신규 6 endpoint + `vm/gpu/*` 8종 상태코드 실측 | 로그인 세션에서 **GET만**. Vite dev 프록시(`/api`) 경유, 브라우저 세션 토큰 사용. **POST·PUT·DELETE 금지**, 서버 데이터 생성·수정·삭제 금지 | 6종 200 + 응답 필드가 §8-1 계약과 일치 / `vm/gpu/*` 상태코드 확정(501·403 구분) | 200 미확인 endpoint는 연동 보류, 해당 화면은 현행 유지. `vm/gpu/*`가 403이면 "구현 전" 문구 대신 권한 문구로 정정(DIFF-030 비고) |
| **G2** | A-10 — 알람 `resourceType=gpu`의 `resourceId` 규칙 | 백엔드 확인(질의). 추정 호출로 대체하지 않는다 | 값 규칙 문서화 | **DESIGN-018 보류 유지** — GPU 장치 알람 탭 미구현 |
| **G3** | B-4 — 트리 `HW_*` ↔ 020 `serverId` 대응 | 백엔드 확인 | 대응 규칙 존재 여부 | 규칙 없음이면 `HW_*`를 "대응 API 미발견"으로 **확정**하고 현행 안내 유지 |
| **G4** | Q-7 — 로그/트레이스 편입 여부 | 사용자 결정 | 편입/유지 확정 | 결정 전 착수 금지. 편입 시 별도 설계(DESIGN-019~) 후 태스크 생성 |

**G1의 한계 기록**: 이 세션은 자격 증명이 없어 G1을 수행할 수 없다. 무인증 GET은 `root/summary`·`root/node-status`·`vm/cpu/summary`·`vm/gpu/summary` 전부 403(빈 body)으로, 인증 계층에서 끊겨 **501 여부를 판별할 수 없다**. G1은 사용자 세션에서 수행해야 한다.

## 구현 순서 (tasks Phase 27 입력)

1. **G1 실측** (T126) → 결과를 api-contract §5·§8에 기록
2. G1 통과분만 연동:
   - **T123** 상태 도넛 2장 (`root|role`×`node|vm-status`) — DESIGN-016. 종전 합산 도넛(T108)을 교체하고 총계 캡션에 집계 대상을 명시
   - **T122** VM CPU 개요 탭 — DESIGN-015. `CpuOverview`를 노드/VM 스코프 공용으로 일반화, `tabsFor(vmCategory:cpu)` → `['overview','monitoring']`
   - **T124** VM 알람 탭 — DESIGN-017. **VM `resourceId` 실값으로 200·필터 동작 확인 후에만 탭 노출**
3. **T125** 회귀 — 요청 수·서버 정렬/페이지·URL 복원, 식별자 미제공 서버에서 요청 0건 + "식별자 미제공" 유지(DESIGN-001)
4. **T127·T128** G2·G3 답변 반영 → DESIGN-018 해제 또는 미발견 확정
5. **T129** G4 결정 반영

T122·T123은 병렬(다른 파일). T124는 T126 선행.

## 핵심 구현 규칙 (Phase 4 추가)

- **실측 전 노출 금지**: 신규 탭·카드는 해당 endpoint의 200과 응답 필드를 확인한 뒤에만 렌더한다. 미확인 상태의 빈 응답을 "데이터 없음"으로 표시하지 않는다.
- **서버 집계 재계산 금지**: 도넛 총계·상태 버킷은 응답 값을 그대로 쓴다. `role/summary`의 합산 4상태와 도넛 값이 달라 보일 수 있으므로 도넛 캡션에 집계 대상(하이퍼바이저 수 / 물리 호스트 수 / 1세부+Tumblebug VM)을 서버 설명 그대로 표기한다.
- **응답에 없는 컬럼 생성 금지**: VM CPU 목록에는 `baseClockGhz`·`lastCollectedAt`이 없으므로 노드 CPU 목록에서 컬럼을 복사하지 않는다.
- **미지원 3종 문구 유지**: 식별자 미제공 / 구현 전(501) / 조회 API 없음. G1 결과로 `vm/gpu/*`가 403이면 "구현 전"이 아닌 권한 문구로 바꾼다 — 원인을 잘못 표기하지 않는다.
- **읽기 전용 검증**: Phase 4의 모든 검증은 GET만. 변경 API 회귀가 필요하면 Phase 3과 동일하게 `window.fetch` 대체 응답으로 한다.

## Complexity Tracking (Phase 4)

| 항목 | 판단 |
|---|---|
| 신규 추상화 | 없음 — 기존 컴포넌트에 스코프 prop 추가 |
| 신규 의존성 | 없음 |
| 되돌림 비용 | 낮음 — 도넛 교체는 Phase 3 구현물(`StatusDonutCard`) 재사용, 탭 추가는 `tabsFor` 한 곳 |

## Phase 4 산출물 상태

| 산출물 | 상태 |
|---|---|
| research.md | 갱신 완료 — D-52~D-56(2026-09-16 재검증 결정) |
| data-model.md | 갱신 완료 — `ResourceStatusDistribution`·`VmCpuListItem` |
| contracts/api-contract.md | 갱신 완료 — §8 정정·로그/트레이스 12종 계약·미발견 재확인·A-9/A-10/B-4 |
| quickstart.md | 갱신 완료 — §D Phase 27 검증 예정(D1~D4), 무인증 403 한계 명시 |
| tasks.md | 갱신 완료 — Phase 27(T122~T129), T108·T101/T104 재작업 표시 |
| 소스 구현 | **미착수 — G1~G4 게이트 통과 후** |

---

# Phase 5 Implementation Plan: 트리 `id` 파싱으로 가상머신 계열 식별자 확보

**Branch**: `008-resource-explorer` | **Date**: 2026-09-16 | **Spec**: [spec.md](./spec.md)
**사용자 결정**: 트리 `id`를 `:`로 분절해 파싱하여 `nsId`·`infraId`·`nodeGroupId`·`vmId`를 얻는다 — 백엔드 필드 추가(B-1)를 기다리지 않는다.

## Summary

Phase 4까지 가상머신 계열 화면(Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람)은 전부 구현됐으나, 트리 응답에 조회 식별자 필드가 없어 **요청 0건 + "식별자 미제공" 안내**로 대기 중이다(DESIGN-001). 이번 Phase는 그 차단을 트리 `id` 파싱으로 해제한다.

핵심 설계는 **필드 우선 · 파싱 대체(field-first, parse-fallback)** 다. 서버가 `nsId` 등을 내려주면 그 값을 쓰고, 없을 때만 `id`에서 파싱한다. 백엔드가 B-1을 반영하는 순간 파싱 경로는 자동으로 죽고, 코드 한 줄 바꾸지 않아도 계약 기반 동작으로 되돌아간다.

**기록해 둘 우려(사용자 결정으로 진행)**: 트리 `id`는 OpenAPI에 문법이 정의돼 있지 않은 서버 내부 표현이다. 접두사(`ns:`·`infra:`·`tbvm:`)나 구분자가 바뀌면 컴파일·린트·타입 검사 어디에도 걸리지 않고 런타임에서만 깨진다. 그래서 아래 세 가지를 설계로 못 박는다 — ① 파싱은 단일 모듈에만 존재 ② 형식이 어긋나면 **추측하지 않고 기존 "식별자 미제공" 경로로 되돌아간다** ③ 파싱으로 얻은 값과 서버 필드를 구분해 추적할 수 있게 한다. B-1 요청은 철회하지 않고 유지한다.

## Technical Context (Phase 5 변경분)

- **Stack**: 변경 없음. 신규 의존성·신규 컴포넌트 0 (순수 model 계층 추가)
- **신규 파일**: `src/features/resource-explorer/model/explorerIdentity.ts` 1개
- **수정 대상**: `explorerSelection.ts`(식별자 해석부), `types/explorer.ts`(출처 표기), `UnsupportedNotice.tsx`(문구 조건)
- **파싱 대상 = 가상머신 계열 전용**. 물리 노드 계열(`PHYSICAL_HOST`·마운트·GPU 장치)은 기존대로 `resourceId` 필드를 쓴다 — 파싱하지 않는다.
- **실측 확보 문법** (2026-09-16, ADMIN 세션):

  | 트리 type | `id` 형태 | 세그먼트 |
  |---|---|---|
  | `ROLE` | `role:{roleName}` | 2 |
  | `VM_ROOT` | `vmroot:{roleName}` | 2 |
  | `NAMESPACE` | `ns:{roleName}:{nsId}` | 3 |
  | `INFRA` | `infra:{roleName}:{nsId}:{infraId}` | 4 |
  | `NODE_GROUP` | `ng:{roleName}:{nsId}:{infraId}:{nodeGroupId}` | 5 |
  | `VIRTUAL_MACHINE` | `tbvm:{roleName}:{nsId}:{infraId}:{vmId}` | 5 |
  | 카테고리 | `cat:{부모 id}:{TYPE}` | 부모 + 1 |

- **NEEDS CLARIFICATION (Phase 5)**:
  - **C-1** `UNCLASSIFIED`(미분류 NodeGroup)의 `id` 형태 — 실서버에 표본 없음. `@unclassified` 규약과의 관계 미확인
  - **C-2** 파싱한 `nodeGroupId`가 `node-group/*` API에 그대로 수용되는지 — `id`는 `openstack-nodegroup-01`, `resourceId`는 `@openstack-nodegroup-01`로 `@` 유무가 다르다. **T300 실측으로 확정**
  - **C-3** 물리 노드 계열 `id` 문법(`MDC`·`PHYSICAL_HOST`) — 표본 0건. 이번 범위 밖(파싱하지 않음)

## Constitution Check (Phase 5)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | **통과** | UI 변경 없음(안내 문구 조건만 조정). 신규 컴포넌트 0 |
| II. Spec-Driven | **조건부 통과 — 편차 기록** | 계약에 없는 `id` 문법에 의존한다. 원칙상 "API 구조 추측 금지"에 걸리나, **사용자 명시 결정**이며 ① 실측으로 확인한 형태만 사용 ② 어긋나면 안전 경로로 복귀 ③ B-1 요청 유지로 완화한다. 편차 사유를 [ui-design-decisions.md](./ui-design-decisions.md) DESIGN-019에 기록 |
| III. Reuse Before Creation | **통과** | 기존 `resolveSelection` 흐름에 해석 함수 1개를 끼운다. 화면·쿼리·컴포넌트 재작성 없음 |
| IV. Type Safety / Error | **통과** | 파싱 결과는 판별 유니언 + `null`. 타입 단언·`any` 없음. 실패를 조용히 삼키지 않고 기존 `unsupported('missing-identifier')`로 표면화 |
| V. Minimal Change Scope | **통과** | 신규 1파일 + 수정 3파일. 물리 노드 계열·목록·차트는 건드리지 않음 |

**게이트 통과.** 원칙 II의 편차는 사용자 결정에 따른 것으로, 무단 이탈이 아니라 기록된 예외다.

## 설계

### 1. `model/explorerIdentity.ts` (신규) — 파싱을 가두는 단일 지점

```text
parseTreeId(id) → VmIdentity | null
  VmIdentity = { roleName, nsId, infraId?, nodeGroupId?, vmId? }
```

- **접두사 + 세그먼트 수를 함께 검증**한다. 예: `ns:`인데 세그먼트가 3이 아니면 `null`.
  값 자체에 `:`가 섞여 들어오면 세그먼트 수가 어긋나 **자동으로 거부**된다 — 잘못된 값을 만들어내는 대신 안전하게 실패한다.
- 카테고리(`cat:…:{TYPE}`)는 **알려진 트리 `type` enum으로 끝나는 접미사만** 떼어 부모 id를 복원한다.
- 빈 세그먼트(`ns:ADMIN:`)는 `null`.
- 이 파일 밖에서 `id.split(':')`를 쓰지 않는다 — 린트 대상 규칙으로 문서화.

### 2. `model/explorerSelection.ts` (수정) — 필드 우선, 파싱 대체

각 식별자 해석부를 다음 순서로 바꾼다.

```text
nsId   = nsNode.nsId      ?? parseTreeId(nsNode.id)?.nsId      ?? 미지원
infraId= infraNode.infraId?? parseTreeId(infraNode.id)?.infraId?? 미지원
…
```

- 서버 필드가 있으면 **항상 그쪽이 이긴다**(B-1 반영 시 자동 전환).
- 둘 다 없으면 지금과 동일하게 `unsupported('missing-identifier')` — 요청을 보내지 않는다.
- 물리 노드 계열 분기는 **손대지 않는다**.

### 3. 식별자 출처 추적

`ExplorerSelection`에 `identitySource: 'field' | 'parsed'`를 싣는다. 쿼리 파라미터에는 넣지 않는다(조회에 영향 없음).
용도는 두 가지 — ① 파싱 경로로 동작 중임을 개발자가 확인 ② B-1 반영 후 `'parsed'`가 사라지는지로 전환 완료를 판정.

### 4. 안내 문구

`missing-identifier` 안내는 유지하되, 이제 "파싱도 실패한 경우"에만 도달한다. 문구에 **트리 `id` 형식이 예상과 다르다**는 사실을 덧붙여, 백엔드 형식 변경 시 원인을 바로 알 수 있게 한다.

## 구현 순서 (tasks 단계 입력)

1. **T300 (선행·차단)** — C-2 실측: 파싱한 `nodeGroupId`(`openstack-nodegroup-01`)로 `node-group/summary`·`top`·`vms` 호출해 200 확인. `@` 접두 형태도 함께 비교. **GET만**
2. T301 `explorerIdentity.ts` 신규 + 파싱 규칙
3. T302 `explorerSelection.ts` 필드 우선·파싱 대체 적용 + `identitySource`
4. T303 안내 문구 조정
5. T304 단위 테스트(T047 승인 시) — 정상 6종, 세그먼트 수 불일치, 빈 세그먼트, `:` 포함 값, 카테고리 중첩
6. T305 브라우저 검증 — 실서버에서 Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람 6화면이 실제로 데이터를 그리는지
7. T306 문서 갱신 — DESIGN-001 개정, DESIGN-019 신설, api-contract §12(`id` 문법), quickstart §E

## 핵심 구현 규칙

- **파싱 실패 = 미지원**. 부분적으로만 파싱된 값으로 요청을 보내지 않는다.
- **물리 노드 계열은 파싱 금지**. 표본이 없어 문법을 모른다(C-3).
- **`resourceId`는 여전히 파싱하지 않는다**. `TB:` 접두·`/` 경로·`@` 표식이 섞인 합성 문자열이라 `id`보다 불안정하다.
- **B-1 철회 금지**. 백엔드 요청서의 B-1 항목은 "필드가 오면 파싱을 제거한다"는 주석과 함께 유지한다.

## Complexity Tracking

| 항목 | 판단 |
|---|---|
| 신규 추상화 | 파싱 모듈 1개 — 계약 외 의존을 한 곳에 격리하기 위한 것으로, 분산시키는 쪽이 훨씬 위험하다 |
| 되돌림 비용 | 낮음 — B-1 반영 시 `?? parseTreeId(...)` 구문과 파일 1개를 지우면 끝 |
| 잔존 리스크 | 백엔드가 `id` 문법을 바꾸면 런타임에서만 드러난다. 완화책은 안전 실패 + `identitySource` 추적이며, 제거책은 B-1뿐이다 |

---

# Phase 6 Implementation Plan: 최신 API 재조사 반영 — 식별자 개명 · 그룹 루트 · 신규 VM 카테고리

**작성**: 2026-09-17 | **브랜치**: 008-resource-explorer | **상태**: 계획 (소스 미구현)
**입력**: [spec.md Phase 6](./spec.md) FR-053~077 · SC-007~012 | [api-ui-differences.md §K](./api-ui-differences.md) DIFF-047~060 |
[contracts/api-contract.md §14](./contracts/api-contract.md) | [contracts/api-query-contract.md §11](./contracts/api-query-contract.md) |
[ui-design-decisions.md Phase 6](./ui-design-decisions.md) DESIGN-020~031 | [research.md D-60~D-72](./research.md) | [data-model.md Phase 6](./data-model.md)

## Summary

2026-09-17 Swagger 전수 재조사(322 path / 392 operation, 자원 탐색기 122)의 결과를 4개 우선순위로 나눠 반영한다.

1. **VM 식별자·GET 계약 개명** `nodeId` → `vmId` — 실제 코드 변경은 `vmParams()` 1줄이다. 나머지 계층(선택 모델·query key·캐시 무효화·URL)은 이미 `vmId` 명칭이라 **변경 없음**이 조사 결과다. 다만 트리에 `vmId` 필드가 생기면서 **목록 링크 2곳이 달라진다**(§1.3).
2. **그룹 루트 연결** `PHYSICAL_ROOT`·`VM_ROOT`에 전용 API 6종이 신설됐다 → DESIGN-012(안내 + 역할 목록 재표시) 폐지, 전용 화면 2개 신설.
3. **신규 VM 카테고리 6종 + 노드 5종** 연동 — 응답 스키마가 노드·VM 동형이라 **스코프 어댑터 1개로 화면을 공유**한다.
4. **미지원 처리 제거·회귀 검증** — `no-api` 대상이 11종 줄어들고 `DISK`·`HW_*`·VM GPU만 남는다. 동시에 재조사에서 발견한 **기존 연동분의 계약 드리프트**(노드 CPU metric enum·기간 파라미터)를 함께 고친다.

**선행 블로킹**: 우선순위 4의 계약 드리프트(DIFF-049·050)를 먼저 고친다. 지금 노드 CPU 모니터링은 계약에서 사라진 metric 코드로 요청하고 있어,
이를 둔 채 신규 카테고리를 붙이면 같은 잘못된 기간 파라미터 패턴이 11벌 복제된다.

## Technical Context (Phase 6 변경분)

| 항목 | 값 |
|---|---|
| 언어·런타임 | 기존과 동일 — React 19 · TypeScript · Vite |
| 신규 의존성 | **없음** (헌법 III) |
| 공통 기반 재사용 | `shared/api` `apiClient`(인증 헤더·401 refresh·재시도 정책 내장) · `PageResponse` · `shared/hooks/useWidgetQuery` · `mutationToast`(이번 범위는 **GET만이라 토스트 대상 없음**) |
| 신규 API | 25종 — VM 카테고리 19 · 그룹 루트 6. **전부 GET** |
| 변경 API | `vm/*` 파라미터 개명 27 · 노드 trend 기간·enum 5 |
| 변경 없음 확인 | 트리 endpoint 4 · `node/{nodeId}/**` 기존 47 GET · `mdc/*`·`namespace/*`·`infra/*`·`node-group/*` · 알람 스코프 |
| 실측 상태 | **문서 기준 판정**. 실응답 200 미검증(A-11) — 자격증명 미보유. 트리 신규 필드 값 형식 미확인(A-12) |
| NEEDS CLARIFICATION | 없음 — 미확정 사항은 전부 A-11~13 · B-6~7 · Q-12~13으로 **명시적 미해소** 처리했고, 어느 것도 구현 착수를 막지 않는다(§게이트) |

## Constitution Check (Phase 6)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | **통과** | 신규 화면 13개 전부 **기존 컴포넌트 조합**으로 구성 — `MetricCard`·`GaugeCell`·`StatusDonutCard`(innogrid DonutChart, Phase 3 MCP 확인)·`StatusStackBar`·`SectionCard`·`MonitoringTab`·`PanelSection`. innogrid 직접 사용은 `Table`·`Select`·`Badge`·`LineChart`로 **전부 기존 사용 실적이 있는 컴포넌트**다. **신규 innogrid 컴포넌트 도입 0 → 이번 Phase의 MCP 신규 조회 대상 없음**. 새 직접 구현도 0 |
| II. Spec-Driven | **통과** | 계약은 2026-09-17 `/v3/api-docs` 전수 대조로만 기술했고, 문서에 없는 것(Process 상태 코드 의미·그룹 404의 권한 의미·`HW_*` 대응)은 **추측하지 않고** D-67·Q-12·B-4로 남겼다. spec FR-053~077 ↔ DIFF-047~060 ↔ DESIGN-020~031 ↔ 본 계획 §구현 순서가 1:1 대응 |
| III. Reuse Before Creation | **통과** | 신규 패키지 0. VM File system은 **노드 화면 재사용으로 신규 컴포넌트 0**(D-66). 카테고리 화면은 스코프 어댑터로 노드·VM 공유(D-65) — 분리 작성 시 발생할 11×2벌 중복을 없앤다. 공통 `apiClient`·`useWidgetQuery`·`PageResponse` 그대로 |
| IV. Type Safety / Error | **통과** | 신규 DTO 13종 전 필드 optional + mapper null 보존([data-model.md](./data-model.md) Phase 6). `CategoryScope`·`TrendPeriod` 판별 유니언으로 잘못된 조합을 타입에서 차단. `any`·단언·빈 catch 없음. **미수집(`null`)·콜렉터 미탑재·값 0·빈 시리즈를 서로 다르게 표면화**(FR-066) |
| V. Minimal Change Scope | **통과(정당화 1건)** | feature 내부 변경에 한정. **정당화**: 우선순위 1~3에 포함되지 않은 DIFF-049·050(노드 CPU metric·기간)을 함께 고친다 — 사용자 요청 범위 밖이나 ① 같은 파일·같은 상수·같은 `MonitoringTab`을 건드리므로 분리하면 두 번 고쳐야 하고 ② 현재 코드가 **계약에 없는 값으로 요청**하고 있어 신규 카테고리가 같은 결함을 복제한다. 범위 확대는 이 2건뿐이며 타 feature·`shared`는 무변경 |

**게이트 결과: 통과.** 미해소 항목(A-11~13·B-6~7·Q-12~13)은 어느 것도 착수를 막지 않으나, **A-12는 T326의 전환 방향을 바꿀 수 있어** 실측을 선행 권고한다(§게이트).

## 우선순위 1 — VM 식별자·GET 계약 개명 (DIFF-047 · DIFF-048)

### 1.1 실제 변경 범위 — 1줄

```ts
// api/resourceExplorerApi.ts
const vmParams = (scope: VmScope): QueryParams =>
  ({ roleName: scope.roleName, nsId: scope.nsId, infraId: scope.infraId, vmId: scope.vmId })  // ← nodeId → vmId
```

`vm/*` 27 GET 전부가 이 함수를 경유하므로 호출부 수정은 없다. **`nodePath()` 이하 60 operation·타 feature·GET 이외는 건드리지 않는다**(FR-054).

### 1.2 영향 없음을 확인한 계층 (사용자 질문에 대한 조사 결과)

| 계층 | 영향 | 근거 |
|---|---|---|
| **트리 선택** | **없음** | `ExplorerSelection`의 `vm`·`vmCategory` kind가 이미 `vmId` 필드명. `resolveSelection`도 `vmId` 변수 |
| **URL 복원** | **없음** | URL은 `?node={treeId}&tab={tab}` — **트리 id**를 싣는다(`ResourceExplorerPage` `NODE_PARAM`). 요청 파라미터명과 무관하며 트리 id 문법도 변경 없음 |
| **Query Key** | **없음** | `keys.vm(nsId, infraId, vmId, part)` — 이미 `vmId` |
| **캐시 무효화** | **없음** | `invalidateKeyFor(selection)` → `[…,'vm', selection.vmId]` — 이미 `vmId` |
| **응답 DTO·mapper·ViewModel** | **없음** | `VmInfoResponse.vmId` 등은 **이전 계약에서도 `vmId`**였고 코드도 그 이름을 읽는다(FR-055) |
| **테스트·fixture** | **대상 없음** | resource-explorer에 테스트·fixture 없음(DIFF-001로 제거 완료) |

> 즉 **개명 자체는 네트워크 경계 1줄**이다. 아래 1.3이 이번 우선순위에서 실제로 손이 가는 부분이다.

### 1.3 목록 링크·상세 이동 — 트리 `vmId` 필드로 **개선되는** 2곳 (DIFF-048)

트리에 `vmId`가 생기면서, 지금까지 성립하지 않던 "목록 행 → 트리 VM 노드" 대응이 가능해진다.

| 위치 | 현재 | 변경 |
|---|---|---|
| `NodeGroupVmOverview.tsx:76` | `findVmTreeId(..., {type:'VIRTUAL_MACHINE', vmId})`가 내부에서 **`item.resourceId === match.vmId`**로 비교한다. 트리 `resourceId`는 `TB:ns/infra/vm` 원형, 목록 `vmId`는 순수 id라 **대응이 어긋나 링크가 조용히 텍스트로 떨어질 수 있다** | `findVmTreeId`의 VM 분기를 **`item.vmId === match.vmId`**로 교체 — 같은 의미의 값끼리 비교 |
| `NodeVmListTab.tsx:30` | 주석 그대로 **"이름 링크 없음 — `vmId` ↔ 트리 VM `resourceId` 대응이 계약에 없다"** | 대응이 생겼으므로 **이름 링크를 추가**한다(`resolveTreeId`). 노드 가상머신 탭 → VM 상세 이동이 열린다 |

`findTreeIdByResource`(물리 노드·마운트·GPU 장치)는 **변경하지 않는다** — 물리 계열은 계속 `resourceId` 기준이고 트리 필드가 추가되지 않았다.

### 1.4 식별자 취득 경로 통일 (DESIGN-030)

`resolveSelection`에서 VM만 "파싱 1순위"였던 예외(DESIGN-019 보강)를 **필드 우선**으로 되돌린다.

```
item.vmId ?? parseTreeId(item.id)?.vmId ?? unsupported('missing-identifier')
```

- `vmResourceId`(알람 스코프용 `resourceId` 원형)는 **그대로 유지**한다 — 알람은 여전히 원형을 요구한다(DIFF-041).
- `explorerIdentity.parseTreeId`는 **삭제하지 않고 fallback으로 남긴다**(FR-057). 삭제 조건은 A-12 해소.
- **위험**: 트리 `vmId`가 순수 id가 아니면 필드 우선 전환 즉시 VM 계열 전 화면이 404가 된다(§13에서 실증된 실패 양상) → §게이트의 선행 실측.

## 우선순위 2 — 물리 노드 그룹 · 가상머신 그룹 (DIFF-056~060 · DESIGN-027~029·031)

### 2.1 트리 ↔ 화면 연결

트리 `type`과 선택 kind는 **이미 존재한다**(`physicalRoot`·`vmRoot`). 바뀌는 것은 **렌더 대상과 탭뿐**이다.

- `tabsFor`: `[]`(탭 없음) → `['overview']`
- `ResourceExplorerPage`: `<GroupRootNotice variant=… />`(261행) → `<PhysicalRootOverview>` / `<VmRootOverview>`
- `GroupRootNotice.tsx` **삭제**(DESIGN-012 폐지, 우선순위 4)

### 2.2 화면 구성 — 기존 패턴 이식 (창작 아님)

| 영역 | 물리 노드 그룹 | 가상머신 그룹 | 재사용 컴포넌트 |
|---|---|---|---|
| KPI 카드 3 | MDC 수 / 물리 호스트 수 / **가상자원** 수 | Namespace 수 / Infra 수 / **가상머신** 수 | `MetricCard` (역할 화면과 동일 그리드) |
| 상태 카드 4 | Running·Pending·Stop·Error | 동일 | `MetricCard` + Pending 보라(DIFF-010·028) |
| 도넛 1 | 노드 상태(총계=물리 호스트 수) | 가상머신 상태(총계=**Tumblebug VM 수**) | `StatusDonutCard`(DESIGN-016) |
| 목록 | MDC 테이블 — 이름·노드 수·노드 상태·가상자원 수·가상자원 상태 | Namespace 테이블 — 이름·nsId·Infra 수·VM 수·VM 상태·수집 상태 | innogrid `Table` + `StatusStackBar` + `NodeListSection` 서버 정렬·페이징 패턴 |
| 행 링크 | 이름 → 트리 `MDC`(`findTreeIdByResource`) | 이름 → 트리 `NAMESPACE`(`nsId` 필드) | 기존 `resolveTreeId` 패턴 |

**라벨 분리 근거(D-72)**: 물리 그룹 `vmCount`는 "호스트 위 1세부 **가상자원**", 가상 그룹 `vmCount`는 "**Tumblebug VM**" — 모수가 다르다. 같은 말로 부르면 두 화면 수치가 어긋난 것처럼 보인다.

### 2.3 캐시 분리 (DESIGN-031 — 이 우선순위의 유일한 함정)

두 그룹은 **`roleName`만으로 식별**된다. 키에 계층 리터럴을 넣지 않으면 역할 화면과 **3중 충돌**해 물리 KPI 자리에 가상 KPI가 표시된다.

```
역할     ['resource-explorer','role',roleName,'summary'|'node-status'|'vm-status'|'areas',…]
물리 그룹 ['resource-explorer','role',roleName,'physical-root','summary'|'node-status'|'mdcs',…]
가상 그룹 ['resource-explorer','role',roleName,'vm-root','summary'|'vm-status'|'namespaces',…]
```

`invalidateKeyFor`에 두 kind를 추가할 때 `['resource-explorer','role',roleName]`을 반환하면 안 된다 — 자동 갱신 60초마다 세 화면이 함께 재요청된다.

### 2.4 기존 화면 대체 없음 (FR-074)

역할·MDC·Namespace·Infra·NodeGroup 화면은 **그대로 유지**한다. 그룹 루트는 역할과 MDC/Namespace **사이**의 계층이며, `physical-root/node-status`가 역할 도넛과 같은 값이어도 **화면 간 값을 옮겨 쓰지 않고 계층 전용 endpoint를 쓴다**(DIFF-060).

## 우선순위 3 — 신규 VM 카테고리 (DIFF-051·052·055 · DESIGN-020~026)

### 3.1 스코프 어댑터 (D-65) — 이 우선순위의 핵심 설계

응답 schema·metric enum이 노드·VM 동형이므로 화면을 공유한다.

```ts
export type CategoryScope =
  | { kind: 'node'; nodeId: string }
  | { kind: 'vm'; roleName: string; nsId: string; infraId: string; vmId: string }

function categoryRequest(scope, category, suffix) {
  return scope.kind === 'node'
    ? { url: `${BASE}/node/${encodeURIComponent(scope.nodeId)}/${category}/${suffix}`, params: {} }
    : { url: `${BASE}/vm/${category}/${suffix}`, params: { roleName, nsId, infraId, vmId } }
}
```

화면 컴포넌트는 `CategoryScope`만 받는다. **어댑터로 흡수하지 않는 차이 3종**은 타입으로 드러낸다:
`cpu/devices` 정렬 필드(노드 9 / VM 5) · Memory·Network metric enum · 기간 모드(§3.3).

### 3.2 화면 5종 + 재사용 1종

| 카테고리 | 개요 | 모니터링 | 컴포넌트 |
|---|---|---|---|
| Disk I/O | 카드 8 + 장치 목록(사용률만 `GaugeCell`) | 7 metric + **`device` Select**(기본 "전체 합산") | `DiskIoOverview` 신규 |
| Swap | 카드 6 | 6 metric | `SwapOverview` 신규 |
| System | 카드 7(`formatUptime`) + 정보 표 8행 | 5 metric | `SystemOverview` 신규 |
| Process | 카드 5 + 상태별 칩(**서버 코드 원값**) | 5 metric | `ProcessOverview` 신규 |
| Service Status | 카드 6 + 유닛 목록(`state` 필터·`keyword`) | 3 metric | `ServiceStatusOverview` 신규 |
| **File system (VM)** | — | — | **`FileSystemOverview`·`FileSystemDetail` 재사용 — 신규 0**(D-66) |

신규 컴포넌트 **5개**로 노드 5 + VM 6 = **11 카테고리**를 모두 덮는다.

### 3.3 기간 파라미터 유니언 (DIFF-050 · D-64)

```ts
type TrendPeriod =
  | { mode: 'interval'; interval: IntervalCode }                 // 노드·VM 전 카테고리
  | { mode: 'range'; from: number; to: number; step: string }    // 노드 GPU(그룹·장치) 뿐
```

`MonitoringTab`의 DateField 직접 지정은 `mode:'range'`에서만 렌더한다 — `interval` 모드에서 렌더하면 **동작하지 않는 UI**가 된다(FR-060, 기존 규칙 승계).

## 우선순위 4 — 미지원 처리 제거 · 계약 드리프트 · 회귀 검증

### 4.1 제거 대상

| 대상 | 처리 |
|---|---|
| `GroupRootNotice.tsx` | **파일 삭제** — DESIGN-012 폐지 |
| `CATEGORY_BY_TYPE` 밖으로 떨어져 `no-api`가 되던 `DISK_IO`·`PROCESS`·`SERVICE_STATUS`·`SWAP`·`SYSTEM` | 매핑 추가 → `no-api` 경로에서 제외 |
| `vmGpu` 안내 문구 "8종" | **7 operation**으로 정정(DIFF-053). 안내 자체는 **유지** — 여전히 501 |
| `DISK` 단독 · `HW_*` 7종 | `no-api` **유지**(FR-077) + 사유 주석 갱신 |
| `explorerIdentity.ts` | **유지**(fallback) — A-12 해소 후 별도 태스크로 삭제 |

### 4.2 계약 드리프트 수정 (범위 확대 정당화분)

- `CPU_TREND_METRICS` 6종 → 9종으로 교체하고 `VM_CPU_TREND_METRICS`와 **단일 상수로 통합**(D-63)
- 노드 trend 5함수(`fetchCpuTrend`·`fetchMemoryTrend`·`fetchNetworkTrend`·`fetchFsTrend`·`fetchFsMountTrend`)를 `interval`로 전환
- `model/period.ts`의 기간→`step` 고정표를 **노드 GPU 전용**으로 축소
- Query Key에서 노드 카테고리 trend의 `from,to,step` → `interval`

### 4.3 회귀 검증 (SC-007~012)

| 검증 | 방법 |
|---|---|
| SC-007 | 네트워크 탭 — `vm/*`에 `nodeId=` **0건**·`vmId=` 존재, `node/{nodeId}/**` 경로 불변 |
| SC-008 | 신규 11 카테고리 실데이터 렌더 / `DISK`·`HW_*`·VM GPU는 안내 유지 |
| SC-009 | 노드 CPU 차트 9장, 요청에 `from/to/step` **없음** / 노드 GPU 차트에는 **있음** |
| SC-010 | 물리 그룹 ↔ 가상 그룹 **연속 선택** 시 KPI·도넛·목록 섞임 없음 |
| SC-011 | 미수집·콜렉터 미탑재·값 0 구분 표시, 서버가 주지 않은 수치 없음 |
| SC-012 | `grep -rn` — DIFF-047~060 · DESIGN-020~031 주석 완전 표기 |
| 기존 회귀 | 역할·MDC·노드·Namespace·Infra·NodeGroup·VM·VM CPU 8화면이 종전대로 동작(우선순위 1의 "영향 없음" 검증) |

## 핵심 구현 규칙 (Phase 6 추가)

### R1. 활성 자원·탭 중심 조회 (과요청 방지)

- 모든 쿼리는 **현재 선택된 자원 + 현재 탭**에서만 `enabled`가 된다 — 기존 훅 규약(`enabled` 게이팅 53곳) 승계.
  신규 카테고리 화면도 `개요` 탭에서 요약·목록을, `모니터링` 탭에서 trend를 켠다. **탭 전환 전에는 요청하지 않는다.**
- 모니터링 탭의 metric별 병렬 요청은 **해당 탭이 활성일 때만** 발사한다. 카테고리 5종이 동시에 켜지는 일이 없도록 선택 kind로 1개만 렌더한다.
- `AbortSignal`을 계속 전 요청에 전달한다(기존 59곳) — 선택을 빠르게 바꾸면 이전 요청이 취소된다.
- 자동 갱신 60초(DIFF-020)는 **현재 계층 prefix만** 무효화한다(§2.3).

### R2. 응답 역전 방지

- **선택 전환**: 자원별로 query key가 다르고(`nodeId`/`vmId`가 키에 포함) `placeholderData`를 쓰지 않으므로,
  늦게 도착한 이전 자원의 응답이 현재 화면에 그려지지 않는다. **이 성질을 깨지 않기 위해 신규 화면에도 `placeholderData`·`keepPreviousData`를 넣지 않는다.**
- **가변 파라미터는 전부 key에 넣는다** — 목록 `list`(page·size·sort·필터), trend `metric`·`interval`,
  그리고 **Disk I/O의 `device`**(신규 · 누락 시 필터 전환 시점에 역전이 생긴다), Service Status의 `state`·`keyword`, 마운트의 `mountPath`.
- 그룹 루트는 `roleName`이 같아 키가 겹치므로 **계층 리터럴로 분리**한다(§2.3) — 역전이 아니라 교차 오염이지만 증상은 같다.

### R3. 부분 실패 처리

- **위젯 단위 격리**를 유지한다 — 기존 `useWidgetQuery` + `WidgetStateNotice`(최초 실패 시 오류 + "다시 시도", 501은 재시도 버튼 없음).
  한 카드가 실패해도 같은 화면의 다른 카드·목록·차트는 표시된다.
- **404는 오류가 아니다** — VM 마운트 `mount/summary`·`mount/info`의 404는 "표본 없음" **빈 상태**로 처리하고 토스트를 띄우지 않는다(FR-068).
  그룹 루트의 404(토큰 역할 불일치)는 "역할 범위 밖"으로 표시하고 **권한을 단정하지 않는다**(FR-075 · Q-12).
- **`tumblebugUnavailable`은 부분 성공**이다(DESIGN-029) — 값을 그대로 보여주고 경고 배지만 붙인다.
  오류 상태로 바꾸거나 재시도 버튼을 달지 않는다. 요청은 성공했다.
- **수집 미탑재는 실패가 아니다** — `--collector.processes`/`systemd` 부재는 정상 응답의 `null`이다.
  배지 + `-`로 표시하고 `0`으로 쓰지 않는다(FR-066 · D-68).
- 이번 범위는 **GET 전용**이라 변경 토스트(`mutationToast`) 대상이 없다. 공통 토스트 계약은 건드리지 않는다.

### R4. 공통 기반 재사용

`shared/api` `apiClient`를 그대로 쓴다 — 인증 헤더 주입·401 refresh 후 재시도·`PageResponse` 언래핑이 이미 들어 있어
신규 25 endpoint에 인증/에러 처리 코드를 추가로 쓰지 않는다. 재시도 제외 상태(401·403·404·501)도 기존 `NO_RETRY` 규약을 따른다.

## 구현 순서 (tasks Phase 35~40 — [tasks.md](./tasks.md) T318~T361, **완료**)

| Phase | 내용 | 태스크 | 의존 |
|---|---|---|---|
| **35** | 계약 정합 — 개명 + 노드 CPU enum·기간 드리프트 (재작업) | T318~T324 | **블로킹** |
| **36** | [US1] 트리 식별자 필드 반영 + 목록 링크 2곳 | T325~T330 | Phase 35 |
| **37** | 스코프 어댑터·유니언·DTO·metric 표 (Foundational) | T331~T337 | Phase 35 |
| **38** | [US4·US5] 신규 카테고리 화면 5 + VM FS 재사용 | T338~T345 | Phase 37 |
| **39** | [US8] 그룹 루트 2화면 | T346~T352 | **독립 — 36~38과 병렬 가능** |
| **40** | 검증·회귀·실측 | T353~T361 | 전부 |

> Phase 35~40 전부 완료. T361(파싱 모듈 삭제)은 조건 충족으로 **Phase 41에서 T361~T365로 세분화**됐다.

**MVP = Phase 35 + Phase 39**. 계약 드리프트 수정(기존 화면 복구)과 그룹 루트 2화면이 가장 작고 서로 독립적인 가치 단위다.

## Phase 6 게이트 (착수 선행 조건)

> **2026-09-18 갱신 — G1·G2·G3 전부 해소, 중단 조건 미발생.** 실측 결과와 그 여파는 [Phase 7](#phase-7-implementation-plan-실측-후속--게이트-해소-반영과-잔여-정리)에 정리했다.
> 요약: 트리 `vmId`는 순수 id(G1 해소) · 신규 카테고리 전부 200(G2 해소) · 구 metric은 **403 거부**라 DIFF-049는 필수 수정이었다(G3 해소).


| 게이트 | 내용 | 미충족 시 |
|---|---|---|
| **G1 (권고)** | **A-12 선행 실측** — 로그인 세션에서 `GET /tree`의 신규 `vmId` 필드 값이 §13의 순수 id인지 확인 | **적용 대상 T326·T328·T329 3건.** ① T326(필드 우선 전환): 값이 원형이면 **VM 계열 전 화면 404** ② T328(`findVmTreeId`를 `item.vmId` 기준으로 교체)·T329(노드 VM 탭 링크): 값이 다르면 **매칭이 실패해 링크가 조용히 텍스트로 떨어진다** — 404보다 발견이 어렵다. 미확인 상태로 착수하려면 파싱 1순위를 유지한 채 필드를 **검증용으로만** 읽어 `identitySource`로 비교 관측한다 |
| **G2 (권고)** | **A-11** — 신규 25 endpoint 중 카테고리 `summary` 6종·그룹 루트 2종의 실응답 200 | 문서 기준으로 착수하되, 403이면 미매핑·권한·미구현 구분이 불가하므로(§11) 화면을 "구현 전"으로 단정하지 말고 백엔드에 확인 |
| **G3 (선택)** | **B-6** — 노드 CPU 구 metric 코드의 과도기 호환 여부 | 호환이 없으면 T319는 **즉시 반영해야 하는 수정**이고, 있으면 순서를 뒤로 미룰 수 있다 |
| **G4 (차단 아님)** | Q-12(그룹 404 문구) · Q-13(신규 화면 레이아웃 사후 승인) | 착수를 막지 않는다. Q-12는 권한을 단정하지 않는 중립 문구로 진행 |

**중단 조건**: T359 실측에서 트리 `vmId`가 `resourceId` 원형으로 확인되면 T326 전환을 **중단**하고 파싱 1순위를 유지한 채 보고한다 —
틀린 식별자로 만든 화면은 "데이터 없음"과 구분되지 않는다(Phase 5 중단 조건 승계).

## Complexity Tracking (Phase 6)

| 항목 | 판단 |
|---|---|
| 신규 파일 | 7개 — 컴포넌트 5(`DiskIo`·`Swap`·`System`·`Process`·`ServiceStatus`Overview) + 그룹 2(`PhysicalRootOverview`·`VmRootOverview`) |
| 삭제 파일 | 1개 — `GroupRootNotice.tsx`. (`explorerIdentity.ts`는 A-12 해소 후 별도) |
| 신규 추상화 | 2개 — `CategoryScope`·`TrendPeriod`. **둘 다 중복 제거·오류 차단이 목적**이며 그 외 추상화는 도입하지 않는다 |
| 정당화가 필요한 범위 확대 | 1건 — DIFF-049·050(§Constitution Check V) |
| 신규 패키지 | 0 |
| 미해소 이월 | A-10(GPU 장치 알람)·Q-7(로그/트레이스)·B-4(`HW_*`) — Phase 6에서 다루지 않는다 |

## Phase 6 산출물 상태

| 산출물 | 상태 |
|---|---|
| [spec.md](./spec.md) Phase 6 | 갱신 — FR-053~077 · SC-007~012 |
| [research.md](./research.md) | 갱신 — D-60~D-72 + 실응답 검증 한계 |
| [data-model.md](./data-model.md) Phase 6 | 갱신 — `CategoryScope`·`TrendPeriod`·신규 DTO 13종·그룹 루트 4종·트리 `vmId` |
| [contracts/api-contract.md](./contracts/api-contract.md) §14 | 갱신 — 변경표 14행 · VM 27 GET 전수표 · 노드 변경분 · 그룹 6종 · 카테고리 지원 매트릭스 · 실측 계획 |
| [contracts/api-query-contract.md](./contracts/api-query-contract.md) §11 | 갱신 — 선택 kind · 탭 · query key · 기간 유니언 · 스코프 어댑터 · 주석 위치 |
| [ui-design-decisions.md](./ui-design-decisions.md) Phase 6 | 갱신 — DESIGN-020~031 |
| [api-ui-differences.md](./api-ui-differences.md) §K | 갱신 — DIFF-047~060 · A-11~13 · B-6~7 · Q-12~13 |
| [tasks.md](./tasks.md) Phase 35~40 | **완료** — T318~T361 |
| [quickstart.md](./quickstart.md) Phase 6 | 갱신 — 검증 시나리오 SC-007~012 |
| 소스 | **미구현** (사용자 지시) |
---

# Phase 7 Implementation Plan: 실측 후속 — 게이트 해소 반영과 잔여 정리

**작성**: 2026-09-18 | **브랜치**: feat/008-resource-explorer-api-recheck | **상태**: Phase 6 구현·실측 완료, 잔여 3건
**입력**: [quickstart.md §F 실측 기록](./quickstart.md) · [api-ui-differences.md §K-8](./api-ui-differences.md) · Phase 6 계획(위)

## Summary

2026-09-18 로그인 세션 실측(ADMIN · GET만 · 서버 변경 0건)으로 **Phase 6의 게이트 G1~G3가 전부 해소**됐다.
문서 기준으로 판단했던 항목이 실응답으로 확정됐고, 그 결과 ① 되돌릴 필요가 없어진 것 ② 오히려 다행이었던 것
③ 새로 열린 작업 ④ 외부 조건 때문에 막힌 것이 갈렸다. 이 절은 그 갈래를 정리하고 잔여 작업만 남긴다.

**핵심**: Phase 6 구현은 **되돌릴 것이 없다**. 중단 조건(트리 `vmId`가 원형일 경우)은 발생하지 않았고,
오히려 범위 확대로 함께 고친 DIFF-049가 **없었다면 노드 CPU 모니터링이 전부 실패 중이었다**는 것이 드러났다.

## Technical Context (Phase 7 변경분)

| 항목 | 값 |
|---|---|
| 실측 환경 | `http://101.79.72.52:8080` · ADMIN 토큰(roles `ADMIN,USER`) · GET 전용 · 서버 변경 0건 |
| 표본 | 가상머신 1건(`openstack / openstack-infra-01 / openstack-nodegroup-01-1`). **물리 노드 0건** |
| 신규 의존성 | **없음** |
| 코드 변경 | `groupRootErrorMessage` 1곳(서버 message 우선) — 실측이 드러낸 개선 |
| NEEDS CLARIFICATION | 없음. 잔여는 전부 **외부 조건 대기**(표본·계정·사용자 결정)로 분류됨 |

## 게이트 해소 결과 (Phase 6 §게이트 갱신)

| 게이트 | 이전 | 실측 결과 | 계획에 미치는 영향 |
|---|---|---|---|
| **G1 (A-12)** | 권고 — 미확인 시 T326·T328·T329 위험 | **해소** — 트리 `vmId` = 순수 id(`openstack-nodegroup-01-1`), `resourceId`는 원형 별도 유지 | **중단 조건 미발생.** 전환 유지. **T361(파싱 모듈 삭제)이 잠금 해제됨** |
| **G2 (A-11)** | 권고 — 문서 기준 착수 | **해소** — VM 신규 6 카테고리 전부 200 + 실데이터. 노드 5종은 라우트 매핑 확인(404) | 문서 기준 판정이 전부 사실로 확인. 변경 없음 |
| **G3 (B-6)** | 선택 — 호환 있으면 순서 조정 가능 | **해소(호환 없음)** — 구 `CPU_USAGE` **403 거부**, 신규 `CPU_USED`만 수용 | **DIFF-049는 선택이 아니라 필수 수정이었다.** 범위 확대(헌법 V 정당화)가 결과적으로 장애를 막았다 |
| **G4 (Q-12)** | 차단 아님 | **부분 해소** — 미존재 역할 404 + 서버 message. 서버 문구 우선하도록 수정 | 단일 역할 계정 필요분만 잔여 |
| **A-13** | 미해소 | **해소** — `vm/gpu/**` 403 = 미매핑(대조 실험 확정) | **DIFF-053 "연동 안 함" 유지가 옳다.** VM GPU 작업 없음 |

**대조 실험(이 서버의 라우트 판별 규칙, 인증 세션에서 성립)**

| 요청 | 결과 |
|---|---|
| 매핑된 라우트 + 잘못된 값 | **404 + message** |
| 존재하지 않는 라우트 | **403 빈 본문** |
| `vm/gpu/summary` 정상 값 | **403 빈 본문** → 미매핑 |

§11의 판정 규칙이 인증 후에는 유효함이 재확인됐다. 앞으로 "403 = 미구현"을 주장하려면 **반드시 이 대조 실험을 함께** 수행한다.

## Constitution Check (Phase 7)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | **통과** | 신규 UI 0. 변경은 오류 문구 분기 1곳 |
| II. Spec-Driven | **통과(강화)** | 문서 기준 판정 5건을 실응답으로 대체했다. 추측으로 남겼던 것이 사실로 확인되거나(A-11·A-12) 반증 없이 확정됐다(A-13) |
| III. Reuse Before Creation | **통과** | 신규 패키지·컴포넌트·패턴 0 |
| IV. Type Safety / Error | **통과(개선)** | 서버가 주는 구체적 message를 일반화 문구로 덮어쓰던 것을 고쳤다 — "오류를 숨기지 않는다"에 더 부합 |
| V. Minimal Change Scope | **통과** | 실측 + 문서 기록 + 1줄 수정. 실측으로 드러난 문제 외에는 손대지 않았다 |

**게이트 결과: 통과.** 잔여 3건은 어느 것도 코드 착수를 막지 않는다.

## 실데이터가 검증한 설계 판단 (되돌릴 필요 없음)

추측으로 정했던 표시 규칙이 실제 응답과 맞았다. 기록해 두어 다음 회차에 다시 흔들리지 않게 한다.

| 설계 | 실데이터 | 결론 |
|---|---|---|
| DESIGN-022 "스왑 미구성" 분기 | `vm/swap/summary` → `totalGb:0.0, usedPercent:null` | **실재하는 조합.** 값 0과 미수집을 구분한 것이 맞다 |
| DESIGN-021 지연 `null` ↔ `0` 구분 | `readLatencyMs:null` ↔ `writeIops:2.11` | 같은 응답에 공존. `-`로 표기한 것이 맞다 |
| D-67 Process 상태 코드 원값 유지 | `processesByState:[{"state":"I",…}]` | **가정했던 `R/S/D/Z/T` 밖의 값.** 한글 매핑을 만들지 않은 것이 맞다 |
| DESIGN-025 failed 강조 | `failedCount:1` (`cloud-final.service`) | 실패 유닛이 실제로 존재 |
| DESIGN-023 `uptimeSeconds` 초 단위 | `957103` (≈11일) | `formatUptime` 필요성 확인 |

## 구조 발견 — 트리 `DISK`는 그룹 노드다

```
VIRTUAL_MACHINE
└ DISK                ← 대응 API 없음. 자식을 묶는 그룹 노드
  ├ DISK_IO           ← 조회 가능
  └ FILE_SYSTEM       ← 조회 가능
```

2026-09-18 "Disk 클릭 시 펼침/접힘만" 변경이 **실제 트리 구조와 정확히 일치**한다. 우연이 아니라 구조상 필연이었다.
`isExpandOnlyTreeNode`가 타입이 아니라 **해석 결과**로 판단하도록 만든 것도 유효하다 — `FILE_SYSTEM` 하위 마운트가
`DISK` 타입으로 올 여지가 남아 있다(이번 표본에는 자식이 없어 미검증).
부수: `GPU_GROUP`의 id 접두는 `cat:`이 아니라 **`gpus:`** 다(파싱에 의존하지 않으므로 영향 없음).

## 잔여 작업 (Phase 41)

### 41-1. ~~즉시 가능~~ **완료(2026-09-18)** — 파싱 모듈 삭제 (tasks T361~T365)

**잠금 해제 조건 충족**: A-12 해소로 `explorerIdentity.parseTreeId` fallback이 실서버에서 도달하지 않는다.
실측 트리에서 `NAMESPACE.nsId` · `INFRA.infraId` · `NODE_GROUP.nodeGroupId` · `VIRTUAL_MACHINE.vmId`가 전부 순수 id로 제공된다.

- **범위**: `model/explorerIdentity.ts` 삭제 · `model/explorerSelection.ts`의 `pick`/`sources`/`identitySource` 제거 ·
  `types/explorer.ts`의 `IdentitySource` 제거 · DESIGN-019/030 상태를 "해소"로 갱신
- **유지**: `vmResourceId`(알람 스코프용 원형)는 **그대로 둔다** — 이원화 자체는 폐지 대상이 아니다(DIFF-041)
- **위험**: 낮음. 다만 안전망 제거이므로 **사용자 승인 후 진행**한다(2026-09-18 보고 시 확인 요청함)
- **검증**: 삭제 후 VM 계열 6화면이 `identitySource` 없이 동작하는지 브라우저 확인

### 41-2. 외부 조건 대기 — 물리 노드 표본

**막힌 것**: 트리에 `PHYSICAL_ROOT`·`MDC`·`PHYSICAL_HOST`가 0건이고 `physical-root/summary`도 전부 0이다.

| 미검증 항목 | 대기 조건 |
|---|---|
| 노드 카테고리 10종 실데이터 렌더 | 물리 노드 1건 이상 |
| 노드 CPU 차트 9종 · 기간 `interval` 동작 | 〃 |
| 노드 GPU `from/to/step` + DateField 화면 | GPU 장착 노드 |
| MDC 화면 · 물리 노드 그룹 화면 실데이터 | 〃 |
| A-2(노드 식별자 = 트리 `resourceId`) | 〃 |

라우트 매핑은 404(`"노드를 찾을 수 없습니다"`)로 확인했으므로 **구현이 틀렸을 가능성은 낮다**. 표본이 들어오면
quickstart F4-1~F4-5·F2-1~F2-4를 그대로 수행한다.

### 41-3. 잔여 확인 — 사용자·백엔드 결정

| ID | 내용 | 필요한 것 |
|---|---|---|
| Q-12 잔여 | "토큰 역할이 아닌 역할" 404 재현 | **단일 역할 계정**(이번 토큰은 `ADMIN,USER` 둘 다 보유) |
| vmFsMount 경로 | VM File system 하위 마운트 선택 | 마운트 자식이 있는 트리 표본 |
| Q-13 | 신규 13화면 레이아웃 사후 승인 | 사용자 검토 |
| A-10 / Q-7 / B-4 | GPU 장치 알람 스코프 · 로그/트레이스 범위 · `HW_*` 대응 | Phase 4~6 이월, 변동 없음 |

### 41-4. 범위 밖 인계 — 003 GPU 대시보드 신규 endpoint

재조회 중 Swagger에 **003 소관 신규 3종**이 나타났다(2026-09-17 → 09-18 사이 추가).

```
GET /api/v1/dashboards/gpu/filter-options
GET /api/v1/dashboards/gpu/thresholds
PUT /api/v1/dashboards/gpu/thresholds
```

008 범위가 아니므로 **연동하지 않았다.** 003 담당에 인계한다(PUT이 있어 변경 작업 토스트 계약 검토 필요).

## 구현 순서 (Phase 41)

| 순서 | 작업 | 선행 |
|---|---|---|
| ~~1~~ | **T361~T365 완료** — 필드 단독 전환·`explorerIdentity.ts` 삭제·`IdentitySource` 제거·문서·검증 | ✅ 2026-09-18 |
| 2 | **T366~T371** 물리 노드 표본 유입 후 검증(6개 병렬) | 표본 |
| 3 | **T372** 단일 역할 계정으로 Q-12 잔여 확인 | 계정 |
| 4 | **T373** vmFsMount 경로 · **T374** Q-13 레이아웃 검토 · **T375** 003 GPU 대시보드 인계 | 표본·사용자·003 담당 |

**어느 것도 서로를 막지 않는다.** 1번만 지금 가능하고 나머지는 외부 조건 대기다.

## Complexity Tracking (Phase 7)

| 항목 | 판단 |
|---|---|
| 이번 Phase 코드 변경 | 1곳(`groupRootErrorMessage`) — 실측이 드러낸 개선 |
| 되돌린 구현 | **없음.** 중단 조건 미발생 |
| 삭제 완료 | `explorerIdentity.ts` 1파일 + `IdentitySource` 타입 + `identitySource` 필드 5곳 (2026-09-18) |
| 신규 패키지 | 0 |
| 미해소 이월 | A-2(표본) · Q-12 잔여(계정) · Q-13(사용자) · A-10 · Q-7 · B-4 |

## Phase 7 산출물 상태

| 산출물 | 상태 |
|---|---|
| [quickstart.md](./quickstart.md) §F 실측 기록 | 갱신 — 2026-09-18 실측 전문(대조 실험·A-11~13·B-6·Q-12) |
| [api-ui-differences.md](./api-ui-differences.md) §K-8 | 갱신 — 판정 확정 표 |
| [tasks.md](./tasks.md) | Phase 35~41 **완료**. Phase 42~44(T366~T375)는 전부 외부 조건 대기 |
| [plan.md](./plan.md) Phase 7 | 본 절 |
| 소스 | `groupRootErrorMessage` 1곳 수정(커밋 `167f038`) |
