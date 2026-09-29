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

**선행·차단**: 023 구현 완료(재사용). **알람 endpoint 13개 403(DIFF-031)** → 구현 가능·검증 불가. 미확정 5건(DIFF-005·009·019·022·031)은 비활성·안내 처리로 격리. **2026-09-29 갱신**: DIFF-005 해소(옵션 API `role-candidates`·`area-candidates`, api-ui-differences §G·api-contract §8·api-query-contract §6) → Phase 24(T091~) 구현 예정. 요청·상세 DTO 키 드리프트(`roleId·deploymentId`→`roleName·areaId`) 동반 수정. 배포영역 필수 여부는 사용자 결정(DIFF-045).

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
| 005 | `alarmQueries.ts useRoleOptions/useDeployZoneOptions` → 2026-09-29 해소, 주석은 043·044로 교체 |
| 043·044 (2026-09-29) | `alarmMapper.ts mapRoleOptions/mapAreaOptions` |
| 049 (2026-09-29) | `alarmQueries.ts toOptionSelectState` |
| 045·046 (2026-09-29) | `alarmMapper.ts toPolicyRequest`, `WizardStepTarget.tsx` |
| 047 (2026-09-29) | `alarmMapper.ts mapPolicyDetail/draftFromDetail` |
| 048 (2026-09-29) | `model/alarmQuery.ts`, `alarmMapper.ts toHistoryParams/toPolicyParams` |
| 050 (2026-09-29) | `WizardStepTarget.tsx`(019 주석 갱신) |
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

---

# Phase 3 Implementation Plan: 역할·배포영역 옵션 연동 (2026-09-29)

**Branch**: `010-alarm-management` (Phase 3 — 소스 미구현, 계획만) | **Spec**: [spec.md](./spec.md) FR-050~053 (+FR-035a·037·042a 개정) | **근거**: [contracts/api-contract.md](./contracts/api-contract.md) §8, [contracts/api-query-contract.md](./contracts/api-query-contract.md) §6, [api-ui-differences.md](./api-ui-differences.md) §G DIFF-043~051, [research.md](./research.md) R-23 | **Tasks**: tasks.md Phase 24 (T091~T102)

Phase 1(UI)·Phase 2(API 연동) 계획은 이력으로 보존한다. 이 절은 Phase 2에서 DIFF-005로 비활성 처리한 역할·배포영역 Select 3곳(발생 이력 필터·정책 목록 필터·정책 생성 1단계)을 2026-09-29 계약으로 연결하는 계획이며, 같은 계약 갱신에서 발견된 요청·상세 DTO 키 드리프트(`roleId·deploymentId` → `roleName·areaId`)를 함께 바로잡는다.

## Summary

옵션은 알람 태그의 `role-candidates`·`area-candidates?roleName=` 두 endpoint에서 조회한다(List, 페이징 없음). 조회 훅(`useRoleOptions`·`useAreaOptions(roleName)`)은 `alarmQueries.ts`에 한 벌만 두고 필터와 마법사가 공유하되, 선택 상태는 필터 = `AppliedHistoryQuery/AppliedPolicyQuery`(적용 조건, query key), 마법사 = `PolicyDraft`(페이지 지역 state)로 분리한다. DTO → `OptionItem` 변환은 `alarmMapper.ts`(`mapRoleOptions`·`mapAreaOptions`)에서만 하고 컴포넌트는 `OptionItem`만 본다. 옵션 `value`는 식별자(`roleName`·`areaId`)이고 그 값이 그대로 목록 파라미터·생성 payload가 된다. 배포영역은 역할 종속이며 역할 변경 시 query key가 바뀌어 재조회되고 하위 선택은 null로 정리된다. 경합은 TanStack Query의 key-per-roleName + `signal`로 흡수한다(수동 가드 없음). 옵션 조회는 GET query라 025 Mutation 토스트 대상이 아니다.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (유지)

