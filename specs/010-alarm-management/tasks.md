# Tasks: 관측 알람 관리 UI

**Input**: Design documents from `/specs/010-alarm-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 명세에 테스트 요청 없음 — 테스트 태스크 미생성. 검증은 quickstart.md 브라우저 절차 + lint/build 게이트.

**Organization**: User Story(US1~US9)별 독립 구현·검증.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Figma 원본 asset 다운로드·커밋 — 전송결과 아이콘 3종(complete/fail/ing, 10:24005)·Excel 아이콘(10:23947)을 `src/features/alarm/assets/`에 저장(research R-07, 임시 URL 코드 금지)

## Phase 2: Foundational (모든 US의 전제)

- [X] T002 [P] ViewModel 전체 정의(data-model.md 1~6절 — AlarmLevel 등 리터럴, AlarmHistoryItemViewModel·AlarmAckState·TransmissionEntryViewModel·ChannelResultViewModel·MessageDetailViewModel·AlarmPolicyViewModel·PolicyDraft·OrgTreeNodeViewModel 등) in `src/features/alarm/types/alarm.ts`
- [X] T003 fixture 작성(ALARM_HISTORY 12건·ALARM_POLICIES 10건·MESSAGE_DETAILS 4변형·ORG_TREE/ORG_MEMBERS·옵션 상수·PREVIEW_SERIES — Figma 표본 텍스트 재사용, US9 검증 가능하도록 상태 다양화) in `src/features/alarm/model/fixtures.ts` (depends on T002)
- [X] T004 [P] 페이지 수준 사전 필터 함수(발생 이력 레벨·역할·배포영역·기간·검색, 정책 역할·배포영역·검색 — 005 R-11b 방식) in `src/features/alarm/model/listFilters.ts` (depends on T002)
- [X] T005 [P] 공용 소형 컴포넌트 — `AlarmLevelBadge.tsx`(008 매핑 동일)·`RecipientTypeChip.tsx`(개인 orange/조직 #268EFF 18px)·`TransmissionResultChip.tsx`(single/counts 변형, asset 아이콘)·`KeyValueTable.tsx`(테이블_좌우, 라벨 160px)·`SectionTitle.tsx`(● 불릿) in `src/features/alarm/components/`
- [X] T006 라우트 4종 + 페이지 스켈레톤 — `src/app/router.tsx`에 `/observability/alarm`(pageElements/pageHandles)·`policy/:policyId`·`policy/create`·`policy/:policyId/edit`·`policy/:policyId/clone` 추가(contracts C-5, breadcrumb R-04), `src/pages/AlarmPage.tsx`(Tabs 발생 이력/정책 골격)·`src/pages/AlarmPolicyDetailPage.tsx`·`src/pages/AlarmPolicyWizardPage.tsx` 빈 골격 생성

**Checkpoint**: `/observability/alarm` 진입 시 탭 골격 렌더, build 통과

## Phase 3: US1 — 알람 발생 이력 검색·필터링 (P1) 🎯 MVP

**Goal**: 발생 이력 목록을 필터·검색으로 조회 (Figma 10:22537)

**Independent Test**: quickstart US1 — 12건 렌더·필터 AND·빈 상태·초기화

- [X] T007 [P] [US1] 발생 이력 테이블(11컬럼, 발생 일시~정책명 정렬, 레벨 AlarmLevelBadge, 대상 자원·정책명 링크 시각, 알림 전송 이력 숫자·알람 확인 셀 자리(동작은 US2), Table 내장 페이징·빈 상태) in `src/features/alarm/components/AlarmHistoryTable.tsx`
- [X] T008 [P] [US1] 필터 행(알람 레벨·역할·배포영역·기간 Select(label)+DateField(isRange)+구분선+검색대상 Select+SearchInput+Excel asset 버튼+IconButton refresh, toolbarKey 초기화) in `src/features/alarm/components/AlarmHistoryPanel.tsx`
- [X] T009 [US1] AlarmPage에 발생 이력 탭 배선(listFilters 사전 필터 연결, 필터→테이블 상태 흐름) in `src/pages/AlarmPage.tsx` (depends on T007, T008)
- [X] T010 [US1] 브라우저 검증(quickstart US1) + Figma 10:22537 스크린샷 대조·보정

**Checkpoint**: 발생 이력 조회 단독 데모 가능 (MVP)

## Phase 4: US2 — 알람 확인·채널별 전송 결과 (P1)

**Goal**: 확장 행 전송 내역 + Modal 4종 (Figma 10:24004·10:24847)

**Independent Test**: quickstart US2 — 확장 토글·칩 3상태·Modal 변형·확인 disabled

- [X] T011 [P] [US2] 확장 행 중첩 테이블(대상+RecipientTypeChip / TransmissionResultChip[] / 메시지 채널 버튼) in `src/features/alarm/components/TransmissionSubTable.tsx`
- [X] T012 [US2] AlarmHistoryTable에 확장 배선 — `useExpand`+`getRowCanExpand`+`renderSubComponent`, 알림 전송 이력 셀 `row.toggleExpanded()` 토글 in `src/features/alarm/components/AlarmHistoryTable.tsx` (depends on T011)
- [X] T013 [P] [US2] 알람 확인 Modal(480 — 요약 회색 박스+필수 Input+helper, 미입력 시 확인 disabled, 확인=닫힘만 R-06) in `src/features/alarm/components/AlarmAckModal.tsx`
- [X] T014 [P] [US2] 알람 확인 내역 Modal(720 — KV 9항목, 레벨 칩) in `src/features/alarm/components/AlarmAckHistoryModal.tsx`
- [X] T015 [P] [US2] 메시지 상세 Modal(720 — KV+orgSummary 분기·메시지 박스(제목/본문)·전송 대상 목록 Table(usePagination={false})·실패 TooltipIcon) in `src/features/alarm/components/MessageDetailModal.tsx`
- [X] T016 [US2] 알람 확인 셀·메시지 버튼 → Modal 열림 배선(ack.status 분기 R-05, MESSAGE_DETAILS 조회) in `src/features/alarm/components/AlarmHistoryTable.tsx`·`AlarmHistoryPanel.tsx` (depends on T012~T015)
- [X] T017 [US2] 브라우저 검증(quickstart US2) + Modal 4변형 Figma 대조·보정 (전송중 Badge 색 R-02c 확정 → research 기록)

**Checkpoint**: P1 조회 흐름(US1+US2) 완성

## Phase 5: US3 — 정책 목록·상세 (P1)

**Goal**: 정책 테이블 + 하단 패널 + 상세 페이지 (Figma 10:31004·10:33320·10:35625)

**Independent Test**: quickstart US3 — 목록·하단 4탭·상세 페이지 이동

- [X] T018 [P] [US3] 정책 테이블(체크박스 다중 useTableSelection, 8컬럼 전체 정렬, 레벨 칩) in `src/features/alarm/components/AlarmPolicyTable.tsx`
- [X] T019 [P] [US3] 대상 자원 표(이름 링크/별칭/ID)·전송 대상 표(이름/유형 RecipientTypeChip) in `src/features/alarm/components/PolicyTargetTable.tsx`·`PolicyRecipientTable.tsx`
- [X] T020 [US3] 하단 패널(탭_small 상세/대상 자원/전송 대상/발생 이력 + 상세 보기 버튼 — 발생 이력 탭은 AlarmHistoryTable 재사용+축소 필터 R-01d, 탭_small↔Tabs type 대조 R-02g 확정) in `src/features/alarm/components/PolicyBottomPanel.tsx` (depends on T018, T019, US1 테이블)
- [X] T021 [US3] AlarmPage 정책 탭 배선(역할·배포영역·검색 필터 + 선택→하단 패널 + 상세 보기 navigate) in `src/pages/AlarmPage.tsx`·`src/features/alarm/components/AlarmPolicyPanel.tsx` (depends on T020)
- [X] T022 [US3] 정책 상세 페이지(상세 정보 카드 KV 6행 + 알람 정책 상세 카드 3탭·필터·페이징, 미존재 id 처리) in `src/pages/AlarmPolicyDetailPage.tsx` (depends on T019)
- [X] T023 [US3] 브라우저 검증(quickstart US3) + Figma 10:31004·10:35625 대조·보정

**Checkpoint**: P1 전체(US1~US3) 완성

## Phase 6: US4 — 정책 생성·편집·복제·삭제 진입 (P2)

**Goal**: 툴바 CRUD 진입 + 마법사 골격 (Figma 10:32618·24:74640 공통부)

**Independent Test**: quickstart US4 — 버튼 활성 규칙·마법사 진입·삭제 다이얼로그

- [X] T024 [P] [US4] 정책 툴바(생성 primary + 편집·복제·삭제 secondary 1건 선택 시 활성 + 필터·검색·refresh) in `src/features/alarm/components/AlarmPolicyToolbar.tsx`
- [X] T025 [P] [US4] 삭제 확인 AlertDialog(확정=닫힘+선택 해제, 목록 불변 R-06) in `src/features/alarm/components/PolicyDeleteDialog.tsx`
- [X] T026 [US4] 마법사 페이지 골격 — Stepper(4단계·0-based)+콘텐츠 슬롯+하단 바(취소/이전/다음·생성, step0 이전 disabled), mode(create/edit/clone)별 PolicyDraft 초기화·프리필, 완료·취소 navigate(R-06), 단계별 필수 검증 게이트(FR-022) in `src/pages/AlarmPolicyWizardPage.tsx` (depends on T002)
- [X] T027 [US4] AlarmPolicyPanel에 툴바·다이얼로그·라우팅 배선 후 브라우저 검증(quickstart US4) in `src/features/alarm/components/AlarmPolicyPanel.tsx` (depends on T024~T026)

## Phase 7: US5 — 대상·적용 범위 설정 (P2)

**Goal**: 마법사 1단계 (Figma 24:74640·24:74566)

**Independent Test**: quickstart US5 — 카드 3상태·필수 차단·개별 다중 칩

- [X] T028 [US5] 1단계 구현 — 알람 종류 카드 3장(메트릭 선택 가능·로그 2장 비활성 시각), 정책명 Input, 역할·배포영역·대상 자원 유형 Select, 대상 범위 RadioGroupButton(전체/개별), 개별 시 대상 자원 Select isMulti(X 칩), 설명 Textarea, 필수 오류 표시(R-02f) in `src/features/alarm/components/WizardStepTarget.tsx`
- [X] T029 [US5] 브라우저 검증(quickstart US5) + Figma 24:74640·74566 대조·보정

## Phase 8: US6 — 메트릭·임계 조건·알람 레벨 (P2)

**Goal**: 마법사 2단계 (Figma 24:74178·24:74245)

**Independent Test**: quickstart US6 — 미리보기 빈 상태↔차트 전환·값 유지

- [X] T030 [US6] 2단계 구현 — 유형·메트릭 Select, 미리보기 카드(미선택 빈 상태 문구 / 선택 시 메트릭 제목+기간 Select+LineChart 0~100 PREVIEW_SERIES), 임계값·연산자 Select, 알람 레벨 RadioGroupButton(vertical, 기본 정보), 필수 게이트 in `src/features/alarm/components/WizardStepCondition.tsx`
- [X] T031 [US6] 브라우저 검증(quickstart US6 — 이전/다음 왕복 값 유지 FR-021 포함) + Figma 대조·보정

## Phase 9: US7 — 수신자·채널 설정 (P2)

**Goal**: 마법사 3단계 (Figma 24:74311)

**Independent Test**: quickstart US7 — 트리 펼침·팀/멤버 체크·추가/제거·채널 체크

- [X] T032 [US7] 수신자 선택기 직접 구현(Complexity) — 좌 조직 트리(펼침 화살표+innogrid Checkbox+선택 팀 하이라이트)·우 멤버 체크 목록·중앙 추가/제거 Button·선택된 수신자 Table(체크박스+이름+유형 정렬)·상단 필터/검색/refresh in `src/features/alarm/components/RecipientSelector.tsx`
- [X] T033 [US7] 3단계 배선 — RecipientSelector + 알림 방식 Checkbox Email/SMS(≥1 필수 게이트) in `src/features/alarm/components/WizardStepTransfer.tsx` (depends on T032), 브라우저 검증(quickstart US7)

## Phase 10: US8 — 요약·생성 완료 (P2)

**Goal**: 마법사 4단계 (Figma 24:74463)

**Independent Test**: quickstart US8 — 1~3단계 값 요약 일치·완료 복귀

- [X] T034 [US8] 4단계 구현 — SectionTitle 3섹션(대상 선택/조건 설정/전송 설정) KV + 조건 문구 조합('80 초과 시')·레벨 점 표시·조건 지속 시간 '즉시' 고정·수신자 표, 하단 '생성' 완료 동작 in `src/features/alarm/components/WizardStepSummary.tsx`
- [X] T035 [US8] 브라우저 검증(quickstart US8 — SC-003 요약 누락 없음, 취소 Draft 폐기) + Figma 24:74463 대조·보정

## Phase 11: US9 — 빈 상태·오류·전송 상태 구분 (P3)

**Goal**: 상태 표현 일관 검증 (FR-024)

**Independent Test**: quickstart US9

- [X] T036 [US9] 상태 구분 종합 검증·보정 — 목록 빈 상태(발생 이력·정책·상세 탭), 마법사 필수 오류 표기, 전송 성공/실패/전송중 3색·조직 카운터, 필요 시 fixture 보강 in `src/features/alarm/model/fixtures.ts` 외 해당 컴포넌트

## Phase 12: Polish & Cross-Cutting

- [X] T037 `npm run lint`·`npm run build` 통과 및 수정
- [X] T038 대표 화면 Figma 스크린샷 최종 대조(발생 이력·메시지 상세·정책 목록·마법사 1/3/4단계) 및 차이 보정, research.md 최종 판정 3건(R-02c·R-02g·R-05) 기입
- [X] T039 quickstart.md 전 절차 통합 수행, 콘솔 오류 0·네트워크 요청 0 확인

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1(P1) → US2(P1, US1 테이블 의존) → US3(P1, 발생 이력 탭 재사용으로 US1 의존) → US4 → US5~US8(마법사 골격 T026 의존, 단계 간 순차 권장) → US9 → Polish
- US2는 US1의 AlarmHistoryTable에 확장을 추가하므로 US1 이후. US5~US8은 각 단계 파일이 독립이라 병렬 가능하나 Draft 검증 게이트(T026) 공유.

## Parallel Example: Phase 2

```text
T002 types/alarm.ts ∥ (T003 대기) — 이후 T004 listFilters ∥ T005 공용 컴포넌트 ∥ T006 라우트
```

## Implementation Strategy

MVP = Phase 1~3(US1 발생 이력 조회). 이후 US2·US3로 P1 완성 → 마법사(US4~US8) → 상태 검증(US9) → Polish. 각 Checkpoint에서 quickstart 해당 절 수행.
