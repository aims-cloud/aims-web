# Implementation Plan: 관측 알람 관리 UI

**Branch**: `010-alarm-management` | **Date**: 2026-09-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-alarm-management/spec.md`

## Summary

관측 > 알람 페이지를 신설한다. 발생 이력 탭(필터 + 확장 행 테이블 + 전송 결과·알람 확인 Modal), 정책 탭(툴바 + 체크박스 테이블 + 하단 상세 패널), 정책 상세 페이지, 4단계 생성 마법사(대상 선택 → 조건 설정 → 전송 설정 → 요약)를 구현한다. 모든 데이터는 화면용 ViewModel fixture이며, 알람 확인·정책 CRUD는 fixture 불변의 순수 UI 데모다(Clarifications). 탭 전환은 페이지 내 상태, 정책 상세·마법사는 별도 라우트다.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (기존 프로젝트 스택)

**Primary Dependencies**: `@innogrid/ui@0.0.54`(디자인 시스템), react-router-dom, Tailwind CSS 4. 신규 패키지 없음.

**Storage**: 없음 — `features/alarm/model/fixtures.ts`의 고정 fixture. 세션 중에도 목록 데이터 불변(순수 UI 데모).

**Testing**: `npm run lint`, `npm run build`(tsc -b 타입 게이트), 브라우저 수동 검증(quickstart.md 절차)

**Target Platform**: 데스크톱 웹 (1920px Figma 기준)

**Project Type**: React SPA — 기존 feature 구조에 `features/alarm` 추가

**Performance Goals**: 해당 없음 (fixture 기반 정적 화면)

**Constraints**: 실제 API·발송·polling·자동 갱신 금지(FR-025~027). Figma 임시 asset URL을 코드에 남기지 않는다 — 원본 asset은 `features/alarm/assets/`에 커밋.

**Scale/Scope**: 라우트 4종(목록/상세/생성/편집·복제), 화면 7종 + Modal 4종, ViewModel 5계열, fixture 1파일

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS (예외 6건 justified) | 사용 컴포넌트 전부 MCP 문서 + 설치본 export 교차 검증(research R-02). 대응 컴포넌트가 없는 6건만 직접 구현 — Complexity Tracking 참조 |
| II. Spec-Driven | PASS | spec.md FR-001~027 + Clarifications 2건이 기준. Figma 11개 노드 get_design_context/screenshot 조사 완료(R-01). API 계약을 만들지 않음 |
| III. Reuse Before Creation | PASS | NetworkZonePage의 목록+툴바+하단 패널 패턴, 008 AlarmHistoryTab의 필터+Table 패턴, 009 PanelSection·InfoGrid 선례 재사용(R-03). 신규 패키지 없음 |
| IV. Type Safety | PASS | ViewModel 5계열을 discriminated union 포함해 명시 정의(data-model.md). any/@ts-ignore 금지 |
| V. Minimal Change Scope | PASS | 신규 파일 + router.tsx 라우트 추가만. AppLayout·Navigation·기존 feature 무수정 |

## Project Structure

### Documentation (this feature)

```text
specs/010-alarm-management/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-contract.md
└── tasks.md (/speckit-tasks가 생성)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                       # 수정: /observability/alarm 계열 라우트 4종 추가
├── pages/
│   ├── AlarmPage.tsx                    # 신규: 발생 이력↔정책 탭 (페이지 내 상태)
│   ├── AlarmPolicyDetailPage.tsx        # 신규: 정책 상세 페이지 (별도 라우트)
│   └── AlarmPolicyWizardPage.tsx        # 신규: 생성·편집·복제 마법사 (별도 라우트)
└── features/alarm/
    ├── assets/                          # Figma 원본 asset (전송결과 아이콘 3종 등)
    ├── components/
    │   ├── AlarmLevelBadge.tsx          # 레벨 칩 (정보/주의/심각)
    │   ├── RecipientTypeChip.tsx        # 개인/조직 18px 칩 (직접 구현)
    │   ├── TransmissionResultChip.tsx   # 전송결과 칩 — 개인/조직 변형 (직접 구현)
    │   ├── KeyValueTable.tsx            # 테이블_좌우 2열 KV (009 InfoGrid 선례)
    │   ├── SectionTitle.tsx             # ● 불릿 섹션 타이틀 (009 PanelSection 선례)
    │   ├── AlarmHistoryPanel.tsx        # 발생 이력 탭: 필터 행 + 테이블
    │   ├── AlarmHistoryTable.tsx        # useExpand Table + 확장 행(전송 내역)
    │   ├── TransmissionSubTable.tsx     # 확장 행 내부 중첩 테이블
    │   ├── AlarmAckModal.tsx            # 알람 확인 Modal (480)
    │   ├── AlarmAckHistoryModal.tsx     # 알람 확인 내역 Modal (720)
    │   ├── MessageDetailModal.tsx       # 메시지 상세 Modal (720, 4변형)
    │   ├── AlarmPolicyPanel.tsx         # 정책 탭: 툴바 + 테이블 + 하단 패널
    │   ├── AlarmPolicyToolbar.tsx       # 생성/편집/복제/삭제 + 필터 + 검색
    │   ├── AlarmPolicyTable.tsx         # 체크박스 다중선택 테이블
    │   ├── PolicyBottomPanel.tsx        # small 탭 4종 + 상세 보기 버튼
    │   ├── PolicyDeleteDialog.tsx       # 삭제 확인 (AlertDialog)
    │   ├── PolicyTargetTable.tsx        # 대상 자원 테이블 (이름/별칭/ID)
    │   ├── PolicyRecipientTable.tsx     # 전송 대상 테이블 (이름/유형)
    │   ├── WizardStepTarget.tsx         # 1단계: 알람 종류 카드 + 대상 선택
    │   ├── WizardStepCondition.tsx      # 2단계: 메트릭 + 미리보기 + 조건
    │   ├── WizardStepTransfer.tsx       # 3단계: 수신자 선택 + 알림 방식
    │   ├── RecipientSelector.tsx        # 조직 트리+멤버+선택 목록 (직접 구현)
    │   └── WizardStepSummary.tsx        # 4단계: 요약 3섹션
    ├── model/
    │   ├── fixtures.ts                  # 전체 fixture (발생 이력·정책·조직·메시지)
    │   └── listFilters.ts               # 페이지 수준 사전 필터 함수 (005 R-11b 선례)
    └── types/
        └── alarm.ts                     # ViewModel 정의 (data-model.md)