**Primary Dependencies**: `@innogrid/ui` Select — MCP 재확인(2026-09-29): `isLoading`(SEL-FEEDBACK-LOADING 조회 중), `isError`(조회 실패 → 비활성·실패 placeholder), `variant='err'`+`errMessage`(입력 검증 오류), `description`(하단 안내), `isDisabled`, `value/onChange` 제어. `@tanstack/react-query`(useQuery, key-per-인자, signal). `src/shared/api` apiClient·ApiError(023), `classifyAlarmError`(Phase 2 §6), `mutationToast`(025 — 변경 훅에만). **신규 패키지 없음.**

**Storage**: 옵션 = TanStack Query 캐시(`['alarms','options',…]`). 필터 선택 = 패널 `applied` state(기존). 마법사 선택 = `PolicyDraft`(기존). Zustand 미사용(지역 상태로 충분, 헌법 IV).

**Testing**: `npm run lint`, `npm run build`, quickstart P2-9. 실측·브라우저 검증은 DIFF-031(403) 해소 + ADMIN 토큰 확보 후(T101).

**Constraints**: 컴포넌트에 HTTP 금지. '전체'·미선택은 파라미터 **미전달**(빈 문자열·'all' 같은 임의 값 금지). 옵션 조회 실패를 빈 목록으로 위장 금지. 옵션 API에 `placeholderData`·`keepPreviousData` 금지(역할 전환 중 이전 역할의 영역이 보이면 안 됨). DIFF 주석은 처리 위치 1곳. Figma에 없는 UI(areaKind 배지, '전체' 옵션 in 마법사) 추가 금지.

**Scale/Scope**: 신규 파일 1(`components/useSyncFilterWithOptions.ts` — 구현 시 추가, 필터 2곳 공유) + 테스트 2(`tests/alarm/*.test.ts`, Node 내장 러너). 수정 9: `api/alarmApi.ts`·`alarmMapper.ts`·`alarmQueries.ts`, `model/alarmQuery.ts`, `types/alarm.ts`, `components/AlarmHistoryPanel.tsx`·`AlarmPolicyToolbar.tsx`·`AlarmPolicyPanel.tsx`·`WizardStepTarget.tsx`(+`WizardStepSummary.tsx`·`pages/AlarmPolicyWizardPage.tsx` 라벨 전달). 삭제: `fetchRoleOptions`·`fetchDeployZones`·`useDeployZoneOptions`·`RoleListItemResponse`(알람 내)·DIFF-005 미지원 주석·"-" placeholder 고정.

**미결(사용자 결정)**: DIFF-045 — 마법사 배포영역 필수 여부. 결정 전 = Figma 필수(옵션에 '전체' 없음, `areaId` 항상 전송). **NEEDS CLARIFICATION 아님**(권고안으로 진행 가능, T102에서 반영).

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | Select 4상태를 MCP 확인 prop(`isLoading`·`isError`·`variant='err'`·`description`)으로만 표현. 신규 UI 요소 없음. 옵션 라벨 중복 구분도 문자열 라벨로 처리(배지 미추가) |
| II. Spec-Driven | PASS | 옵션 endpoint description이 label/value·종속·404를 명시(api-contract §8). 필수 여부 충돌(DIFF-045)은 조용히 정하지 않고 사용자 결정 항목으로 기록, 권고안 명시 |
| III. Reuse Before Creation | PASS | Phase 2 훅 자리(`useRoleOptions`)·key 접두(`['alarms','options']`)·`classifyAlarmError`·`withXxxFilter(page 1)`·`onPatch` 하위 초기화 패턴·025 토스트 규약 재사용. 008 `useRolesQuery`·022 `useDeployZonesQuery`는 다른 API·다른 값 체계라 재사용 대상 아님(R-23) |
| IV. Type Safety | PASS | 후보 DTO optional 명시, mapper가 `roleName`/`areaId` 누락을 `MappingError`로 승격. `OptionItem.value`가 그대로 요청 타입(`string`)과 일치. `PolicyDraft` 필드명 유지·의미 주석 갱신 |
| V. Minimal Change Scope | PASS | 3개 Select 활성화 + 동반 필수인 DTO 키 교체만. 상세 응답의 조건 구조·recipients 등 신규 필드는 optional 선언만 하고 사용하지 않음(DIFF-047 범위 외). 정책 목록 배포영역 표시명 역매핑 미추가(DIFF-051) |

