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