```

**Structure Decision**: 기존 기능 중심 구조를 그대로 따른다. `features/alarm`은 자기 완결이며 `resource-explorer` 등 다른 feature를 import하지 않는다(아키텍처 규칙 — feature 간 의존 금지). 008의 `AlarmLevelBadge`와 동일한 6줄 매핑은 alarm feature에 재정의한다 — 알람 도메인 컴포넌트라 `shared` 승격 부적합(R-03c).

## 라우트 설계 (Clarification 2026-09-02 반영)

| 경로 | 페이지 | breadcrumb / title |
|------|--------|--------------------|
| `/observability/alarm` | AlarmPage (탭: 발생 이력·정책) | CMP > 관측 > 알람 / 알람 |
| `/observability/alarm/policy/:policyId` | AlarmPolicyDetailPage | CMP > 관측 > 알람 / 알람 정책 상세 (Figma 10:35625) |
| `/observability/alarm/policy/create` | AlarmPolicyWizardPage(mode=create) | CMP > 관측 > 알람 > 생성 / 알람 정책 생성 (Figma 24:74640) |
| `/observability/alarm/policy/:policyId/edit`·`/clone` | AlarmPolicyWizardPage(mode=edit·clone) | 생성과 동일 화면, 값 프리필. 라벨 파생은 R-04 |

메뉴 리프 `/observability/alarm`은 menuTree에 이미 존재 — Navigation 무수정. LNB 활성은 useMenuActivation의 세그먼트 prefix 매칭이 하위 라우트를 커버한다(005 R-11a 선례).

## Figma → innogrid-ui 매핑표 (요약 — 상세는 research.md R-02)

| Figma 요소 | innogrid-ui | 검증 |
|------------|-------------|------|
| 탭_large_세트 (발생 이력/정책) | `Tabs` (labels+components) | 003~009 사용 |
| 탭_small_세트 (하단 패널·상세 카드) | `Tabs` 소형 type — 미확인 시 직접 탭바 (008 PillTabs 선례) | R-02i |
| 드롭다운(라벨 내장) | `Select` (label prop) | 008 MonitoringTab |
| 캘린더 YMD~YMD | `DateField` (isRange, type 'date') | 008 검증 |
| 검색창 | `SearchInput` | 004~008 |
| 새로고침 아이콘 | `IconButton` icon 'refresh' | 003 |
| Excel 아이콘 | IconButton union에 excel 없음 → asset 버튼 직접 구현 | R-02h |
| 발생 이력 테이블 + 확장 행 | `Table` useExpand + renderSubComponent + getRowCanExpand | TBL-INTERACTION-EXPAND + 설치본 type.d.ts:49-52 |
| 정책 테이블 체크박스 | `Table` useTableSelection 다중 모드 | 005~007 |
| 칩_상태값 (레벨·전송 결과 단색 칩) | `Badge` (error/warning/important/…) | 008 AlarmLevelBadge 매핑 재사용 |
| GPU 알람_전송결과_칩 (아이콘+상태) | 직접 구현 (Complexity) | — |
| 모달_프롬프트 480/720 | `Modal` size {width} 커스텀 | 004 검증 |
| 알람 확인 입력 필드 | `Input` | 005 |
| 설명 textarea | `Textarea` | 004~006 |
| 스텝퍼 | `Stepper` (steps[{title}], step 0-based, 세로·완료 체크) | STP-LAYOUT-STRUCTURE + form.d.ts:31 |
| 대상 범위·알람 레벨 라디오 | `RadioGroupButton` (options/value/onValueChange/orientation) | RAD-LAYOUT-GROUP + form.d.ts:19 |
| 알림 방식 Email/SMS 체크박스 | `Checkbox` | form.d.ts:3 |
| 실패 사유 ⓘ 툴팁 | `TooltipIcon` (content, 기본 hover) | TTI-LAYOUT-ICON + overlay.d.ts:23 |
| 미리보기 라인 차트 | `LineChart` ('@innogrid/ui/charts') | 003~009 |
| 페이징_세트 | Table 내장 pagination | 005 |
| 삭제 확인 | `AlertDialog` | 005~007 |
| 대상 자원 다중 선택 칩 | `Select` isMulti (칩 UI = SEL-LAYOUT-MULTI-CHIP, Figma와 일치) | 003 메모리 |
| 수신자 조직 트리+체크박스 | Tree는 checkbox·커스텀 라벨 미지원 → 직접 구현 (Complexity) | R-02g |

## User Story → Figma → 컴포넌트 → fixture 연결 (상세: contracts/ui-contract.md)

| US | Figma | 컴포넌트 | fixture |
|----|-------|----------|---------|
| US1 발생 이력 | 10:22537 | AlarmHistoryPanel·AlarmHistoryTable | ALARM_HISTORY (12건, 레벨·기간·역할 다양) |
| US2 전송 결과·확인 | 10:24847 (Modal 7변형) | TransmissionSubTable·MessageDetailModal·AlarmAckModal·AlarmAckHistoryModal | ALARM_HISTORY[n].transmissions·MESSAGE_DETAILS·ackState |
| US3 정책 목록·상세 | 10:31004·10:33320·10:35625 | AlarmPolicyPanel·PolicyBottomPanel·AlarmPolicyDetailPage | ALARM_POLICIES (10건) |
| US4 CRUD 진입 | 10:31004 툴바 | AlarmPolicyToolbar·PolicyDeleteDialog·라우트 3종 | ALARM_POLICIES |
| US5 대상 선택 | 24:74640·24:74566 | WizardStepTarget | ROLE_OPTIONS·ZONE_OPTIONS·RESOURCE_TYPE_OPTIONS·TARGET_OPTIONS |
| US6 조건 설정 | 24:74178·24:74245 | WizardStepCondition | METRIC_TYPE/METRIC/THRESHOLD/OPERATOR_OPTIONS·PREVIEW_SERIES |
| US7 전송 설정 | 24:74311 | WizardStepTransfer·RecipientSelector | ORG_TREE·ORG_MEMBERS |
| US8 요약 | 24:74463 | WizardStepSummary | PolicyDraft (1~3단계 상태) |
| US9 상태 구분 | 24:74245(빈 미리보기)·10:25046(실패 툴팁) | Table 빈 상태·필드 error·상태 칩 | 필터 0건 시나리오·실패 포함 fixture |

## 상태 관리

- **마법사 Draft**: `AlarmPolicyWizardPage`의 단일 `useState<PolicyDraft>` — 마법사 라우트 내부에서만 살고 이탈 시 폐기(FR-023). 여러 페이지가 공유하지 않으므로 **Zustand 불필요**(directive 11 검토 결론, 상태 규칙 '지역 상태 우선').
- **탭·필터·선택**: 각 패널의 지역 useState. 005~008과 동일하게 페이지 수준 사전 필터(listFilters).
- **CRUD·알람 확인**: fixture 불변 — 완료 시 Modal/마법사 닫힘·라우트 복귀만 수행(FR-008·016). session-local 반영 없음.
- 서버 상태 없음 → TanStack Query 미사용(가짜 네트워크 요청 금지).

## Complexity Tracking

| Violation (직접 구현) | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| RecipientSelector 조직 트리·멤버 체크 목록 | Figma 24:74311의 체크박스 트리 + 멤버 목록 + 이동 버튼 구조 | innogrid Tree는 label string 전용·checkbox 슬롯 없음(008·009 검증, search_docs 0건). Checkbox 컴포넌트는 innogrid 것을 사용 |
| TransmissionResultChip (채널+아이콘+상태/카운터) | Figma 전용 칩(테두리 pill, 아이콘·다색 텍스트·조직 카운터) | Badge는 children 단색 텍스트 칩 — 아이콘·복합 구성 불가, className Omit |
| RecipientTypeChip (개인/조직 18px) | 11px 텍스트·18px 높이 미니 칩 | Badge 크기·색(orange/#268EFF) 대응 불가 — 003 TypeChip 선례 |
| 알람 종류 선택 카드 (1단계) | 선택/기본/비활성 3상태 카드 | 대응 컴포넌트 없음(SelectButton은 버튼형) — 라디오 의미의 카드 UI |
| KeyValueTable (테이블_좌우) | Modal·상세·요약의 2열 KV 표 | Table은 행 데이터 그리드용 — 008 PolicyTargetModal·009 InfoGrid 선례 |
| Excel 아이콘 버튼 | IconButton icon union에 excel 없음(003 검증) | Figma 원본 svg asset + 버튼 직접 구성 |

각 항목은 대응 innogrid-ui 컴포넌트 부재를 MCP에서 확인한 뒤의 결정이며 보고 시 명시한다(constitution I).


---

# Phase 2 Implementation Plan: API 연동 (2026-09-08)

**Branch**: `010-alarm-management` (Phase 2) | **Spec**: [spec.md](./spec.md) FR-028~049 | **근거**: [contracts/api-contract.md](./contracts/api-contract.md), [contracts/api-query-contract.md](./contracts/api-query-contract.md), [api-ui-differences.md](./api-ui-differences.md), [research.md](./research.md) R-08~R-22

위 Phase 1 계획(UI·fixture)은 이력으로 보존한다. 이 절은 Phase 1 화면·INNOGRID UI 컴포넌트를 유지한 채 데이터 소스와 완료 동작을 실제 API로 교체하는 계획이다.

## Summary

태그 `관측 > 알람 (발생 이력)`·`(정책)` 13 endpoint를 023 공통 `apiClient`로 호출하고, 조회는 TanStack Query(조건 객체 전체가 key), 변경(확인·생성·편집·복제·삭제)은 Mutation + invalidate로 관리한다. DTO는 `features/alarm/api/`에 두고 mapper가 Phase 1 ViewModel로 변환하므로 `components/*`는 props 시그니처와 로딩·오류 상태만 바뀐다. 마법사는 draft만 바꾸고 최종 제출에서 저장하며, 편집은 상세 응답을 draft로 변환하되 조건은 재입력(clarify), 복제는 서버 duplicate → 편집 마법사(clarify). 알람 화면 endpoint가 현재 403이라(DIFF-031) 구현은 가능하나 실측·검증은 백엔드 수정 후로 미룬다.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (유지)

**Primary Dependencies**: `@innogrid/ui@0.0.54`(Table isLoading/isError·Select isError=조회실패·Modal·Stepper 등 Phase 1 검증 컴포넌트), `@tanstack/react-query`(useQuery/useMutation/invalidate), `src/shared/api`(023 apiClient·ApiError), `src/features/auth/hooks/useAuth`. **신규 패키지 없음**.

**Storage**: 서버 상태 = TanStack Query 캐시. 마법사 draft = 페이지 지역 state(Phase 1 유지). fixture는 실 경로에서 제거(R-21).

**Testing**: `npm run lint`, `npm run build`, quickstart Phase 2 절. 실측·브라우저 검증은 DIFF-031 해소 후.

**Constraints**: 컴포넌트에 HTTP 금지(§9). 입력(draft)/적용 조건 분리. query key에 결과를 바꾸는 모든 조건. 서버·클라이언트 페이징 중복 금지, 현재 페이지 데이터만 보유. 미지 enum → MappingError. 확인·저장 중복 제출 금지, 실패 시 완료 표시 금지. 발송·재발송 호출 금지. fixture fallback 금지. DIFF 주석은 실제 처리 위치 1곳씩(반복 금지).

**Scale/Scope**: 신규 4(api 3 + model 1), 수정 약 17(components 14, pages 3), 삭제 후보 1(fixtures 데이터부 — 옵션 라벨 상수는 `model/options.ts`로 분리).

**선행·차단**: 023 구현 완료(재사용). **알람 endpoint 13개 403(DIFF-031)** → 구현 가능·검증 불가. 미확정 5건(DIFF-005·009·019·022·031)은 비활성·안내 처리로 격리.

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 신규 UI 요소 없음. 로딩·오류는 Table `isLoading/isError`, Select 옵션 조회 실패는 `isError`(=조회 실패 비활성, Phase 1 발견 사항과 일치), Modal 내 로딩·오류는 텍스트. 재검증 필요 컴포넌트 없음 |
| II. Spec-Driven | PASS | Swagger 실조회 기반 계약. 미기재는 추측 대신 mapper 한 함수 격리 + 실측 task. 계약 모순은 미확정으로 비활성 처리 |
| III. Reuse Before Creation | PASS | 023 Client·011 패턴(AppliedQuery·mapper·classifyError) 재사용. Phase 1 컴포넌트 전부 유지 |
| IV. Type Safety | PASS | DTO optional 명시, mapper가 필수 키·enum 검증. `PolicyDraft` 유지, `toPolicyRequest`가 타입으로 enum 강제 |
| V. Minimal Change Scope | PASS | 컴포넌트는 데이터 소스·상태 props만 변경. router 무수정(라우트 4종 유지). shared 무수정 |

## Project Structure (Phase 2 변경분)

```text
src/features/alarm/
├── api/
│   ├── alarmApi.ts            # NEW  DTO 13종 + fetch/mutate 함수 (apiClient만 호출)
│   ├── alarmMapper.ts         # NEW  DTO→ViewModel, Draft→AlarmPolicyRequest, 파라미터 직렬화, MappingError (DIFF 주석 집결)
│   └── alarmQueries.ts        # NEW  queryKeys(history/deliveries/message/ack/policies/policy/resources/recipients/candidates/catalog/trend)
│                              #      + useQuery/useMutation 훅 + classifyAlarmError
├── model/
│   ├── alarmQuery.ts          # NEW  AppliedHistoryQuery·AppliedPolicyQuery(입력/적용 분리)·initial(오늘~오늘)·withXxx(page 1)
│   ├── options.ts             # NEW  Figma 라벨 상수만(레벨·기간 프리셋·연산자·미리보기 기간) — fixtures.ts에서 분리
│   ├── listFilters.ts         # DEL  matchesHistoryFilter/matchesPolicyFilter (서버 필터로 대체)
│   ├── fixtures.ts            # DEL  데이터 fixture·TARGET/METRIC/ORG 상수 (실 경로 하드코딩 제거, R-21)
│   └── labels.ts              # 유지
├── components/
│   ├── AlarmHistoryPanel.tsx  # MOD  applied query state, useAlarmHistories, 기간 프리셋→from/to, 검색대상 disabled, 역할·배포영역 옵션 query
│   ├── AlarmHistoryTable.tsx  # MOD  서버 페이징·정렬 controlled, isLoading/isError, getRowCanExpand=deliveryCount>0
│   ├── TransmissionSubTable.tsx # MOD  alarmId → useAlarmDeliveries 지연 조회(로딩·오류)
│   ├── AlarmAckModal.tsx      # MOD  useAcknowledgeAlarm mutation, isPending, 서버 message
│   ├── AlarmAckHistoryModal.tsx # MOD  alarmId → useAlarmAcknowledgement
│   ├── MessageDetailModal.tsx # MOD  (alarmId, deliveryId, channel) → useAlarmMessage, 컬럼 축소(DIFF-009)
│   ├── AlarmPolicyPanel.tsx   # MOD  applied query, useAlarmPolicies, 삭제 mutation, 복제 mutation→edit 이동
│   ├── AlarmPolicyTable.tsx   # MOD  서버 페이징·정렬(createdAt), 컬럼 7개(DIFF-013)
│   ├── AlarmPolicyToolbar.tsx # MOD  역할·배포영역 옵션 query(미확정 시 disabled), 검색대상 disabled
│   ├── PolicyBottomPanel.tsx  # MOD  policyId → useAlarmPolicy/useAlarmPolicyRecipients, 탭별 지연 조회
│   ├── PolicyTargetTable.tsx  # MOD  policyId → useAlarmPolicyResources 서버 페이징
│   ├── PolicyRecipientTable.tsx # MOD  ViewModel 입력 유지(호출자가 query)
│   ├── PolicyDeleteDialog.tsx # MOD  isPending·오류 문구 props
│   ├── WizardStepTarget.tsx   # MOD  역할·배포영역 옵션 query, 개별 대상 Select disabled(DIFF-019), 상위 변경 시 하위 초기화 알림
│   ├── WizardStepCondition.tsx # MOD  useMetricCatalog(resourceType), 단위 표시, 미리보기 조건부(DIFF-022), criterion 참고 문구(편집)
│   ├── WizardStepTransfer.tsx # 무변경(RecipientSelector 내부 변경)
│   ├── RecipientSelector.tsx  # MOD  useRecipientCandidates 1단 트리, 중복 제거
│   └── WizardStepSummary.tsx  # MOD  단위·라벨을 카탈로그/옵션에서 조회(fixture 상수 제거)
src/pages/
├── AlarmPage.tsx              # MOD  ALARM_HISTORY prop 제거(패널이 자체 query)
├── AlarmPolicyDetailPage.tsx  # MOD  useAlarmPolicy(policyId) + 탭별 query, 로딩/404/403/오류 분기
└── AlarmPolicyWizardPage.tsx  # MOD  edit: useAlarmPolicy+recipients → draft, create/update mutation, 저장 실패 시 단계 유지·필드 오류 매핑, clone 모드 제거(복제는 패널에서 duplicate 후 edit 진입)
src/app/router.tsx             # MOD  `policy/:policyId/clone` 라우트 제거(FR-037a — 복제는 라우트가 아닌 mutation)
```

**의존 방향**: pages → features/alarm(components·hooks) → shared/api. components 중 데이터를 스스로 조회하는 것(SubTable·Modal 3종·BottomPanel·TargetTable·RecipientSelector·WizardStepCondition·Toolbar 옵션)은 `api/alarmQueries.ts` 훅만 import(HTTP는 `alarmApi.ts`에만). 011 LogBottomPanel과 같은 예외 근거(Complexity Tracking).

## 핵심 설계

### 1. 조회 조건과 query key (contracts/api-query-contract.md §1·§4)

- `AppliedHistoryQuery { level, roleId, deploymentId, from, to, keyword, page, size, sort, policyId? }`, `AppliedPolicyQuery { roleId, deploymentId, level?, keyword, page, size, sort }`. 툴바 입력은 draft, 적용 시 `withXxx`가 page 1로 되돌린다.
- key 분리: `['alarms','histories', q]` / `['alarms','deliveries', alarmId]` / `['alarms','message', alarmId, deliveryId, channel]` / `['alarms','ack', alarmId]` / `['alarms','policies', q]` / `['alarms','policy', policyId]` / `['alarms','policy-resources', policyId, q]` / `['alarms','policy-recipients', policyId]` / `['alarms','recipient-candidates', keyword]` / `['alarms','metric-catalog', resourceType]` / `['alarms','options','roles']` / `['alarms','options','deploy-zones']` / `['alarms','trend', ...]`.
- 정책 발생 이력 탭은 histories key에 `policyId`가 들어가 목록과 자연히 분리된다.
- `placeholderData` 미사용, fetcher에 signal 전달(011 R-21 준용).

### 2. 서버 페이징·정렬

- 세 Table(이력·정책·대상 자원) 모두 `useClientPagination` 제거, `pagination` controlled(`pageIndex+1 → page`), `totalCount=totalElements`. 정렬은 기본 필드(`occurredAt`/`createdAt`/`name`)만 `enableSorting`(DIFF-001·015). 클라이언트 필터 함수 삭제.

### 3. 지연 조회 컴포넌트

- 확장 행: `TransmissionSubTable({ alarmId })` → `useAlarmDeliveries` (확장 시에만 마운트되므로 자연 지연). 로딩 문구/오류 문구(권한·서버 구분).
- 확인 내역·메시지 상세 Modal: 열릴 때 query. 로딩 중 Not Found·빈 값 표시 금지.
- 하단 패널: 상세 KV는 `useAlarmPolicy`, 탭 활성 시 대상 자원/전송 대상/이력 query(Tabs 내부 렌더 시점).

### 4. 알람 확인 (FR-033·045, DIFF-010·032)

- `useAcknowledgeAlarm()`: `mutationFn: acknowledge(alarmId, {content})`. `isPending` 동안 확인 버튼 disabled. 성공 → `invalidateQueries(['alarms','histories'])` + `setQueryData(['alarms','ack', alarmId], mapped)` → Modal 닫힘. 실패 → Modal 유지, 서버 message 표시, 완료 표시 없음. 상태 전이는 `acknowledged false→true` 1방향만.
- 전송 결과 조회는 `getDeliveries/getMessageDetail` GET만. 발송·재발송 API 부재 — 호출 없음(DIFF-041).

### 5. 정책 마법사 (FR-037~042·047~048)

- **흐름 유지** 4단계. draft 변경만, 저장은 4단계 '생성/저장'에서 1회 mutation.
- **선택지 API**: 1단계 역할·배포영역 옵션 query(DIFF-005 미확정 → 확인 전 `isError` 비활성 + 문구), 자원 유형 옵션은 Figma 3종 라벨 유지(값 문자열은 DIFF-019 미확정 → 확인 전 서버 전송 값 미정이므로 개별 대상 Select 비활성, ALL만 제출). 2단계 `useMetricCatalog(resourceType)`. 3단계 `useRecipientCandidates(keyword)`.
- **상위 변경 시 하위 초기화**: `resourceType` 변경 → `metricType·metric·threshold·operator·targetIds` 초기화 + 2단계 진입 시 "대상 자원 유형이 바뀌어 조건을 다시 선택해주세요" 안내(1회). `metricType` 변경 → `metric` 초기화. 알림은 Phase 1 필드 오류 표현(errMessage) 대신 단계 상단 안내 텍스트(디자인 시스템 Toast는 Phase 1 미검증 → 텍스트 유지).
- **검증**: Figma 필수 + API enum 강제(`toPolicyRequest`가 타입으로 보장). 임계값 `Number()` 변환 실패는 필드 오류. 단위는 카탈로그 `unit` 라벨.
- **편집**: `useAlarmPolicy(id)` + `useAlarmPolicyRecipients(id)` → `draftFromDetail(detail, recipients)`: 1·3단계 채움, 2단계 비움 + `criterion` 참고 문구(clarify). PUT은 전체 교체이므로 draft에 없는 서버 필드를 보존한다 — `alarmType`(detail 값), `durationSeconds`(detail 값 유지, 0이 아니면 그대로), `description`. `targetScope INDIVIDUAL`이면 `targetResourceIds`는 `getPolicyResources` 전량(size 100 페이징 순회)으로 채운다(UI가 편집하지 않는 값 보존). 읽기 전용(`policyId·createdBy·createdAt·updatedAt·roleName`)은 요청에 넣지 않는다.
- **복제**(clarify): 패널 '복제' → `useDuplicatePolicy` mutation → 성공 시 `navigate(policy/:newId/edit)`; 편집 마법사 취소 시 `?from=duplicate` 플래그가 있으면 `deletePolicies([newId])` 후 복귀(삭제 실패 시 안내 + 목록 복귀). 요청 body 없음이라 읽기 전용 값 전송 문제 없음. `clone` 라우트 제거.
- **저장 실패**: 현재 단계·draft 유지. 서버 `message`를 하단 바 위에 표시. 필드 오류 매핑은 오류 스키마 미문서화라 **message 문자열 키워드 매핑을 하지 않고** 단계 상단 문구로만 표시(DIFF-028). 실측 후 필드 오류 형식이 확인되면 단계·필드 연결을 추가한다.
- **다중 요청**: 생성·편집은 단일 요청. 복제→편집 진입은 2요청(duplicate 성공 후 navigate만) — 부분 실패 없음. 복제 취소 시 삭제 실패는 "복제된 정책이 남아 있습니다. 목록에서 삭제해주세요" 안내(복구 경로 = 목록 삭제).

### 6. 오류 분류 (FR-032)

- `classifyAlarmError(e)`: `ApiError 404 → 'not-found'`, `403 → 'forbidden'`, `0 → 'network'`, 그 외·MappingError → 'server'`. 목록: `isError`+문구. 상세 페이지: 로딩→404 안내→403 권한→서버 오류→정상(011 상세 페이지 패턴). 빈 결과는 "검색 결과가 없습니다."(초기 기간이 항상 있어 데이터 없음 문구 제거).

### 7. fixture 정리 (R-21)

- `fixtures.ts` 삭제. Figma 라벨 상수(레벨 필터·기간 프리셋·연산자·미리보기 기간·자원 유형 라벨)만 `model/options.ts`로 이동. `TARGET_OPTIONS·METRIC_*·ORG_*·PREVIEW_SERIES·ALARM_*`는 실 경로에서 제거되어 하드코딩 대상·메트릭·수신자가 남지 않는다. fallback 없음.

## 차이 주석 규약

011과 동일 4줄 형식(`// ALARM-API-UI-DIFF-0xx (specs/010-alarm-management/api-ui-differences.md)` + 화면/Swagger/처리/제한). **실제 처리 위치 1곳**에만 둔다. 위치표:

| DIFF | 위치 |
|------|------|
| 001·015 | `alarmMapper.ts mapHistoryPage/mapResourcePage` + `AlarmHistoryTable.tsx`·`PolicyTargetTable.tsx` enableSorting |
| 002·006·008·016·033 | `alarmMapper.ts` enum·필드 mapper |
| 003·034 | `model/alarmQuery.ts initialHistoryQuery`, `alarmMapper.ts serializeRange` |
| 004 | `AlarmHistoryPanel.tsx`·`AlarmPolicyToolbar.tsx` 검색대상 Select |
| 005 | `alarmQueries.ts useRoleOptions/useDeployZoneOptions` |
| 007 | `TransmissionSubTable.tsx` |
| 009 | `MessageDetailModal.tsx`, `alarmMapper.ts mapMessageDetail` |
| 010·032 | `AlarmAckModal.tsx` |
| 011 | `AlarmAckHistoryModal.tsx` |
| 012 | `AlarmHistoryPanel.tsx` Excel 버튼 |
| 013·014 | `AlarmPolicyTable.tsx`, `alarmMapper.ts mapPolicyDetail` |
| 017 | `alarmQueries.ts useAlarmHistories`(policyId) |
| 018·028·037 | `AlarmPolicyWizardPage.tsx` |
| 019·035 | `WizardStepTarget.tsx`, `alarmMapper.ts toPolicyRequest` |
| 020·021·022·036 | `WizardStepCondition.tsx`, `alarmMapper.ts toCondition` |
| 023·038·039 | `RecipientSelector.tsx`, `alarmMapper.ts toRecipients` |
| 024 | `alarmMapper.ts toPolicyRequest`(durationSeconds) |
| 025 | `AlarmPolicyWizardPage.tsx draftFromDetail` |
| 026 | `AlarmPolicyPanel.tsx` 복제 handler |
| 027·040 | `PolicyDeleteDialog.tsx`/`AlarmPolicyPanel.tsx` |
| 029 | `alarmApi.ts` 상단 |
| 030 | `alarmQueries.ts classifyAlarmError` |
| 031 | `alarmApi.ts` 상단 제한 항목 |
| 041 | `MessageDetailModal.tsx` (재발송 없음) |

## Complexity Tracking

| 항목 | 필요 이유 | 기각한 대안 |
|------|-----------|-------------|
| 컴포넌트가 query 훅 직접 소비(SubTable·Modal·Panel·Selector·StepCondition) | 지연 조회 데이터가 컴포넌트 마운트 시점에 결정됨. HTTP는 api 모듈에만 있어 §9 준수 | 페이지에서 전부 조회 후 props — 확장 행·Modal마다 페이지 상태 폭증 |
| 편집 시 `getPolicyResources` 전량 순회 | PUT 전체 교체에서 대상 자원 유실 방지 | 대상 미전송 — 서버가 비우거나 거부할 수 있어 기각 |
| 복제 취소 시 삭제 요청 | duplicate가 즉시 생성하므로 사용자 취소 의도 반영 | 그대로 두기 — 의도치 않은 정책 잔존 |
| 정렬 기본 필드만 활성 | 허용 필드 미기재 | 전 컬럼 활성 — 400 위험 |