## Project Structure (Phase 3 변경분)

```text
src/features/alarm/
├── api/
│   ├── alarmApi.ts          # MOD  AlarmRoleCandidateResponse·AlarmAreaCandidateResponse + fetchRoleCandidates/fetchAreaCandidates(roleName|null)
│   │                        #      AlarmPolicyRequest·AlarmPolicyDetailResponse roleId·deploymentId → roleName·areaId(·areaKind)
│   │                        #      DEL fetchRoleOptions·fetchDeployZones·RoleListItemResponse
│   ├── alarmMapper.ts       # MOD  mapRoleOptions·mapAreaOptions(DTO→OptionItem, 중복 라벨 구분), toPolicyRequest roleName·areaId,
│   │                        #      mapPolicyDetail/draftFromDetail roleName·areaId, toHistoryParams/toPolicyParams scope ?? 필터
│   └── alarmQueries.ts      # MOD  alarmKeys.areaOptions(roleName), useRoleOptions(enabled), useAreaOptions(roleName, enabled) select mapper
│                            #      DEL useDeployZoneOptions·deployZoneOptions key·DIFF-005 주석
├── model/alarmQuery.ts      # MOD  AppliedHistoryQuery/AppliedPolicyQuery + roleName·areaId(null=전체), withXxxFilter patch 키 확장, 역할 patch→areaId null
├── types/alarm.ts           # MOD  AlarmPolicyViewModel roleId·deploymentId → areaId, PolicyDraft 주석
└── components/
    ├── AlarmHistoryPanel.tsx   # MOD  역할·배포영역 Select 활성(옵션 훅 + '전체'), 역할 변경 시 배포영역 초기화, 상태 4종, DIFF-005 주석·"-" 제거
    ├── AlarmPolicyToolbar.tsx  # MOD  동일 (props: 옵션·선택값·onChange 는 AlarmPolicyPanel 이 applied 로 공급)
    ├── AlarmPolicyPanel.tsx    # MOD  applied.roleName/areaId 배선
    ├── WizardStepTarget.tsx    # MOD  옵션 훅, 역할 null 시 배포영역 비활성, 역할 변경 시 deployZone·targetIds 정리, 미지원 안내 제거
    └── WizardStepSummary.tsx   # MOD  roleLabel/deployZoneLabel 옵션 캐시 우선
src/pages/observability/AlarmPolicyWizardPage.tsx  # MOD  라벨 전달만(옵션 훅은 StepTarget 내부)
```

## 핵심 설계

### 1. 옵션 조회 공유·선택 상태 분리 (요구: 재사용·공유·분리)

- **조회 훅 1벌**: `useRoleOptions(enabled = true)` → key `['alarms','options','roles']`, `useAreaOptions(roleName: string | null, enabled = true)` → key `['alarms','options','areas', roleName]`. 두 훅 모두 `select`로 `mapRoleOptions/mapAreaOptions`를 적용해 `OptionItem[]`를 돌려주고, `retry: shouldRetry`(기존 403·404 재시도 억제) + `signal` 전달. `staleTime`은 5분(옵션은 토큰 역할·원장 변경 시에만 바뀜, 화면 이동마다 재요청 방지).
- **소비자 3곳이 같은 훅을 호출**하고 같은 key를 공유하므로 필터에서 로드한 옵션이 마법사에서 재사용된다(캐시 히트). 08 `useRolesQuery`(테이블용 페이징)·022 `useDeployZonesQuery`(provider 영역)는 값 체계가 달라 확장하지 않는다(R-23).
- **선택 상태 분리**: 필터 선택은 `applied.roleName/areaId`(패널 지역 state, query key), 마법사 선택은 `draft.role/deployZone`(페이지 지역 state). 옵션 캐시는 선택을 모른다. 전역 store 없음.

### 2. DTO ↔ OptionItem ↔ 요청 값 (요구: 변환 분리·명시 매핑·동명 구분)

