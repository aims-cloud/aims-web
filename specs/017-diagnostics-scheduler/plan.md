# Implementation Plan: 스케줄러 UI

**Branch**: `develop` | **Date**: 2026-09-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/017-diagnostics-scheduler/spec.md`

## Summary

지능형 예측 진단 > 스케줄러 화면 4종을 구현한다 — 목록(10컬럼·4필드 검색·정렬·클라이언트 페이지네이션·단일 행 선택 + 하단 상세/실행 이력 탭 패널), 전체 페이지 생성/편집 폼(create/edit 모드 재사용, 실행 주기 자세히 → Quartz Cron 설명 모달), 상세 페이지(상세 정보 + 실행 이력), AlertDialog 삭제·즉시 실행 시뮬레이션. 모든 데이터는 `SchedulerRepository` interface 뒤 fixture 구현(mutable, useSyncExternalStore 구독)으로 제공하며 API·cron 엔진·신규 패키지는 사용하지 않는다. 폼 페이지는 IntegratedReportFormPage+ReportForm 구조를, 이력 테이블은 AlarmHistoryTable 구조를, 상태 presenter는 logPresentation 구조를 따른다(research R-3).

## Technical Context

**Language/Version**: TypeScript 5.x + React 19

**Primary Dependencies**: @innogrid/ui@0.0.54(Table·Tabs·Badge·Modal·AlertDialog·Switch·Input·Select·Textarea·SearchInput·Button·IconButton), react-router, Tailwind CSS 4 — 신규 패키지 없음(cron 라이브러리·xlsx 금지)

**Storage**: fixture repository(모듈 메모리 상태 + useSyncExternalStore — 세션 내 유지, 영속화 없음)

**Testing**: 브라우저 수동 검증(quickstart.md 시나리오) + `npm run build` + `npm run lint`

**Target Platform**: 데스크톱 웹(1920px 기준, 작은 화면 가로 스크롤 허용)

**Project Type**: React SPA 프론트엔드(features/pages 구조)

**Performance Goals**: 해당 없음(fixture 수십 건 규모 클라이언트 연산)

**Constraints**: API·fetch/axios/서버 URL/인증 헤더/polling 금지(FR-031), cron 해석·예약 엔진 금지(FR-015/019), Math.random 금지(FR-026), Figma 생성 코드 복사 금지, 컴포넌트의 fixture 배열 직접 import 금지

**Scale/Scope**: 화면 4종(목록/폼/모달/상세), 라우트 4개, feature 신규 파일 ~15개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 모든 UI 요소가 MCP/설치본 검증된 innogrid-ui로 매핑(research R-2). 직접 구현은 FieldLabel/FieldError 로컬 헬퍼뿐 — innogrid에 Label/폼 오류 컴포넌트가 문서화되어 있지 않고 ReportForm 기존 선례를 그대로 재사용하므로 신규 직접 구현이 아님. |
| II. Spec-Driven | PASS(충돌 1건 명시) | FR-006 문구(Completed=normal 계열)와 Figma(초록)·SC-002가 충돌 — research R-1f에서 Figma 우선으로 결정하고 보고에 명시. 임의 은폐 없음. |
| III. Reuse | PASS | 폼 페이지·하단 패널·이력 테이블·presenter·fixture repo·라우팅 전부 기존 선례 복제(research R-3). |
| IV. Type Safety | PASS | Scheduler/SchedulerRun/SchedulerDraft/SchedulerRepository 명시 타입(data-model.md), any·단언 없음. |
| V. Minimal Scope | PASS | Figma에 없는 카드·필터·통계 UI 추가 없음. 013 ResourceUsagePage 선택 결함은 범위 밖 유지. |

**Post-Design Re-check**: PASS — Phase 1 산출물(data-model·ui-contract)에 신규 위반 없음.

## Project Structure

### Documentation (this feature)

```text
specs/017-diagnostics-scheduler/
├── spec.md
├── plan.md              # 이 파일
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출(이 명령에서 생성 안 함)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                              # [수정] pageElements/pageHandles 각 1줄 + 수동 자식 라우트 3개(create → :schedulerId → :schedulerId/edit)
├── pages/
│   ├── SchedulerPage.tsx                       # [신규] 목록 — 툴바+테이블+하단 패널 조합, 선택·삭제·즉시 실행 상태
│   ├── SchedulerDetailPage.tsx                 # [신규] 상세 — 상단 버튼 3종 + SchedulerDetailGrid + 실행 이력 영역, 미존재 id 가드
│   └── SchedulerFormPage.tsx                   # [신규] 생성/편집 — mode: 'create'|'edit', 미존재 id 가드(edit)
└── features/diagnostics-scheduler/
    ├── types/scheduler.ts                      # [신규] Scheduler·SchedulerStatus·SchedulerRun·SchedulerDraft·RESOURCE_TYPE_OPTIONS
    ├── repository/schedulerRepository.ts       # [신규] SchedulerRepository interface
    ├── mocks/fixtureSchedulerRepository.ts     # [신규] mutable fixture 구현(list/get/create/update/remove/runNow/listRuns/subscribe)
    ├── model/
    │   ├── schedulerPresentation.ts            # [신규] 상태 라벨·Badge 색 매핑, 날짜 포맷, boolean 표기, displayValue, 검색 필터
    │   └── cronHelpContent.ts                  # [신규] Cron 도움말 읽기 전용 상수(안내·필드 표·특수문자·예제)
    └── components/
        ├── SchedulerToolbar.tsx                # [신규] 생성·편집·삭제·즉시 실행 + 검색 + Excel/새로고침
        ├── SchedulerTable.tsx                  # [신규] 10컬럼, 단일 선택(015 수정판 wrapper), 정렬·페이지네이션
        ├── SchedulerStatusBadge.tsx            # [신규] presentation 매핑 1줄 렌더(로그 선례)
        ├── SchedulerBottomPanel.tsx            # [신규] 상세/실행 이력 Tabs + 상세 보기 버튼
        ├── SchedulerDetailGrid.tsx             # [신규] KeyValueTable 2열 11필드(하단 패널·상세 공유 — FR-009)
        ├── SchedulerHistoryToolbar.tsx         # [신규] 이력 검색 + Excel/새로고침(하단 패널·상세 공유)
        ├── SchedulerHistoryTable.tsx           # [신규] 이력 5컬럼(하단 패널·상세 공유 — FR-010/021)
        ├── SchedulerForm.tsx                   # [신규] 7필드 폼 + 하단 액션 바(ReportForm 구조)
        └── CronHelpModal.tsx                   # [신규] Modal {width:740} + cronHelpContent 렌더

src/shared/assets/icons/  # 기존 excel.svg·refresh 아이콘 재사용(feature 복사 선례) — 신규 Figma export 불필요 판단(목록 화면과 동일 아이콘)
```

**Structure Decision**: 기능 중심 구조(`features/diagnostics-scheduler` + `src/pages`) — 사용자 지정 구성(components/model/mocks/repository/types)과 011~016 선례를 그대로 따른다. 페이지는 조합·라우팅 연결만 담당하고 비즈니스 로직은 feature 내부에 둔다.

## Complexity Tracking

위반 없음 — 표 생략(FieldLabel/FieldError는 기존 ReportForm 선례 재사용으로 Design System First 예외에 해당하지 않음).
