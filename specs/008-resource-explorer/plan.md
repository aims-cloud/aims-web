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