- `AlarmRoleCandidateResponse{roleName?, name?, areaCount?}` → `OptionItem{ value: roleName, label: name ?? roleName }`. `roleName` 누락 → `MappingError('roleName')`.
- `AlarmAreaCandidateResponse{roleName?, areaId?, areaKind?, name?}` → `OptionItem{ value: areaId, label: name ?? areaId }`. `areaId` 누락 → `MappingError('areaId')`.
- **동명 구분**: 식별은 항상 `value`(Select 기본 `getOptionValue = opt.value`, 선택 비교·key 모두 value). 라벨이 같은 항목이 한 목록 안에 2개 이상이면 mapper가 그 항목들에 한해 라벨을 `name (areaId)` / `name (roleName)`로 구분한다(중복이 없으면 name만 — Figma 라벨 유지). 역할 '전체'로 영역을 조회할 때 서로 다른 역할의 같은 이름 영역이 함께 오는 경우가 이에 해당한다.
- **요청 값 = value**: `toHistoryParams/toPolicyParams`는 `roleName: q.roleName ?? undefined`, `areaId: q.areaId ?? undefined`로 직렬화(기존 `''`/null 생략 규칙). `toPolicyRequest`는 `roleName: draft.role`, `areaId: draft.deployZone`. 변환 테이블은 이 두 곳뿐이며 라벨을 요청에 쓰는 경로가 없다.

### 3. 종속 조회 (요구: 역할 변경 → 영역 갱신, 하위 정리, 경합 방지, key 문맥)

- **재조회**: 배포영역 옵션 key에 `roleName`이 들어가므로 역할이 바뀌면 다른 key를 구독한다. 필터에서 역할 '전체'(null)는 `area-candidates`를 `roleName` 없이 호출(토큰 역할 전체의 영역). 마법사는 역할 null이면 `enabled: false` + Select `isDisabled` + placeholder "역할을 먼저 선택해주세요."(Figma 필수 순서).
- **하위 정리**: 필터 `withHistoryFilter/withPolicyFilter({ roleName })`는 항상 `areaId: null`을 동반하고 page 1로 되돌린다. 마법사 `onPatch({ role, deployZone: null, targetIds: [] })` — 대상 자원 개별 선택(`targetIds`)은 역할·영역이 `ALL` 범위를 정의하므로 함께 비운다(현재 개별 Select는 DIFF-019로 비활성이라 실질 영향은 편집 프리필 값뿐이며, `preserve.targetResourceIds`도 역할·영역이 바뀌면 보존하지 않는다 — 서버가 범위 밖 id를 400으로 거부할 수 있어 위장 전송 금지). 배포영역만 바뀌면 `targetIds`만 비운다.
- **선택값 유효성**: 옵션 로드 후 현재 선택값이 옵션에 없으면 — 필터는 null('전체')로 되돌리고 page 1(사용자 조작 없이 서버가 거부할 값을 보내지 않음), 마법사는 편집 프리필 서버 값을 `{value, label: value}`로 표시한다. **배포영역**은 그대로 보존 전송 가능(서버 검증 문구 없음). **역할**은 계약상 "토큰 역할이어야 하며 위반 400"이므로 옵션에 없는 역할로는 저장할 수 없다 — 1단계에 "현재 계정 권한에 없는 역할입니다. 역할을 다시 선택해주세요." 안내를 표시하고 역할을 바꾸기 전까지 '다음'을 막는다(값을 임의로 비우지는 않는다). 신규 생성에서는 옵션 밖 값이 생길 경로가 없다.
- **경합 방지**: (a) key-per-roleName이라 이전 역할의 응답은 이전 key에 저장되고 현재 Select는 현재 key만 읽는다. (b) `useQuery`가 언마운트/키 변경 시 `signal`로 요청을 abort한다(fetch 함수는 이미 `signal` 수용). (c) `placeholderData`·`keepPreviousData` 미사용 → 전환 중에는 `isLoading`만 보이고 이전 옵션이 잔류하지 않는다. 수동 sequence 번호·ref 가드는 두지 않는다(라이브러리가 보장, 헌법 III).
- **key 문맥**: 옵션 결과는 토큰 역할 스코프에 따라 달라지지만 key에 사용자 id를 넣지 않는다 — `authSession.ts`가 로그아웃·세션 교체 시 `queryClient.clear()`로 캐시 전체를 비우므로 다른 사용자의 옵션이 재사용될 경로가 없다(023 규약). `roleName`(영역 조회 범위)만 key에 넣는다. 탐색기 스코프(`AlarmScope`)는 옵션 key와 무관(스코프 모드에서는 Select 자체를 숨김).

