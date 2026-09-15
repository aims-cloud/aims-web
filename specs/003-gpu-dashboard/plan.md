# Implementation Plan: GPU 대시보드

**Branch**: `003-gpu-dashboard` | **Date**: 2026-08-31 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-gpu-dashboard/spec.md`

## Summary

`/dashboard/gpu` 라우트에 GPU 대시보드 페이지를 구현한다. 기존 공통 레이아웃(AppLayout)은 변경하지
않고 Outlet 내부 페이지로 구성하며, Figma 3개 노드(1:14127, 1:19119, 1:20450)를 화면 기준으로,
innogrid-ui MCP 문서를 컴포넌트 기준으로 사용한다. 데이터는 타입 안전한 mock 공급 계층
(`(filter, thresholds) => GpuDashboardViewModel` 순수 함수 + 훅)에서 공급하고 API 계약은 만들지
않는다. 산점도 2개는 clarify 결정에 따라 echarts 직접 구현, Top5 시계열은 `@innogrid/ui/charts`
LineChart, 필터는 DropdownMenu(체크형)+커스텀 트리거, 임계값 팝업은 직접 컨테이너+Slider/Button.
전체 설계 근거는 [research.md](./research.md) D-1~D-9와 매핑표 R-005.

## Technical Context

**Language/Version**: TypeScript ~6.0, React 19.2 (함수형 컴포넌트)

**Primary Dependencies**: `@innogrid/ui@0.0.54`(로컬 tgz — 메인 + `/charts` 진입점),
react-router-dom 7.18(useSearchParams), Tailwind CSS v4(`@theme` 토큰), **echarts ^6 신규 추가**
(clarify 2026-08-31 결정 — @innogrid/ui가 동일 major를 내부 사용하므로 번들 중복 없음).
TanStack Query·Zustand는 이번 범위에서 사용하지 않음(spec FR-014, D-4).

**Storage**: 없음 — mock fixture(정적 TS 모듈). 임계값·보기 모드는 세션 내 컴포넌트 상태, 필터는 URL.

**Testing**: 테스트 스크립트 없음 → 게이트는 `npm run lint` + `npm run build`(tsc -b 포함),
시각·상호작용 검증은 [quickstart.md](./quickstart.md) 체크리스트.

**Target Platform**: 데스크톱 웹 1920px 기준 (Figma 정의 범위 — 반응형 범위 외)

**Project Type**: SPA 프론트엔드 (기능 중심 구조: app/pages/features/shared)

**Performance Goals**: mock 단계 — 별도 수치 목표 없음. 초기 진입 시 전 영역 즉시 렌더(SC-002).

**Constraints**: 공통 레이아웃 무변경 원칙 — 단, MainContent가 breadcrumb/title 슬롯을 항상
렌더하는 것이 구현 중 확인되어 사용자 결정(2026-08-31)으로 AppLayout에 라우트 handle 기반
슬롯 전달만 최소 추가함(research D-6 개정). Header/Navigation/menuTree는 무변경.
API·TanStack Query 생성 금지, Figma asset 만료 URL 코드 잔류 금지, innogrid-ui 컴포넌트
스타일 덮어쓰기 금지(Badge/IconButton/Switch/Slider는 className/style 미지원 — 래퍼로만 배치 조정).

**Scale/Scope**: 1개 페이지, feature 컴포넌트 ~10개, mock fixture 1세트, router.tsx 최소 수정.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | ✅ PASS | 후보 16종 MCP props/examples/spec 조회 + 설치본 d.ts 교차 검증 완료(R-003). 직접 구현은 MCP 부재 확인 후로 한정: 요약/Top5 카드 골격(카드 컴포넌트 부재), 산점도(ScatterChart 문서 부재 + 사용자 결정), 필터 트리거(Select 다중선택이 칩 방식), 팝업 컨테이너(Popover 문서 부재·트리거 제약). 각각 R-005 매핑표에 근거 기록. |
| II. Spec-Driven | ✅ PASS | spec 003 + Clarifications 2회 반영. 충돌(ScatterChart 문서↔설치본)은 조용히 해소하지 않고 clarify로 사용자 결정 획득. API 구조 추측 없음(계약 미생성). |
| III. Reuse Before Creation | ✅ PASS | AppLayout·menuTree·라우터 파생 구조 재사용, `/dashboard/gpu` 라우트 기존 항목 활용. 신규 패키지는 echarts 1개 — clarify에서 사용자가 직접 구현(=echarts)을 선택해 승인 근거 확보. |
| IV. Type Safety | ✅ PASS | ViewModel·fixture·Props 전 타입 정의(data-model.md). any/단언/@ts-ignore 계획 없음. |
| V. Minimal Change Scope | ✅ PASS | 수정 파일: router.tsx(오버라이드 매핑), index.css(토큰 3개 추가), 신규는 전부 `src/pages/GpuDashboardPage.tsx` + `src/features/gpu-dashboard/**`. 공통 코드 리팩터링 없음. |

**Post-Phase 1 재점검**: data-model·quickstart 설계 후에도 위반 없음. 신규 추상화는 mock 공급
계층 1개(FR-014가 요구)와 echarts 래퍼 1개(직접 구현 결정의 최소 구현체)로 한정.

## Project Structure

### Documentation (this feature)

```text
specs/003-gpu-dashboard/
├── plan.md              # 본 파일
├── research.md          # Phase 0 — Figma 조사 기록, MCP↔설치본 교차 검증, 결정 D-1~D-9, 매핑표
├── data-model.md        # Phase 1 — mock 데이터 모델 + 페이지 ViewModel (API 계약 없음)
├── quickstart.md        # Phase 1 — 정적 게이트 + 시각/상호작용 검증 절차
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출물 (본 명령이 만들지 않음)
```

`contracts/`는 의도적으로 생성하지 않는다 — 이 기능의 외부 인터페이스는 없고(API 미연동),
UI 계약은 R-005 매핑표와 data-model.md의 ViewModel이 대신한다.

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                          # [수정] 경로별 element 오버라이드 매핑 추가 (D-7)
├── index.css                               # [수정] 토큰 3개 추가: gray-25, gray-100, status-positive (D-9)
├── pages/
│   └── GpuDashboardPage.tsx                # [신규] breadcrumb+타이틀+필터 상태(URL)+임계값 상태, feature 조합만
├── features/
│   └── gpu-dashboard/
│       ├── assets/                         # [신규] Figma download_assets로 저장한 SVG (만료 URL 금지)
│       ├── components/
│       │   ├── DashboardFilterBar.tsx      # 드롭다운 5종 + 자동갱신 Switch + 새로고침 IconButton
│       │   ├── FilterDropdown.tsx          # 커스텀 트리거(라벨/N 선택됨) + DropdownMenu (단일/다중 겸용)
│       │   ├── SummaryCardRow.tsx          # 요약 카드 5장
│       │   ├── SummaryCard.tsx             # 카드 골격 (직접 구현 — 카드 컴포넌트 부재)
│       │   ├── ThresholdPopup.tsx          # 임계값 팝업 (직접 컨테이너 + Slider/Button/IconButton)
│       │   ├── DistributionChartCard.tsx   # 분포 카드 골격 + 범례
│       │   ├── ScatterChart.tsx            # echarts 직접 래퍼 (init/setOption/resize/dispose)
│       │   ├── TopRankCard.tsx             # Top5 카드 골격 + 리스트/차트 토글(IconButton)
│       │   ├── TopRankList.tsx             # 순위 행 + Badge + 미수집 패딩
│       │   └── TopRankChart.tsx            # LineChart(@innogrid/ui/charts) + customTooltip
│       ├── hooks/
│       │   └── useGpuDashboardData.ts      # 페이지 유일 진입점: (filter, thresholds) → ViewModel + refresh
│       ├── model/
│       │   ├── fixtures.ts                 # 원시 mock (UI 직접 import 금지)
│       │   ├── getGpuDashboardData.ts      # 순수 집계 함수
│       │   └── getFilterOptions.ts
│       └── types/
│           └── dashboard.ts                # data-model.md의 타입 전부
```

**Structure Decision**: 기능 중심 구조(rules/architecture.md)를 따른다. 페이지는 조합만 담당하고
집계·표시 로직은 feature 내부에 둔다. 도메인 특화 컴포넌트이므로 shared에 두지 않는다.
컴포넌트 분할은 Figma의 독립 UI 영역(필터/요약/분포/Top5) 및 상태 경계(보기 모드, 팝업)와 일치한다.

## 구현 순서 개요 (tasks 생성 참고용)

1. 토큰 추가(index.css) → 타입(types/dashboard.ts) → fixture·provider·훅 (데이터 먼저, UI 없이 build 통과)
2. 라우트 오버라이드 + 페이지 골격(breadcrumb/타이틀/섹션 배치)
3. 필터 바(FilterDropdown, Switch, IconButton) + URL 상태 연결
4. 요약 카드 + 임계값 팝업 (assets 다운로드 포함)
5. 분포 카드(echarts 의존성 추가 → ScatterChart 래퍼 → 툴팁/범례/빈 상태)
6. Top5 카드(리스트 → 미수집 패딩 → LineChart 차트 보기 → 범례형 툴팁)
7. quickstart.md 전체 검증(시각 대조 + 체크리스트) → lint/build 게이트

## Complexity Tracking

> Constitution Check 위반은 없으나, 직접 구현·신규 의존성 판단 근거를 남긴다.

| 항목 | 필요한 이유 | 더 단순한 대안을 기각한 이유 |
|---|---|---|
| echarts 직접 의존성 추가 | 산점도 필수(FR-009), MCP 문서화 차트에 산점도 없음 | 설치본 미문서화 ScatterChart는 constitution I 위반 소지 — clarify에서 사용자가 직접 구현 선택 |
| ScatterChart 래퍼 직접 구현 | echarts를 React 생명주기에 연결할 최소 코드 | echarts-for-react 추가 설치는 불필요한 신규 패키지(래퍼 ~50줄로 충분) |
| FilterDropdown 커스텀 트리거 | Figma의 "라벨+N 선택됨" 필드 표현 | Select isMulti는 MCP 명세상 칩 UI — Figma와 불일치 |
| SummaryCard/TopRankCard/팝업 컨테이너 직접 구현 | 디자인 시스템에 카드·앵커 팝오버 부재(MCP 46개 목록 확인) | 해당 없음 — 대응 컴포넌트 자체가 없음 |

---

## Phase 2 (API 연동) — 계획 이력

2026-09-15 조사·명세 갱신 → Clarify(5건) → 아래 Phase 2 계획 작성. Phase 1 태스크 T001~T031과 완료 체크는 보존하고 `/speckit-tasks`가 T032~를 추가한다.

---

# Phase 2: API 연동 계획 (2026-09-15)

**Spec**: [spec.md](./spec.md) Phase 2 · **계약**: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md) · **차이**: [api-ui-differences.md](./api-ui-differences.md) DIFF-001~022 · **근거**: [research.md](./research.md) R-007~R-010

## Summary

GPU 대시보드의 mock 공급 계층을 실서버 조회로 전환한다. 최초·필터 변경·새로고침 시 통합 endpoint `GET /api/v1/dashboards/gpu` 1회 + `GET /rankings/gpus` 2회(VRAM_USED·PEAK_VRAM)로 요약·분포·Top5 리스트를 채우고, 시계열은 카드가 차트 보기로 전환될 때만 `GET /trends/{vms|gpus}`를 조회한다. 모든 위젯은 정규화된 하나의 적용 필터와 새로고침 시점에 1회 계산한 공통 `from/to`를 공유한다(기간 기본 "최근 1시간"). 임계값은 `GET/PUT /thresholds` 서버 공용 정책이며 PUT만 공통 Mutation 토스트를 쓴다. 자동 갱신은 60초 페이지 타이머로 `from/to`를 이동시켜 key를 갱신한다. innogrid UI·echarts 산점도·LineChart는 유지하고 데이터 흐름·상태 표시·계약 차이(카드1 할당 GPU 수, 카드2 유형별 집계, Peak VRAM 대상 VM 미표시 등)만 바꾼다.

## Technical Context

**Language/Version**: TypeScript ~6.0, React 19.2, Vite 8
**Primary Dependencies**: `@innogrid/ui` 0.0.54(기존 + `Skeleton`·`Loading`), `echarts` 6(유지), **@tanstack/react-query 5(이 화면에 신규 도입)**, `src/shared/api`(공통 client), `src/shared/notification/mutationToast.ts`, react-router 7(`useSearchParams` 유지)
**Storage**: 서버. 임계값은 서버 공용 정책. 클라이언트 영속화 없음, Query 캐시 단일 출처
**Testing**: 테스트 러너 미구성 — `npm run lint`·`npm run build`·quickstart §B 수동 시나리오
**Target Platform**: 데스크톱 1920px
**Project Type**: 웹 SPA(app/pages/features/shared)
**Performance Goals**: 진입 요청 3건(통합 1 + 순위 2) + 옵션·임계치 2건, 차트 전환당 1건, 자동 갱신 분당 활성 쿼리 수만큼. 늦은 응답이 최신 화면을 덮지 않음(key에 range 포함)
**Constraints**: 공통 client·인증만 사용(feature fetch 금지), 계약에 없는 endpoint·필드 사용 금지, 데이터 생성 금지(가짜 시계열·유추 값·재계산), fixture fallback 금지, 조회 토스트 금지, Figma 레이아웃 무변경, 물리 GPU와 MIG/vGPU를 클라이언트에서 합산하지 않음(모든 집계는 서버 값 그대로)
**Scale/Scope**: 화면 1개, 신규 6 · 수정 11 · 삭제 3 파일, 공통 계층 최소 확장 1건(QueryParams 배열)

**미해결 항목**: 없음(계획을 막는 항목 없음). 실측 미수행 항목(api-contract §8 A-1~A-8)과 백엔드 확인 B-1~B-8은 문구·직렬화 방식에만 영향 — 구현 착수 시 실측 후 query contract §2·§3을 먼저 갱신한다.

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | Phase 1 검증 컴포넌트 유지. 신규 UI는 로딩 `Skeleton`, 갱신 실패 `Badge`, 다시 시도 `Button`, 공용 안내 텍스트 1줄 — 전부 innogrid 또는 텍스트. 직접 구현 3건(카드·산점도·팝업 컨테이너)은 Phase 1 근거 그대로 |
| II. Spec-Driven | PASS | 계약은 Swagger 재조회, 차이 22건 근거·결정 기록, 사용자 Clarify 5건 반영. 추측 파라미터·필드 없음(미사용 endpoint도 명시) |
| III. Reuse Before Creation | PASS | 공통 client·토스트·TanStack Query·007/017/021 조회 계층 패턴, Phase 1 컴포넌트 재사용. 신규 패키지 없음 |
| IV. Type Safety | PASS | DTO(서버 키)·화면 모델·변환 함수 분리, `null` 보존 타입, MappingError 런타임 검증 |
| V. Minimal Change Scope | PASS | 라우트·레이아웃·컴포넌트 트리 유지. 공통 계층은 `QueryParams` 배열 허용 1건만(기존 타입 호환). 다른 feature 무수정 |

**Post-Phase 1 재평가**: 위반 없음. Complexity Tracking — 페이지 레벨 자동 갱신 타이머 1개(refetchInterval 대안 기각 근거 R-010a).

## Project Structure (Phase 2)

```text
src/
├── shared/api/
│   ├── types.ts                                   [수정] QueryParams 값에 readonly string[] 허용 (DIFF-002)
│   └── httpClient.ts                              [수정] buildUrl: 배열은 append(반복 키), 빈 배열 생략
├── pages/dashboard/
│   └── GpuDashboardPage.tsx                       [수정] 필터 정규화·AppliedRange 상태·60초 타이머·쿼리 조합·상태 전달
└── features/gpu-dashboard/
    ├── api/
    │   ├── gpuDashboardApi.ts                     [신규] DTO 7종 + fetch 5종 + updateThresholds
    │   ├── gpuDashboardMapper.ts                  [신규] MappingError, mapDashboard/mapRankings/mapTrends/mapFilterOptions/mapThresholds
    │   └── gpuDashboardQueries.ts                 [신규] keys, normalizeFilter, computeRange, CARD_METRIC, shouldRetry, classify/errorMessage
    ├── hooks/
    │   ├── useGpuDashboardQueries.ts              [신규] 조회 훅 5종
    │   ├── useGpuThresholdMutation.ts             [신규] PUT + 공통 토스트 + invalidate
    │   └── useGpuDashboardData.ts                 [삭제] mock 진입점
    ├── model/
    │   ├── gpuDashboardFormat.ts                  [신규] MB→GB·반올림·HH:mm·'-' 규칙(공통 변환 계층)
    │   ├── period.ts                              [신규] PeriodPreset·PERIOD_OPTIONS·toRange(now, preset)
    │   ├── widgetStatus.ts                        [신규] 위젯 7상태 판정(loading/empty/uncollected/error/stale/success) — T061
    │   ├── fixtures.ts                            [삭제]
    │   ├── getGpuDashboardData.ts                 [삭제]
    │   └── getFilterOptions.ts                    [삭제]
    ├── types/
    │   └── dashboard.ts                           [수정] 화면 모델 재정의(null 허용, allocatedGpuCount, 유형별 분포, unit string, statusRaw…)
    └── components/
        ├── DashboardFilterBar.tsx                 [수정] 옵션 로딩·오류 상태, 유형=gpuTypes, 기간 기본 1h, 새로고침 disabled
        ├── SummaryCardRow.tsx / SummaryCard.tsx   [수정] 카드1 할당 GPU 수(설정 아이콘 제거), MB→GB, Peak 보조 미표시, Skeleton·오류·갱신 실패 배지
        ├── ThresholdPopup.tsx                     [수정] 서버 초기값, 공용 안내 1줄, 적용=mutation(pending 중 버튼 로딩), 취소=draft 폐기
        ├── DistributionSection.tsx                [수정] VM 툴팁 GPU N개만, 카드2 유형별 집계 점, 로딩·빈·오류 상태
        ├── TopRankCard.tsx / TopRankList.tsx      [수정] value null→미수집, <5 → '-' 빈 행, unit 서버 값, vmName 조회, 상태 표시
        ├── TopRankChart.tsx                       [수정] trends 데이터(정렬·결측 보존), 차트 전환 시 지연 조회
        └── TypeChip.tsx                           [수정] allocationType 서버 값 기반, 미지 값 기본색
```

**Structure Decision**: 기존 기능 중심 구조에 `api/`를 추가하고 `model/`은 표시 변환·기간 계산 순수 함수만 남긴다(007·017·021 동형). 시계열 훅은 `TopRankCard` 내부에서 `enabled = 차트 보기`로 호출해 카드별 지연 조회를 구조적으로 보장한다. 자동 갱신 타이머는 페이지 1곳에만 둔다.

## 구현 순서 (tasks 단계 입력)

1. 공통 `QueryParams` 배열 확장(types.ts·httpClient.ts) → 2. `types/dashboard.ts` 재정의 → 3. `model/gpuDashboardFormat.ts`·`model/period.ts` → 4. `api/gpuDashboardApi.ts` → 5. `api/gpuDashboardMapper.ts` → 6. `api/gpuDashboardQueries.ts` → 7. `hooks/useGpuDashboardQueries.ts`·`useGpuThresholdMutation.ts` → 8. 필터 바(옵션·기간 기본값) → 9. 요약 카드·임계값 팝업 → 10. 분포 카드 → 11. Top5 리스트·차트 → 12. 페이지(정규화·range·타이머·조합) → 13. mock 계층 삭제 + 잔여 참조 0건 → 14. DIFF 주석 전수 확인 → 15. 문서 갱신 → 16. lint·build·quickstart §B 검증(실측 A-1~A-8 먼저).

## 핵심 구현 규칙 (query contract 요약)

- **하나의 적용 필터·하나의 기간**: 정규화(`AppliedFilter`, 다중 선택 정렬·중복 제거) + 새로고침 시점 1회 계산 `AppliedRange`가 모든 쿼리 key에 들어간다. 늦은 응답은 구 key에만 기록된다.
- **자동 갱신**: 60초(Clarify) 페이지 타이머 → `applyRange(now)`. hidden 탭은 tick 생략, 언마운트 시 cleanup. `refetchInterval` 미사용. 토글 OFF = 타이머 없음. 수동 새로고침 = 같은 함수 즉시 호출.
- **표시 상태**: 위젯별 로딩(Skeleton)/유효한 0/미수집(null→'-')/조회 결과 없음(빈 배열→'-' 빈 행)/오류(문구+다시 시도)/갱신 실패(이전 값 + "마지막 갱신 HH:mm · 갱신 실패" 배지) 구분(DIFF-019·022).
- **변환**: MB→GB(÷1024, 소수 1자리)·HH:mm·%는 `gpuDashboardFormat.ts`에서만. mapper는 null 보존, 컴포넌트는 산술 금지.
- **시계열**: timestamp 정렬, 서버 포인트만, `connectNulls` false, 계열명 = trends name.
- **임계값**: 서버 공용 정책 — 초기값 GET, 적용 PUT(3필드) → 성공 시 닫기·invalidate·토스트, 취소 draft 폐기, 클라이언트 재계산 금지, 활성 팝업 없음.
- **금지**: 계약에 없는 endpoint·필드, 데이터 생성(유추·보간·재계산), fixture fallback, 조회 토스트, 클라이언트 필터링, 물리/할당 단위 클라이언트 합산.

## Complexity Tracking

| 항목 | 필요한 이유 | 더 단순한 대안을 기각한 이유 |
|---|---|---|
| 페이지 레벨 60초 타이머 | 상대 기간(`from/to`)이 갱신마다 이동해야 함 | `refetchInterval`은 key(from/to)가 고정되어 같은 구간을 반복 조회 |
| 공통 `QueryParams` 배열 확장 | 계약 파라미터가 `string[]` | feature에서 URL 직접 조립은 공통 client 우회 |