### 4. 목록 필터 (요구: 파라미터 연결·기존 조건 병행·page 초기화·임의 문자열 금지)

- `AppliedHistoryQuery`·`AppliedPolicyQuery`에 `roleName: string | null`, `areaId: string | null` 추가(초기 null). `initialXxxQuery`는 null. 두 필드는 key에 포함되어 레벨·기간·keyword·sort·policyId·scope와 함께 하나의 조회 조건을 이룬다.
- Select `onChange(option)` → `applyFilter({ roleName: option?.value ?? null, areaId: null })` / `applyFilter({ areaId: option?.value ?? null })` — 기존 `withXxxFilter`가 page 1로 초기화(DIFF-001 정책). 새로고침(`initialXxxQuery`)은 두 값을 null로 되돌리고 Select 표시도 '전체'.
- '전체' 옵션은 `OptionItem{ value: '', label: '전체' }`가 아니라 **Select value=null**로 표현한다(placeholder '전체'). 따라서 서버에 `''`·`'all'`·`'ALL'`이 갈 수 없다. `toHistoryParams`는 null을 생략한다.
- 스코프 모드(`scope !== null`): Select 숨김(기존) + `roleName/areaId`는 initial null 그대로 → 파라미터는 scope 4필드만. `toXxxParams`는 `scope ?? { roleName, areaId }` 순으로 직렬화해 둘이 동시에 실리지 않는다(DIFF-048).

### 5. 정책 생성 (요구: payload·대상 자원 연결, 검증·조합 방지, 실패 시 유지, 기존 토스트·중복 방지·갱신 보존)

- **payload**: `toPolicyRequest` → `roleName: draft.role`, `areaId: draft.deployZone`(DIFF-046). 값은 옵션 `value` 그대로. `targetScope ALL`의 범위는 서버가 roleName·areaId·resourceType로 해석(DIFF-035)하므로 프론트가 대상 자원을 따로 조회하지 않는다. 개별 대상 후보 API는 부재(DIFF-050) — `targetIds`는 편집 보존값만 실리며 §3의 정리 규칙을 따른다.
- **검증**: 기존 `DraftValidationError` 경로 유지 — `role null → 'role'`, `deployZone null → 'deployZone'`(DIFF-045 권고안), 1단계 `showErrors` 시 Select `variant='err'`+`errMessage`(조회 실패 `isError`와 구분). **유효하지 않은 조합 방지**: 배포영역은 현재 역할의 옵션 목록에서만 고를 수 있고(역할 변경 시 null), 옵션 밖 값은 편집 프리필 보존 케이스에만 존재하므로 조합이 어긋나는 제출 경로는 UI에서 만들어지지 않는다. 서버 400(roleName ∉ 토큰 역할 등)은 기존 마법사 상단 message 표시.
- **실패 시 유지**: 기존 흐름(FR-037 — mutation `onSuccess`에서만 `exitToAlarmPage`, 실패 시 draft·step 유지) 무변경.
- **보존**: `useCreatePolicy/useUpdatePolicy`의 `meta: mutationToast(...)`·`isSaving` 중복 제출 방지·`invalidateQueries(['alarms','policies'])` 무변경. 옵션 훅은 `useQuery`라 025 `MutationCache` 토스트 대상이 아니며 성공 토스트를 추가하지 않는다.
- **편집 프리필**: `draftFromDetail`이 `detail.roleName`/`detail.areaId`를 읽는다(DIFF-047). `roleLabel/deployZoneLabel`은 옵션 캐시에서 value 일치 항목의 label을 우선 쓰고 없으면 값.

### 6. 상태 표현 (요구: 로딩·없음·오류·권한 구분, Mock·구 안내 제거, 토스트 없음)

| 상태 | 판정 | Select prop | 문구 |
|---|---|---|---|
| 조회 중 | `isPending` | `isLoading` | (컴포넌트 기본) |
| 옵션 없음(정상) | `isSuccess && data.length === 0` | `options=[]` 전달만 — 컴포넌트가 비활성·없음 문구 처리(SEL-FEEDBACK-NO-OPTIONS) | 별도 placeholder 미지정. 필터는 value null이라 '전체' 조회 계속, 마법사는 필수 미충족으로 진행 불가 |
| 조회 오류(서버·네트워크·매핑) | `isError && classify ≠ forbidden` | `isError` | `description`: `alarmErrorMessage(error)`(기존 문구 세트) |
| 권한 부족 | `isError && classify === 'forbidden'` | `isError` | `description`: "조회할 권한이 없습니다."(기존 문구) |
| 입력 검증 오류(마법사) | `showErrors && 값 null` | `variant='err'` + `errMessage` | "역할/배포영역을 선택해주세요." |

- 옵션 오류는 목록 조회를 막지 않는다(필터 null 유지). 마법사는 역할 옵션 오류 시 생성이 사실상 불가하므로 1단계 상단 안내(기존 `notice` 경로)로 "역할 옵션을 불러오지 못해 정책을 생성할 수 없습니다."를 표시하고 '다음'을 막는다(값 없이 통과시키지 않음).
- **제거 대상**: `options={[]} value={null} isError isDisabled placeholder="-"` 고정 3곳, DIFF-005 주석 3곳 + `alarmQueries.ts` 1곳, "옵션 키 미확정" 파일 주석(`AlarmPolicyToolbar.tsx` 상단), `WizardStepTarget.tsx` 헤더의 DIFF-005 문구. 운영 Mock 옵션은 이미 없음(`options.ts`는 Figma 라벨 상수만 — Phase 2 R-21 확인).
- 토스트: 옵션 조회 성공·실패 모두 토스트 없음(Select 상태로만). 025 규약상 GET query는 대상 아님.

### 7. 요청·응답 DTO 드리프트 동반 수정 (DIFF-046·047)

- `AlarmPolicyRequest.roleName/areaId`, `AlarmPolicyDetailResponse.roleName/areaId/areaKind`. 상세의 신규 필드(`targetResourceIds·metricType·metric·operator·threshold·recipients·enabled`)는 optional로 **선언만**(타입이 계약과 어긋나지 않게) 하고 mapper는 읽지 않는다 — 조건 재입력(DIFF-025)·resources 전량 순회 단순화는 별도 feature 단계로 넘긴다.
- `AlarmPolicyViewModel.roleId/deploymentId` → `areaId`(role·deployZone 표시 필드 유지). `PolicyBottomPanel`·상세 페이지 KV는 `role`·`deployZone`만 읽어 영향 없음.

## Complexity Tracking

| 항목 | 필요 이유 | 기각한 대안 |
|------|-----------|-------------|
| 옵션 훅을 컴포넌트(Panel·Toolbar 호출자·StepTarget)가 직접 소비 | Phase 2 Complexity와 동일 — 옵션은 Select 마운트 시점에 결정되고 HTTP는 api 모듈에만 | 페이지에서 조회 후 props — 3 화면 × 2 옵션 props 전파 |
| 라벨 중복 시에만 식별자 접미 | 동명 역할·영역을 사용자가 구분해야 하고 Figma엔 구분 표기가 없음 | 항상 `name (areaId)` — Figma 라벨과 달라짐 / 구분 안 함 — 동명 항목 선택 불가 |
| 편집 프리필 값이 옵션에 없을 때 보존 표시 | 권한 축소 후에도 기존 정책을 잃지 않게 | 값을 null로 초기화 — PUT 전체 교체에서 역할·영역 유실 |
| 수동 경합 가드 미도입 | TanStack key-per-인자 + abort signal이 보장 | ref 시퀀스 가드 — 중복 메커니즘, 헌법 III |

## 검증 (quickstart P2-9)

`npm run lint`·`npm run build` → P2-9 1~10(옵션 로딩·종속 재조회·page 초기화·파라미터 부재·payload·프리필·상태 4종·동명 구분·빠른 전환 잔류 없음). DIFF-031(403) 해소 전에는 무인증 403 상태에서 "권한 부족" 표시와 목록 조회 비차단만 확인 가능.
