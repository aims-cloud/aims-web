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


---

# Phase 2 Tasks: API 연동 (2026-09-08)

**Input**: spec.md FR-028~049, plan.md Phase 2, data-model.md Phase 2, contracts/api-contract.md·api-query-contract.md, api-ui-differences.md(ALARM-API-UI-DIFF-001~041), research.md R-08~R-22, quickstart.md Phase 2

**Prerequisites**: 023-common-api-auth 구현 완료(`src/shared/api`·`src/features/auth`, 커밋 a27cbe3·e41609a). **차단**: 알람 endpoint 13개가 ADMIN 토큰에도 403(DIFF-031) — 코드 task는 진행 가능, 실측·브라우저 검증 task는 백엔드 수정 후에만 완료 처리.

**Tests**: 자동 테스트 요청 없음 — quickstart Phase 2(P2-1~P2-8) + lint/build. **변경 동작 검증은 확인된 테스트 환경·`[TEST]` 접두 정책으로만 수행하고 종료 시 삭제한다. 실제 수신자에게 Email/SMS를 보내지 않으며 발송·재발송 API는 호출하지 않는다(부재).**

**완료 처리 규칙**: API 미지원(Excel·재발송)·미확정(~~DIFF-005~~ 2026-09-29 해소·009·019·022·**045**)·미검증(403) 항목은 체크하지 않는다.

**Organization**: Phase 1 T001~T039(완료) 보존. Phase 2는 T040부터, 사용자 지정 작업 순서 1~11을 Phase 13~23으로 배치하고 관련 User Story(US1~US9)를 표기한다.

## Phase 13: 공통 Client·인증 의존성 및 API 계약 확인 (순서 1)

- [X] T040 023 구현 대조 — `src/shared/api/index.ts`의 `apiClient.get/post/put/delete<T>`(data 반환·ApiError throw)·`getRaw`, `src/features/auth/hooks/useAuth.ts` 존재와 시그니처를 contracts/api-query-contract.md §2 fetch 함수 요구와 대조. `delete`가 `params`를 받는지 확인(`ids` 콤마 문자열) 후 `specs/010-alarm-management/research.md` R-09에 기록
- [ ] T041 권한 재확인(계정 제공 시, 읽기만) — `GET /api/v1/monitoring/alarms/histories?page=1&size=1`·`/policies?page=1&size=1` 호출 status를 `specs/010-alarm-management/contracts/api-contract.md` §1에 갱신. 200이면 표본 키·`occurredAt` 포맷·`sort` 허용 필드·`from/to` 포맷·404/400 형태를 §2·§3·§5에 기록하고 api-ui-differences DIFF-001·003·030·031 갱신. **403 지속 시 미체크**

## Phase 14: DTO·mapper·query key (순서 2 — Foundational)

- [X] T042 [P] 옵션 상수 분리 — Figma 라벨 상수만 `src/features/alarm/model/options.ts` 신규(`LEVEL_FILTER_OPTIONS`, `PERIOD_PRESET_OPTIONS`(today/last7/last30/custom), `OPERATOR_OPTIONS`(초과/이상/미만/이하), `PREVIEW_INTERVAL_OPTIONS`(LAST_10M/LAST_1H), `RESOURCE_TYPE_LABELS`, `HISTORY/POLICY_SEARCH_COLUMN_OPTIONS`). 데이터 fixture는 옮기지 않음 (DIFF-003 주석: 프리셋 재정의 근거)
- [X] T043 [P] 적용 조회 조건 — `AppliedHistoryQuery`·`AppliedPolicyQuery`·`AppliedResourceQuery`, `initialHistoryQuery(today, policyId?)`(오늘~오늘), `rangeFromPreset`, `withHistoryFilter/withHistoryPage/withPolicyFilter/withPolicyPage` in `src/features/alarm/model/alarmQuery.ts` (DIFF-034 주석: 기준 일시 occurredAt)
- [X] T044 [P] ViewModel 개정 — `AlarmHistoryItemViewModel`(transmissions 제거, `ack:{status}`, `occurredAt: Date`, `policyId`), `AlarmAckDetailViewModel` 신설, `TransmissionEntryViewModel.id=deliveryId`, `MessageDetailViewModel`(subject 제거·recipients {targetType,targetId}), `AlarmPolicyListItemViewModel` 신설, `AlarmPolicyViewModel` 상세 전용 필드, `OrgTreeNodeViewModel` 1단·`OrgMemberViewModel.orgId`, `PolicyDraft.sourceCriterion/preserve`, `WizardMode 'create'|'edit'` in `src/features/alarm/types/alarm.ts` (data-model Phase 2)
- [X] T045 DTO + fetch — api-contract §2·§3의 13 endpoint DTO(전 필드 optional, enum은 string) + `fetchHistories·fetchDeliveries·fetchMessageDetail·fetchAcknowledgement·acknowledgeAlarm·fetchPolicies·fetchPolicy·createPolicy·updatePolicy·deletePolicies(ids 콤마)·duplicatePolicy·fetchPolicyResources·fetchPolicyRecipients·fetchRecipientCandidates·fetchMetricCatalog·fetchRoleOptions·fetchDeployZones·fetchNodeTrend`(signal 수용, `apiClient`만 호출) in `src/features/alarm/api/alarmApi.ts` (상단 DIFF-029 주석: 023 재사용, DIFF-031 제한: 403) (depends on T040)
- [X] T046 mapper — `MappingError(field)`, enum 6종 양방향(`mapLevel/toApiLevel`, `mapTransmissionStatus`, `mapRecipientType/toApiRecipientType`, `mapChannel/toApiChannel` — 미지 값 throw), `formatDateTime`(로컬), `serializeRange`(임시 YYYY-MM-DD), `toHistoryParams`(level 1개 배열·''/null 생략·sort), `toPolicyParams`, `mapHistoryItem/mapHistoryPage`, `mapDelivery`(INDIVIDUAL=single·ORGANIZATION=counts, 누락 throw), `mapMessageDetail`(bodyLines split, orgSummary, recipients 축소), `mapAcknowledgement`, `mapPolicyListItem`, `mapPolicyDetail`(channels→'Email + SMS'), `mapResource/mapRecipient`, `mapCandidates`(1단), `mapCatalog`(displayName(unit)), `toCondition`(연산자 4종→GT/GTE/LT/LTE, threshold Number NaN throw), `toRecipients`(동일 쌍 dedupe), `toPolicyRequest(draft, preserve)`(alarmType·durationSeconds 보존, 읽기 전용 미포함), `draftFromDetail(detail, recipients)`(2단계 null + sourceCriterion) in `src/features/alarm/api/alarmMapper.ts` (DIFF 주석 002·006·008·009·013·014·016·019·020·021·023·024·025·033·035·036·038 — 각 1곳) (depends on T043, T044, T045)
- [X] T047 query·mutation 훅 — `alarmKeys` 13종, `useAlarmHistories(q, enabled)`, `useAlarmDeliveries`, `useAlarmMessage`, `useAlarmAcknowledgement(alarmId, enabled)`, `useAlarmPolicies`, `useAlarmPolicy(id)`(enabled /^\d+$/), `useAlarmPolicyResources`, `useAlarmPolicyRecipients`, `useRecipientCandidates`, `useMetricCatalog`, `useRoleOptions`, `useDeployZoneOptions`, `useAcknowledgeAlarm`(onSuccess setQueryData(ack)+invalidate(histories)), `useCreatePolicy/useUpdatePolicy`(invalidate policies+policy(id)), `useDeletePolicies`(invalidate+removeQueries), `useDuplicatePolicy`(invalidate policies), `classifyAlarmError`(404/403/0/그 외). retry: 401·403·404 없음·그 외 1회, mutation retry 없음, signal 전달, placeholderData 없음 in `src/features/alarm/api/alarmQueries.ts` (DIFF-005 주석: 옵션 훅은 존재·매핑 보류, DIFF-017: policyId key, DIFF-030: 오류 분류) (depends on T046)

**Checkpoint**: `npm run build` 통과(페이지는 아직 fixture 사용)

## Phase 15: 발생 이력 조회·검색·필터·정렬·페이지네이션 (순서 3 — US1 P1) 🎯 MVP

**Independent Test**: quickstart P2-1

- [X] T048 [US1] AlarmHistoryTable 서버 모드 — props `items·totalCount·pagination·onPaginationChange·sort·onSortChange·isLoading·isError·errorMessage`, `useClientPagination` 제거, `occurredAt` 컬럼만 enableSorting, `getRowCanExpand = transmissionCount > 0`, `renderSubComponent → <TransmissionSubTable alarmId>` in `src/features/alarm/components/AlarmHistoryTable.tsx` (DIFF-001 주석: 서버 페이징·정렬 기본 필드만) (depends on T047)
- [X] T049 [US1] AlarmHistoryPanel 배선 — `applied` state(`initialHistoryQuery(now, policyId)`), `useAlarmHistories(applied, isValidRange)`, 레벨 Select→`level`, 기간 프리셋 Select→`rangeFromPreset`이 DateField 값 채움→from/to, DateField 직접 변경→preset 'custom', 검색어 Enter→keyword(검색대상 Select '전체' 고정 disabled), 역할·배포영역 Select는 `useRoleOptions/useDeployZoneOptions` 준비되나 DIFF-005 확인 전 `isError`+"-"로 비활성, refresh→initial 재조회, `variant='policy'`일 때 `policyId` 포함, Excel 시각 유지, `items` prop 제거 in `src/features/alarm/components/AlarmHistoryPanel.tsx` (DIFF 주석 003·004·005·012) (depends on T048)
- [X] T050 [US1] AlarmPage에서 `ALARM_HISTORY` prop 제거 in `src/pages/AlarmPage.tsx`; `matchesHistoryFilter` 참조 제거 (depends on T049)
- [ ] T051 [US1] 브라우저 검증 quickstart P2-1 — 초기 요청 파라미터(오늘~오늘·page 1·size 10), `totalElements`=페이징 세트 표시, 레벨→`level=CRITICAL`, 프리셋→from/to, 검색 Enter→keyword, `sort=occurredAt,asc`, page 2, 빠른 변경 시 이전 요청 취소, 새로고침 초기화. 검색 결과 건수가 서버 total과 일치(현재 페이지만 보유). **403 지속 시 미체크**

## Phase 16: 메시지 상세·수신자별 전송 결과 (순서 4 — US2 P1)

**Independent Test**: quickstart P2-2·P2-3

- [X] T052 [P] [US2] TransmissionSubTable — props `{alarmId, onOpenMessage(deliveryId, channel)}`, 내부 `useAlarmDeliveries`, 로딩/오류(권한·서버 구분) 문구, 개인 single·조직 counts 칩 렌더 유지 in `src/features/alarm/components/TransmissionSubTable.tsx` (DIFF-007 주석) (depends on T047)
- [X] T053 [P] [US2] MessageDetailModal — props `{alarmId, deliveryId, channel, onClose}`, 내부 `useAlarmMessage`, 로딩·오류 상태, 제목 헤더 제거·bodyLines 본문, 조직 요약 행, 전송 대상 표 열을 대상 유형·ID로 축소(주소·결과·사유·일시 열 렌더하지 않음 — DIFF-009 미확정), 재발송 버튼 없음(DIFF-041 주석) in `src/features/alarm/components/MessageDetailModal.tsx` (depends on T047)
- [X] T054 [US2] AlarmHistoryPanel의 `openModal` 상태를 `{kind:'message', alarmId, deliveryId, channel}`로 변경하고 `MESSAGE_DETAILS` 조회 제거 in `src/features/alarm/components/AlarmHistoryPanel.tsx` (depends on T052, T053)
- [ ] T055 [US2] 브라우저 검증 quickstart P2-2·P2-3 — 확장 시 deliveries 1건 요청·로딩·칩 2종, `deliveryCount=0` 확장 불가, 이메일/SMS 버튼 → message 요청(channel 파라미터)·본문 줄바꿈·조직 요약, 표 열 축소. **403 지속 시 미체크**

## Phase 17: 알람 확인 Mutation (순서 5 — US2 P1)

**Independent Test**: quickstart P2-4

- [X] T056 [P] [US2] AlarmAckModal — `useAcknowledgeAlarm`, 확인 버튼 `disabled = content.trim()==='' || isPending`, `isLoading`, 성공 시 `onClose`, 실패 시 Modal 유지 + 서버 message(`ApiError.message`) 표시, 완료 표시 없음 in `src/features/alarm/components/AlarmAckModal.tsx` (DIFF-010 주석: 서버 확인 처리, DIFF-032: acknowledge만·해제/종료 없음) (depends on T047)
- [X] T057 [P] [US2] AlarmAckHistoryModal — props `{alarmId, onClose}`, `useAlarmAcknowledgement(alarmId, true)`, 로딩·오류·KV 9항목(`AlarmAckDetailViewModel`) in `src/features/alarm/components/AlarmAckHistoryModal.tsx` (DIFF-011 주석) (depends on T047)
- [X] T058 [US2] 확인 셀 배선 — `ack.status` 분기 유지(unacked→AlarmAckModal, acked→AlarmAckHistoryModal), 성공 후 목록 invalidate로 셀 갱신 확인 in `src/features/alarm/components/AlarmHistoryTable.tsx`·`AlarmHistoryPanel.tsx` (depends on T056, T057)
- [ ] T059 [US2] 브라우저 검증 quickstart P2-4(테스트 환경·테스트 알람) — 빈 내용 비활성, 확인 1회 요청(더블클릭 1건), 성공 후 목록 재조회·'확인' 버튼 전환, 내역 Modal 조회, 실패(네트워크 차단) 시 Modal 유지·목록 미변경. 해제/종료 UI가 없음 확인. **403 지속 시 미체크**

## Phase 18: 정책 목록·상세·정책별 발생 이력 (순서 6 — US3 P1)

**Independent Test**: quickstart P2-5

- [X] T060 [P] [US3] AlarmPolicyTable 서버 모드 — `AlarmPolicyListItemViewModel[]`, 컬럼 7개(알림 방식 제거), `createdAt`만 정렬, `useClientPagination` 제거, controlled pagination, 로딩·오류 in `src/features/alarm/components/AlarmPolicyTable.tsx` (DIFF-013 주석) (depends on T047)
- [X] T061 [P] [US3] PolicyTargetTable — props `{policyId, paginated}`, `useAlarmPolicyResources(policyId, q)`(keyword·page), `name`만 정렬, 로딩·오류 in `src/features/alarm/components/PolicyTargetTable.tsx` (DIFF-015 주석) (depends on T047)
- [X] T062 [US3] PolicyBottomPanel — props `{policyId, onClickDetail}`, `useAlarmPolicy` KV(알림 방식=channels 조합), 탭별: 대상 자원 `PolicyTargetTable policyId`, 전송 대상 `useAlarmPolicyRecipients`→`PolicyRecipientTable`, 발생 이력 `AlarmHistoryPanel variant='policy' policyId`, 로딩·오류 in `src/features/alarm/components/PolicyBottomPanel.tsx` (DIFF-014 주석) (depends on T060, T061, T049)
- [X] T063 [US3] AlarmPolicyPanel 배선 — `applied` state + `useAlarmPolicies`, 툴바 역할·배포영역(DIFF-005 비활성)·검색대상 disabled·keyword, 선택 1건 → `PolicyBottomPanel policyId`, refresh 초기화, `ALARM_POLICIES/ALARM_HISTORY/matchesPolicyFilter` 제거 in `src/features/alarm/components/AlarmPolicyPanel.tsx`·`AlarmPolicyToolbar.tsx` (DIFF-004 주석은 Toolbar 1곳) (depends on T062)
- [X] T064 [US3] 상세 페이지 — `policyId` 정수 검증(비정수→Not Found), `useAlarmPolicy`: pending→로딩 문구 / 404→미존재 / 403→권한 / 그 외→오류 / success→상세 카드 KV + 탭(대상 자원·전송 대상·발생 이력 각 query), `ALARM_*` fixture 제거 in `src/pages/AlarmPolicyDetailPage.tsx` (depends on T061, T049)
- [ ] T065 [US3] 브라우저 검증 quickstart P2-5 — 목록 요청·7컬럼, 패널 상세·탭별 요청(`policyId` 이력), 상세 보기 이동·URL 직접 접근·새로고침 동일 화면, `/policy/abc`·미존재·권한 분기. **403 지속 시 미체크**

## Phase 19: 마법사 대상·메트릭·수신자 API 연결 (순서 7 — US5·US6·US7 P2)

**Independent Test**: quickstart P2-6 1~3

- [X] T066 [P] [US5] WizardStepTarget — 역할·배포영역 Select `useRoleOptions/useDeployZoneOptions`(DIFF-005 확인 전 `isError` 비활성·문구), 자원 유형 라벨 `RESOURCE_TYPE_LABELS`, 개별 대상 다중 Select **비활성 + 안내**(DIFF-019 확인 전, ALL만 제출), `resourceType` 변경 시 `onPatch({metricType:null, metric:null, threshold:null, operator:null, targetIds:[]})` + `notice` 콜백, `TARGET_OPTIONS/WIZARD_*` fixture 제거 in `src/features/alarm/components/WizardStepTarget.tsx` (DIFF-019·035 주석) (depends on T047, T042)
- [X] T067 [P] [US6] WizardStepCondition — `useMetricCatalog(draft.resourceType)` → 유형 Select(metricType)·메트릭 Select(displayName(unit)), 로딩 disabled·오류 `isError`, `metricType` 변경 시 `metric` 초기화, 임계값 옆 단위 라벨, 연산자 4종(`OPERATOR_OPTIONS`), 미리보기: 기간 옵션 LAST_10M/LAST_1H·DIFF-022 확인 전 "대상 자원을 선택하면 미리보기가 표시됩니다" 안내(trend 미호출), 편집 시 `sourceCriterion` 참고 문구, 상위 변경 안내 문구 표시, `METRIC_*`·`PREVIEW_SERIES` fixture 제거 in `src/features/alarm/components/WizardStepCondition.tsx` (DIFF-020·021·022·036 주석) (depends on T047, T042)
- [X] T068 [P] [US7] RecipientSelector — `useRecipientCandidates(keyword)` 1단 트리(조직 노드 + 멤버 Checkbox), 로딩·오류, 선택 결과 `{id, name, type}`(조직=orgId/organization, 개인=userId/person), 동일 항목 중복 추가 방지, `ORG_TREE/ORG_MEMBERS` 제거 in `src/features/alarm/components/RecipientSelector.tsx` (DIFF-023·038 주석) (depends on T047)
- [X] T069 [US8] WizardStepSummary — 라벨을 카탈로그 응답·`options.ts`에서 조회(`METRIC_*` fixture 제거), 단위 표시, 조건 지속 시간 '즉시'(preserve.durationSeconds가 0이 아니면 초 표시) in `src/features/alarm/components/WizardStepSummary.tsx` (depends on T067)
- [ ] T070 [US5] 브라우저 검증 quickstart P2-6 1~3 — 카탈로그 요청·옵션 라벨(단위), 자원 유형 변경 후 조건 초기화·안내, 수신자 후보 1단 트리·중복 방지, 채널 ≥1 게이트, 역할·배포영역·개별 대상 비활성 문구. **403 지속 시 미체크**

## Phase 20: 정책 생성·편집·복제·삭제 (순서 8 — US4·US8 P2)

**Independent Test**: quickstart P2-6 4, P2-7

- [X] T071 [US8] 마법사 저장 — `mode 'create'|'edit'`, 4단계 '생성/저장' → `useCreatePolicy`/`useUpdatePolicy`(`toPolicyRequest(draft, preserve)`), `isPending` 중 버튼 disabled, 성공 → invalidate 후 `/observability/alarm`, 실패 → 단계·draft 유지 + 하단 바 위 서버 message(`role=alert`), 필드 오류 매핑은 하지 않음(DIFF-028) in `src/pages/AlarmPolicyWizardPage.tsx` (DIFF-018·028·037 주석) (depends on T066, T067, T068, T069)
- [X] T072 [US4] 편집 프리필 — `useAlarmPolicy(policyId)` + `useAlarmPolicyRecipients` + (`targetScope INDIVIDUAL`이면 `fetchPolicyResources` size 100 전량 순회, 부분 실패 시 편집 진입 오류) → `draftFromDetail` → draft·`preserve{alarmType, durationSeconds, targetResourceIds}`, 2단계 `sourceCriterion` 참고·재입력 필수, 로딩 중 마법사 대신 로딩 문구, `ALARM_POLICIES`·`draftFromPolicy` 문자열 파싱 제거 in `src/pages/AlarmPolicyWizardPage.tsx` (DIFF-025 주석) (depends on T071)
- [X] T073 [US4] 복제 — AlarmPolicyPanel '복제' → `useDuplicatePolicy(policyId)` → 성공 시 `navigate(policy/:newId/edit?from=duplicate)`, 실패 시 오류 문구; 마법사 취소 시 `from=duplicate`면 `useDeletePolicies([newId])` 후 복귀(삭제 실패 → "복제된 정책이 남아 있습니다. 목록에서 삭제해주세요" 안내 후 복귀). `onNavigateClone` 제거, `src/app/router.tsx`의 `policy/:policyId/clone` 라우트·`AlarmPage` clone navigate 제거 in `src/features/alarm/components/AlarmPolicyPanel.tsx`·`src/pages/AlarmPolicyWizardPage.tsx`·`src/app/router.tsx`·`src/pages/AlarmPage.tsx` (DIFF-026 주석: 복제 API 즉시 생성, 요청 body 없음) (depends on T072)
- [X] T074 [US4] 삭제 — PolicyDeleteDialog props `{target, isPending, errorMessage, onConfirm, onClose}`, AlarmPolicyPanel `useDeletePolicies([id])` 확정 → 성공 시 목록 invalidate·선택 해제·닫힘, 실패 시 다이얼로그 내 오류 in `src/features/alarm/components/PolicyDeleteDialog.tsx`·`AlarmPolicyPanel.tsx` (DIFF-027·040 주석) (depends on T063)
- [ ] T075 [US4] 브라우저 검증 quickstart P2-6 4·P2-7(테스트 환경·`[TEST]` 정책) — 생성 POST body(alarmType METRIC·targetScope ALL·operator GT 등·threshold 숫자·durationSeconds 0·recipients 쌍), 성공 복귀·목록 반영; 편집 진입 프리필(1·3단계)·2단계 재입력 필수·PUT body에 alarmType·durationSeconds 보존·기존 설정 유실 없음; 복제 duplicate → edit 이동(요청 body 없음 = 원본 ID·생성자 미전송) → 취소 시 DELETE; 삭제 흐름; 저장 실패 시 단계·입력 유지. 종료 시 `[TEST]` 정책 삭제. **403 지속 시 미체크**

## Phase 21: API 기준 폼 검증·오류 표시·cache 갱신 (순서 9 — US9)

- [X] T076 [US9] 마법사 검증 정합 — `isStepValid`를 `toPolicyRequest` 변환 가능 여부와 일치(임계값 Number 실패·연산자 미매핑·채널 0개·개별 범위인데 대상 없음 → 진행 차단·errMessage), Figma 외 규칙 추가 없음 in `src/pages/AlarmPolicyWizardPage.tsx`·`src/features/alarm/api/alarmMapper.ts` (DIFF-039 주석: 채널 ≥1만 클라이언트)
- [X] T077 [US9] 오류·빈 상태 통일 — 목록 3종(이력·정책·대상 자원) `isError`+문구(권한/서버 구분), 빈 결과 "검색 결과가 없습니다."(초기 기간 존재로 데이터 없음 문구 제거), Modal·패널·상세 페이지 로딩/404/403/서버 분기 `classifyAlarmError` 재사용, 어떤 실패도 빈 목록·성공으로 위장하지 않음 코드 리뷰 in `src/features/alarm/components/*`·`src/pages/Alarm*`
- [X] T078 [US9] cache 갱신 규칙 확인 — 확인 성공→histories invalidate·ack setQueryData, 정책 생성/편집→policies·policy(id) invalidate, 삭제→policies invalidate·policy(id) removeQueries, 복제→policies invalidate. 정책 발생 이력 key(`policyId`)가 목록 key와 분리됨 확인 in `src/features/alarm/api/alarmQueries.ts`

## Phase 22: Figma/API 차이 주석 및 문서 갱신 (순서 10)

- [X] T079 DIFF 주석 전수 점검 — `grep -rn "ALARM-API-UI-DIFF-" src/features/alarm src/pages/Alarm* src/app/router.tsx` 결과가 plan.md Phase 2 위치표와 일치(각 ID 1곳, 4줄 형식: 화면/Swagger/처리/제한, 단순 TODO·반복 없음, 인증정보·로그 본문 없음)
- [X] T080 fixture·클라이언트 필터 삭제 — `src/features/alarm/model/fixtures.ts`·`model/listFilters.ts` 삭제, `ALARM_HISTORY|ALARM_POLICIES|MESSAGE_DETAILS|ORG_TREE|ORG_MEMBERS|TARGET_OPTIONS|METRIC_OPTIONS|METRIC_TYPE_OPTIONS|THRESHOLD_OPTIONS|PREVIEW_SERIES|matchesHistoryFilter|matchesPolicyFilter` 참조 0건. fallback 경로 없음 (depends on T050, T054, T063, T064, T066~T069, T072)
- [X] T081 문서 동기화 — 구현 중 확정된 함수명·파일 경로를 `specs/010-alarm-management/api-ui-differences.md` "관련 코드 위치"와 `contracts/api-query-contract.md`에 반영, 실측 결과(T041)가 있으면 api-contract.md "미기재" 갱신. Phase 1 FR·T001~T039 무수정

## Phase 23: 주요 흐름 검증·build·lint·UI 회귀 (순서 11)

- [X] T082 [US2] 확인 vs 해제/종료 — UI 어디에도 해제·종료·해결 동작이 없고 확인은 `acknowledge` 1종·단방향임을 코드·화면으로 확인(DIFF-032)
- [ ] T083 [US1] enum·시간대·단위 매핑 — 미지 `level/status/targetType/channel` 값이 오류 상태로 표시되고 성공·정상으로 변환되지 않음(개발 중 응답 가공), `occurredAt` 로컬 표시, 임계값 옆 카탈로그 단위 표시. **실측 불가 시 미체크**
- [ ] T084 [US1] 검색·필터와 서버 total 일치 — 페이징 세트 전체 건수=`totalElements`, 현재 페이지 데이터만 표시(클라이언트 재필터 없음). **403 지속 시 미체크**
- [ ] T085 [US3] 정책 상세 URL 직접 접근·새로고침·비정수·미존재·권한 분기. **403 지속 시 미체크**
- [ ] T086 [US4] 편집 저장 기존 설정 유실 없음 — PUT body에 `alarmType`·`durationSeconds`·INDIVIDUAL 대상 목록 보존, 복제 요청에 원본 ID·생성자·생성 일시 미포함(duplicate body 없음). **403 지속 시 미체크**
- [X] T087 [US5] 상위 선택 변경 시 하위 값 정리 — 자원 유형 변경 → 조건·대상 초기화 + 안내, 유형 변경 → 메트릭 초기화. fixture 없이 코드 경로로 확인 가능
- [X] T088 [US8] 저장 실패 시 마법사 입력·단계 유지, 서버 message 표시, 완료 이동 없음(네트워크 차단으로 재현)
- [X] T089 `npm run lint` 0오류·`npm run build` 성공, 콘솔 오류 0, `grep -rn "fetch(\|axios" src/features/alarm` 0건, `clone` 라우트 부재
- [ ] T090 UI 회귀 — 발생 이력·확장 행·Modal 3종·정책 목록·패널·상세·마법사 4단계를 Figma(10:22537·10:24847·10:31004·10:35625·24:74xxx)와 대조. 의도된 차이(정렬 아이콘 축소·검색대상 비활성·정책 컬럼 7개·메시지 표 열 축소·미리보기 안내·개별 대상 비활성)만 존재하고 그 외 레이아웃 무변화

## Phase 2 진행 상태 (2026-09-08)

- 코드 구현 완료(lint 0·build 성공): T040·T042~T050·T052~T054·T056~T058·T060~T064·T066~T069·T071~T074·T076~T082·T087~T089. fixtures.ts·listFilters.ts 삭제, clone 라우트 제거, DIFF 주석 41개 ID 코드 존재.
- **미완(차단)**: T041 실측, 브라우저 검증 T051·T055·T059·T065·T070·T075·T083~T086·T090 — 알람 endpoint 13개가 ADMIN 토큰에도 403(DIFF-031). 현재 화면은 목록·패널·Modal 모두 "조회할 권한이 없습니다" 오류 상태로 표시된다. 백엔드 수정 후 quickstart P2-1~P2-8 수행.
- **미확정으로 비활성 구현**: 역할·배포영역 Select(DIFF-005), 개별 대상 자원 Select(DIFF-019), 미리보기 차트(DIFF-022), 메시지 수신자 상세 열(DIFF-009). 역할·배포영역 필수 조건 때문에 **신규 정책 생성은 DIFF-005 확인 전까지 제출 불가**(편집은 서버 값 보존으로 가능).

## Phase 3 Tasks: 역할·배포영역 옵션 연동 (2026-09-29)

**Input**: plan.md Phase 3, spec.md FR-050~053(+FR-035a·037·042a 개정), contracts/api-contract.md §8, contracts/api-query-contract.md §6·6.6·6.7, api-ui-differences.md §G(DIFF-043~051), research.md R-23a~e, data-model.md 2026-09-29 절, quickstart.md P2-9

**Organization**: Phase 1(T001~T039)·Phase 2(T040~T090) 보존. Phase 3는 T091부터, Phase 24~32에 배치한다. 사용자 지정 작업 영역 1~8을 Phase 24·25(기반) → 26·27·28(US1·US3·US5/US4) → 29·30(교차) → 31·32(검증)로 나눈다.

**Tests**: 사용자가 필수 테스트 9종을 요청했다. 프로젝트에 테스트 러너가 없고(`package.json` scripts: dev·build·lint·preview, 테스트 파일 0건) 헌법 III에 따라 패키지 추가는 승인이 필요하므로 **T113에서 러너 도입 승인을 먼저 받는다**. 승인 시 Phase 31 단위 테스트를 작성하고, 미승인 시 같은 9종을 Phase 32 브라우저 검증(P2-9 1~11)으로만 확인하고 T114~T122는 "대체 검증"으로 기록한다. 어느 경우에도 항목을 빠뜨리지 않는다.

**차단**: DIFF-031(403) 미해소 + 이 세션 ADMIN 계정 미보유 → T095 실측·Phase 32는 백엔드 수정·계정 확보 후. 코드 task는 진행 가능. DIFF-045(배포영역 필수 여부)는 사용자 결정 전 Figma 필수(권고안)로 구현하고 T104에서 반영.

---

## Phase 24: API 계약·옵션 모델 (작업 1 — Foundational)

**Goal**: 2026-09-29 계약을 DTO·mapper·조회 조건·타입에 반영한다. 이 Phase 없이는 어떤 Select도 연결할 수 없다.

- [X] T091 [P] DTO·fetch — `AlarmRoleCandidateResponse { roleName?, name?, areaCount? }`·`AlarmAreaCandidateResponse { roleName?, areaId?, areaKind?, name? }` 추가, `fetchRoleCandidates(signal?)`(`GET /api/v1/monitoring/alarms/policies/role-candidates`)·`fetchAreaCandidates(roleName: string | null, signal?)`(`.../area-candidates`, null이면 `roleName` 파라미터 생략) 추가, `fetchRoleOptions`·`fetchDeployZones`·`RoleListItemResponse` 삭제, `AlarmPolicyRequest.roleId·deploymentId → roleName·areaId`, `AlarmPolicyDetailResponse.roleId·deploymentId → roleName·areaId·areaKind` + 신규 optional 필드(`targetResourceIds·metricType·metric·operator·threshold·recipients·enabled`) 선언만, 상단 DIFF-031 문구에 "옵션 2종 포함 17 operation" 반영 in `src/features/alarm/api/alarmApi.ts` (DIFF-043·044·046·047 주석)
- [X] T092 [P] 조회 조건 — `AppliedHistoryQuery`·`AppliedPolicyQuery`에 `roleName: string | null`·`areaId: string | null` 추가(초기 null), `initialHistoryQuery`/`initialPolicyQuery` null 초기화, `withHistoryFilter`/`withPolicyFilter` patch 키에 `roleName`·`areaId` 추가하고 `roleName` patch 시 `areaId: null` 강제(page 1 유지); 불변식: `scope !== null`이면 두 함수가 `roleName`·`areaId` patch를 무시하고 두 필드를 null로 유지(스코프 모드에서 필터 파라미터가 실릴 경로 차단) in `src/features/alarm/model/alarmQuery.ts` (DIFF-048 주석)
- [X] T093 [P] 타입 — `AlarmPolicyViewModel.roleId·deploymentId → areaId`(`role`·`deployZone` 표시 필드 유지), `PolicyDraft.role/deployZone` 주석을 "API roleName / areaId 값"으로 갱신 in `src/features/alarm/types/alarm.ts`
- [X] T094 mapper — `mapRoleOptions(dto[]): OptionItem[]`(value `roleName`, label `name ?? roleName`, `roleName` 누락 `MappingError('roleName')`)·`mapAreaOptions(dto[])`(value `areaId`, label `name ?? areaId`, 누락 `MappingError('areaId')`), 두 함수 공통 **라벨 중복 시 해당 항목만 `label (value)` 접미**(R-23a), `toHistoryParams`/`toPolicyParams`를 `scope ?? { roleName, areaId }` 순으로 직렬화(null 생략, 둘 동시 금지), `toPolicyRequest`를 `roleName: draft.role`·`areaId: draft.deployZone`로, `mapPolicyDetail`을 `role=roleName`·`deployZone=areaId`·`areaId`로, `draftFromDetail`을 `role = roleName || null`·`deployZone = areaId || null`로 in `src/features/alarm/api/alarmMapper.ts` (depends on T091·T092·T093)
- [ ] T095 계약 실측(사용자 ADMIN 계정 필요, 값·토큰 미기록) — `role-candidates`·`area-candidates`(roleName 있음/없음/토큰에 없는 역할)·`POST /policies` 최소 body(`[TEST]` 접두, 수신자 없음 → 400 예상)로 `name` null 여부·404 조건·400 message 형태 확인, 결과를 `contracts/api-contract.md` §8.1에 "실측" 열로 추가. **403 지속 시 미체크**

**Checkpoint**: `npm run build` 통과(컴포넌트는 아직 옵션을 쓰지 않음)

---

## Phase 25: 공통 조회 로직 (작업 2 — Foundational)

**Goal**: 필터 3곳·마법사가 공유하는 옵션 훅과 상태 파생을 한 곳에 둔다.

- [X] T096 query key·훅 — `alarmKeys.roleOptions` 유지, `alarmKeys.areaOptions(roleName: string | null) => ['alarms','options','areas', roleName]` 추가, `deployZoneOptions` 삭제, `useRoleOptions(enabled = true)`(queryFn `fetchRoleCandidates` + `select: mapRoleOptions`, `staleTime: 5 * 60_000`, `retry: shouldRetry`, `enabled` 해제)·`useAreaOptions(roleName, enabled = true)`(`fetchAreaCandidates(roleName)` + `select: mapAreaOptions`, 동일 옵션), `placeholderData` 미사용, `useDeployZoneOptions` 삭제, DIFF-005 주석 블록을 DIFF-043·044·049 주석으로 교체 in `src/features/alarm/api/alarmQueries.ts` (depends on T091·T094)
- [X] T097 옵션 Select 상태 파생 — `toOptionSelectState(result: UseQueryResult<OptionItem[]>): { isLoading; isError; description?: string; placeholder: string }` — pending→`isLoading`, success·0건→`options=[]`만 전달(placeholder 미지정, 컴포넌트 기본 없음 문구), error→`isError` + `description = alarmErrorMessage(error)`(forbidden은 기존 "조회할 권한이 없습니다."), 성공·비어있지 않음→placeholder '전체'(필터) / "선택해주세요."(마법사, 인자로 구분) in `src/features/alarm/api/alarmQueries.ts` (depends on T096) — 컴포넌트 3곳이 공유(§6.6)

**Checkpoint**: 훅·파생 함수가 export되고 build 통과

---

## Phase 26: 발생 이력 목록 필터 연결 (작업 3 — US1 P1) 🎯 MVP

**Goal**: 발생 이력 탭 역할·배포영역 Select를 활성화하고 선택값을 `roleName`·`areaId` 파라미터로 보낸다.

**Independent Test**: quickstart P2-9 1·2·8·11 — 옵션 로드, 역할→배포영역 재조회·초기화·page 1, 요청 파라미터, 상태 4종

- [X] T098 [US1] AlarmHistoryPanel — `variant==='full' && !scope`일 때 역할 Select = `useRoleOptions()` + `toOptionSelectState`, value = 옵션에서 `applied.roleName` 일치 항목(`options.find(...) ?? null` — undefined 전달 시 innogrid-ui가 '삭제된 선택값' 오류 상태를 표시하므로 항상 null 폴백), `onChange → applyFilter({ roleName: opt?.value ?? null, areaId: null })`; 배포영역 Select = `useAreaOptions(applied.roleName)`, value = `applied.areaId` 일치 항목(`?? null`), `onChange → applyFilter({ areaId: opt?.value ?? null })`; '전체'는 value null(sentinel 옵션 금지); 역할 옵션이 `isSuccess`이고 `applied.roleName`이 옵션에 없을 때만 `applyFilter({ roleName: null, areaId: null })`(options 배열 참조가 바뀐 시점에 1회, `useEffect` 의존성 `[options, applied.roleName]`), 배포영역도 `isSuccess`일 때만 `areaId` null, 로딩·오류 상태에서는 판정하지 않음; refresh는 T109 ① 참조; refresh(`initialHistoryQuery`)로 둘 다 null; `options={[]} value={null} isError isDisabled placeholder="-"` 고정과 DIFF-005 주석 제거 in `src/features/alarm/components/AlarmHistoryPanel.tsx` (depends on T092·T096·T097)

---

## Phase 27: 정책 목록 필터 연결 (작업 3 — US3 P1)

**Goal**: 정책 탭 툴바 Select를 같은 훅으로 연결한다(선택 상태는 `AlarmPolicyPanel.applied`).

**Independent Test**: quickstart P2-9 3 — 정책 목록 요청 `roleName`·`areaId`, 탐색기 스코프 모드에서 Select 숨김·파라미터 부재

- [X] T099 [P] [US3] AlarmPolicyToolbar — props에 `roleOptions/areaOptions`(각 `{ options, state }`), `roleValue/areaValue`(string | null), `onRoleChange/onAreaChange` 추가, Select 2개를 `toOptionSelectState` 결과로 렌더('전체' = value null), 파일 상단 "옵션 키 미확정" 주석과 고정 비활성 제거(`hideScopeFilters` 유지) in `src/features/alarm/components/AlarmPolicyToolbar.tsx` (depends on T097)
- [X] T100 [US3] AlarmPolicyPanel — `useRoleOptions()`·`useAreaOptions(applied.roleName)` 호출, Toolbar에 옵션·값·핸들러 전달(`withPolicyFilter({ roleName, areaId: null })` / `({ areaId })`), 옵션 밖 선택값 → `isSuccess`일 때만 null 복귀(T098과 동일 조건), Toolbar에 넘기는 value는 `find ?? null`, refresh로 초기화, scope 모드에서는 훅 `enabled=false` in `src/features/alarm/components/AlarmPolicyPanel.tsx` (depends on T099)

---

## Phase 28: 정책 생성·수정·복제 연결 (작업 4·5 — US5 P2, US4 회귀)

**Goal**: 마법사 1단계에서 역할·배포영역을 선택해 `roleName`·`areaId` payload로 제출하고, 편집·복제 프리필이 새 키로 동작한다. 대상 자원 조회는 서버 `ALL` 해석에 맡기며 개별 후보 API는 부재(DIFF-050).

**Independent Test**: quickstart P2-9 4·5·7·11 + P2-6 4·P2-7 재수행(수정·복제 회귀)

- [X] T101 [US5] WizardStepTarget — 역할 Select = `useRoleOptions()` + `toOptionSelectState(…, 'wizard')`, value = `draft.role` 일치 옵션(`find ?? null`; 없으면 편집 보존값 `{ value: draft.role, label: roleLabel ?? draft.role }`), 역할 옵션 로드 성공 후 `draft.role`이 옵션에 없으면 상단 `notice` "현재 계정 권한에 없는 역할입니다. 역할을 다시 선택해주세요." + 다음 차단(값은 비우지 않음 — 계약 §8.2 roleName은 토큰 역할이어야 400), `onChange → onPatch({ role, deployZone: null, targetIds: [] })`; 배포영역 Select = `useAreaOptions(draft.role, draft.role !== null)`, 역할 null이면 `isDisabled` + placeholder "역할을 먼저 선택해주세요.", value 동일 규칙(`?? null`, 옵션에 없는 서버 areaId는 표시·보존 전송), `onChange → onPatch({ deployZone, targetIds: [] })`; '전체' 옵션 없음(DIFF-045 권고안); `showErrors && null`이면 `variant='err'`+`errMessage`(조회 실패 `isError`와 별개); 역할 옵션 조회 실패 시 상단 `notice` "역할 옵션을 불러오지 못해 정책을 생성할 수 없습니다." + 다음 진행 차단; 헤더 주석 DIFF-005 문구 삭제·DIFF-019에 "resourceType node|vm|gpu 확정, 후보 API 부재" 반영 in `src/features/alarm/components/WizardStepTarget.tsx` (depends on T096·T097)
- [X] T102 [US5] 라벨 전달 — `WizardStepSummary`의 `roleLabel/deployZoneLabel`을 옵션 캐시(`useRoleOptions`·`useAreaOptions(draft.role)`) value 일치 항목 label 우선·없으면 값으로, `AlarmPolicyWizardPage`는 상세 `role/deployZone` 표시값을 fallback 라벨로만 전달 in `src/features/alarm/components/WizardStepSummary.tsx`·`src/pages/observability/AlarmPolicyWizardPage.tsx` (depends on T101)
- [X] T103 [US4] 편집·복제 회귀(코드 경로) — `draftFromDetail(detail)`이 `roleName/areaId`를 읽어 `draft.role/deployZone`을 채우고 `toPolicyRequest`가 같은 값을 `roleName/areaId`로 되돌리는 왕복 확인; 역할·영역이 바뀌지 않은 편집은 `preserve.targetResourceIds`·`alarmType`·`durationSeconds` 보존, 바뀐 편집은 `targetResourceIds` 미보존(서버 400 방지) — `AlarmPolicyWizardPage` `preserve` 구성 로직 수정; 복제→편집 진입(`?from=duplicate`)·취소 삭제 흐름 무변경 확인 in `src/pages/observability/AlarmPolicyWizardPage.tsx`·`src/features/alarm/api/alarmMapper.ts` (depends on T094·T101)
- [ ] T104 [US5] DIFF-045 사용자 결정 반영 — 필수 유지면 변경 없음(체크만), '전체' 허용이면 마법사 배포영역 Select에 value null 옵션 표시·`toPolicyRequest` deployZone 검증 완화·`areaId` 생략 전송; spec FR-052·api-ui-differences DIFF-045 상태 갱신 (사용자 결정 종속)

---

## Phase 29: 종속 선택 초기화 (작업 5 — 교차)

**Goal**: 상위 선택 변경 시 하위 선택이 남지 않고, 응답 역전이 화면에 드러나지 않는다.

- [X] T105 [P] 필터 종속 규칙 확인 — T092의 `withHistoryFilter/withPolicyFilter({ roleName })`가 `areaId: null`·`page: 1`을 강제하는지, `roleName` 미변경 `areaId` patch는 `roleName` 유지하는지 코드 경로로 확인하고 부족분 수정 in `src/features/alarm/model/alarmQuery.ts` (depends on T092)
- [X] T106 [P] 마법사 종속 규칙 확인 — 역할 변경 `onPatch({ role, deployZone: null, targetIds: [] })`, 영역 변경 `onPatch({ deployZone, targetIds: [] })`, `resourceType` 변경 기존 초기화 유지, 편집 `preserve.targetResourceIds`는 역할·영역 동일할 때만 사용(T103) in `src/features/alarm/components/WizardStepTarget.tsx`·`src/pages/observability/AlarmPolicyWizardPage.tsx` (depends on T101·T103)
- [X] T107 응답 역전 방지 확인 — `useAreaOptions` key에 `roleName` 포함(T096), `placeholderData`·`keepPreviousData` 미사용, `fetchAreaCandidates`가 `signal`을 `apiClient.get`에 전달함을 코드로 확인(수동 시퀀스 가드 미도입 — R-23b) in `src/features/alarm/api/alarmQueries.ts`·`alarmApi.ts` (depends on T096)

---

## Phase 30: 상태 표현·Mock/미지원 분기 제거 (작업 6·7 — 교차)

**Goal**: 로딩·빈 결과·오류·권한을 구분하고, 옛 미지원 처리를 남기지 않는다.

- [X] T108 상태 표현 일관 — 3곳 Select가 `toOptionSelectState`만으로 상태를 표현(직접 `isError` 고정 없음), 옵션 오류가 목록 조회를 막지 않음(`useAlarmHistories/useAlarmPolicies` enabled 무관), 옵션 query 성공·실패에 토스트 없음(`meta.toast` 미부여), 3곳 Select `value` 인자가 undefined가 될 경로 없음(`?? null`) 확인 in `src/features/alarm/components/AlarmHistoryPanel.tsx`·`AlarmPolicyToolbar.tsx`·`WizardStepTarget.tsx`·`src/features/alarm/api/alarmQueries.ts` (depends on T098·T100·T101)
- [X] T109 재시도 정책 — 옵션 훅 `retry: shouldRetry`(403·404·MappingError 재시도 없음, 네트워크·5xx 기존 횟수) 적용 확인; 재조회 경로 2가지: ① 패널 refresh 시 `invalidateQueries({ queryKey: ['alarms','options'] })`, ② `useAreaOptions`가 `forbidden`/`not-found`로 실패하면 역할 옵션 key를 1회 invalidate(회수된 역할 옵션 제거 목적, 재실패 시 그대로 오류 표시·무한 반복 금지) in `src/features/alarm/api/alarmQueries.ts`·`AlarmHistoryPanel.tsx`·`AlarmPolicyPanel.tsx` (depends on T096)
- [X] T110 [P] 미지원 분기·주석 제거 — `grep -rn "DIFF-005\|deploy-zones\|deployZoneOptions\|fetchRoleOptions\|roleId\|deploymentId\|placeholder=\"-\"" src/features/alarm src/pages/observability` 0건(DIFF-006·013·014 등 이력 주석의 `deploymentId` 언급은 "→ areaId(2026-09-29)"로 갱신), Mock 옵션 부재 확인(`model/options.ts`에 역할·영역 상수 없음) (depends on T098·T100·T101)
- [X] T111 [P] DIFF 주석 배치 — 043·044·049(`alarmQueries.ts`), 045·046(`alarmMapper.ts toPolicyRequest`), 047(`alarmMapper.ts mapPolicyDetail`), 048(`model/alarmQuery.ts`), 050(`WizardStepTarget.tsx`) 각 1곳, 4줄 형식(화면/Swagger/처리/제한); `plan.md` 차이 주석 위치표와 일치 (depends on T110)
- [X] T112 [P] 문서 동기화 — `data-model.md`(ViewModel `areaId`)·`contracts/api-query-contract.md` §6(구현과 시그니처 일치)·`api-ui-differences.md` G-2 "관련 코드 위치" 실제 경로 in `specs/010-alarm-management/` (depends on T111)

---

## Phase 31: 테스트 (작업 8 — 사용자 요청 필수 9종)

**Goal**: 순수 함수(mapper·alarmQuery)와 훅 동작을 자동 검증한다. **T113 승인 전에는 T114~T122를 작성하지 않는다.**

- [X] T113 테스트 러너 결정(2026-09-29: **새 패키지 없이 Node 24 내장 러너 채택** — `npm test` = `node --test "tests/**/*.test.ts"`, 타입 스트리핑으로 `tests/alarm/*.test.ts`가 순수 모듈을 `.ts` 확장자 import. vitest 미도입. 훅 테스트(T118·T120)는 확장자 없는 import 체인 때문에 내장 러너로 불가 → 코드 확인 + P2-9 대체 검증) — 사용자에게 `vitest`(+`@testing-library/react`, `jsdom`; 훅 테스트용) devDependency 추가 승인 요청. 근거: 러너·테스트 파일 부재, 헌법 III. 승인 시 `package.json` scripts에 `"test": "vitest run"` 추가, `vite.config.ts` test 설정(environment jsdom, include `src/**/*.test.ts(x)`); 미승인 시 T114~T122는 "P2-9로 대체 검증"으로 표기하고 Phase 32에서 수행 (사용자 결정 종속)
- [X] T114 [P] label↔value 매핑 — `mapRoleOptions`가 `{roleName:'r1',name:'운영'}`→`{value:'r1',label:'운영'}`, `name` 없으면 label=roleName, `roleName` 없으면 `MappingError`; `mapAreaOptions` 동일(areaId, name); `toHistoryParams({roleName:'r1', areaId:'TB:ns1'})`가 정확히 그 문자열을 `roleName`·`areaId`로 직렬화(라벨 미사용) in `src/features/alarm/api/alarmMapper.test.ts` (depends on T113·T094)
- [X] T115 [P] 전체·미선택·필수 — `toHistoryParams/toPolicyParams`에서 `roleName:null`·`areaId:null`은 키 자체 부재(`''`·`'all'` 없음); `toPolicyRequest` role null → `{field:'role'}`, deployZone null → `{field:'deployZone'}`(DIFF-045 권고안), 둘 다 있으면 body에 `roleName`·`areaId` 존재·`roleId`·`deploymentId` 부재 in `src/features/alarm/api/alarmMapper.test.ts` (depends on T113·T094)
- [X] T116 [P] 동명 항목 — `mapAreaOptions([{areaId:'mdc-a',name:'서울'},{areaId:'TB:ns-a',name:'서울'},{areaId:'mdc-b',name:'부산'}])` → 라벨 `서울 (mdc-a)`·`서울 (TB:ns-a)`·`부산`, value 유지; `mapRoleOptions` 동일 규칙 in `src/features/alarm/api/alarmMapper.test.ts` (depends on T113·T094)
- [X] T117 [P] 종속 초기화 — `withHistoryFilter(q,{roleName:'r2'})` → `areaId:null, page:1`; `withHistoryFilter(q,{areaId:'x'})` → `roleName` 유지; `withPolicyFilter` 동일; scope non-null 상태에서 `withHistoryFilter(q,{roleName:'r1'})` → `roleName` null 유지; 마법사: `WizardStepTarget` 렌더 후 역할 변경 → `onPatch` 인자에 `deployZone:null`·`targetIds:[]`, 영역 변경 → `targetIds:[]`만 in `src/features/alarm/model/alarmQuery.test.ts`·`src/features/alarm/components/WizardStepTarget.test.tsx` (depends on T113·T092·T101)
- [ ] T118 (대체 검증 — 러너 미지원) 빠른 역할 변경 응답 역전 — `QueryClientProvider` + `fetchAreaCandidates` mock(역할 A 응답 지연 300ms, B 즉시) 로 `useAreaOptions('A')`→`('B')` 연속 rerender 후 A 응답 도착 시에도 결과가 B 옵션이고 A 요청 `signal.aborted===true`; 전환 중 `data===undefined`(이전 옵션 잔류 없음) in `src/features/alarm/api/alarmQueries.test.tsx` (depends on T113·T096)
- [X] T119 [P] 옵션 페이지네이션 누락 — `fetchRoleCandidates/fetchAreaCandidates`가 `page`·`size` 파라미터를 보내지 않고(`apiClient.get` mock 인자 검사) 응답 배열 N건(예: 150건)을 전량 `OptionItem`으로 변환(잘림 없음) in `src/features/alarm/api/alarmApi.test.ts`·`alarmMapper.test.ts` (depends on T113·T091·T094)
- [ ] T120 (대체 검증 — 러너 미지원) [P] 조회 실패·재시도 — `useRoleOptions`가 `ApiError(403)`에서 재시도 없이 `isError`·`classifyAlarmError==='forbidden'`, 네트워크 오류(`status 0`)는 `shouldRetry` 횟수만큼 재시도 후 `isError`; `toOptionSelectState`가 pending/empty/error/forbidden 4상태를 §6.6대로 반환; `invalidateQueries(['alarms','options'])` 후 재요청 in `src/features/alarm/api/alarmQueries.test.tsx` (depends on T113·T096·T097·T109)
- [X] T121 [P] 목록 파라미터·생성 payload — `toHistoryParams` 전체 조건(level·roleName·areaId·from·to·keyword·page·size·sort·policyId) 직렬화 스냅샷, `scope` 있으면 `roleName/areaId` 필터 무시(scope 4필드만); `toPolicyRequest(draft)` 전체 body 스냅샷(`roleName`·`areaId`·`targetScope`·`condition`·`delivery`) in `src/features/alarm/api/alarmMapper.test.ts` (depends on T113·T094)
- [X] T122 [P] 수정·복제 회귀 — `draftFromDetail({roleName:'r1', areaId:'mdc-a', …})`→`draft.role==='r1'`·`deployZone==='mdc-a'`; 동일 값으로 `toPolicyRequest(draft, preserve)` → `roleName/areaId` 왕복 일치·`targetResourceIds`·`alarmType`·`durationSeconds` 보존; 역할 변경 후에는 `targetResourceIds:[]`; 옵션에 없는 서버 areaId는 표시·`toPolicyRequest`에 그대로 실림, 옵션에 없는 서버 roleName은 표시되고 notice가 렌더되며 onNext가 호출되지 않음(StepTarget 렌더) in `src/features/alarm/api/alarmMapper.test.ts`·`src/features/alarm/components/WizardStepTarget.test.tsx` (depends on T113·T094·T103)

---

## Phase 32: 브라우저 검증·회귀·게이트 (작업 8)

**Goal**: 실제 API로 quickstart P2-9를 수행하고 기존 흐름 회귀가 없음을 확인한다. **403 지속·계정 미확보 시 미체크.**

- [X] T123 `npm run lint` 0오류·`npm run build` 성공·(T113 승인 시) `npm test` 통과, `grep -rn "fetch(\|axios" src/features/alarm` 0건 (depends on T091~T112)
- [ ] T124 quickstart P2-9 1~7 — 옵션 로드·역할→배포영역 재조회·page 1·요청 파라미터 부재('전체')·정책 툴바·탐색기 스코프 숨김·생성 payload `roleName/areaId`·편집 프리필 (depends on T123, T095)
- [ ] T125 quickstart P2-9 8~11 — 상태 4종(네트워크 차단·403·0건·로딩)·토스트 없음·동명 라벨 접미와 요청 value 상이·빠른 전환 잔류 없음(Network 탭 A 요청 취소)·옵션 밖 값 보존/복귀 (depends on T124) — T113 미승인 시 T114~T122의 대체 검증으로 기록
- [ ] T126 회귀 — P2-6 4(생성)·P2-7(편집 저장 보존·복제→편집·취소 삭제)·P2-1(이력 필터 레벨·기간·검색과 역할·영역 동시 적용) 재수행, 이력·정책 목록 배포영역 컬럼 표시(`areaName ?? areaId` / `areaId`) 무변경 (depends on T124)
- [ ] T127 UI 회귀 — 3화면을 Figma(10:22537·10:31004·24:74640)와 대조: Select 폭(160/180/200)·라벨·placeholder만 변경, 레이아웃 무변화; 의도된 차이 = 동명 항목 라벨 접미(R-23a)·마법사 배포영역 '전체' 부재(DIFF-045) (depends on T124)
- [ ] T128 문서 — `tasks.md` Phase 3 진행 상태·`api-ui-differences.md` §G 실측 결과·`quickstart.md` P2-9 수행 기록 갱신 in `specs/010-alarm-management/` (depends on T125~T127)

**진행 상태 (2026-09-29 구현)**: Phase 24~30 코드 완료(T091~T094·T096~T103·T105~T112), 테스트 T114~T117·T119·T121·T122 통과(19건, `npm test`), T123 lint 0·build 성공. **미완**: T095 실측(계정 미보유), T104(DIFF-045 사용자 결정), T118·T120(훅 테스트 — 내장 러너 한계, 코드 확인만), T124~T128 브라우저 검증(세션에 브라우저 도구 없음 + 403 미해소). 설계 대비 차이: 필터 옵션 밖 값 복귀 로직을 컴포넌트 2곳이 공유하도록 `components/useSyncFilterWithOptions.ts` 1파일 신설(plan "신규 파일 0" 예외 — 중복 방지). 상세 ViewModel에 `roleName` 원값 필드도 추가(`areaId`와 대칭).

## Phase 33: 알람 종류 선택 (2026-09-29 사용자 요청 — DIFF-052, FR-054)

- [X] T129 [US5] `PolicyDraft.kind: 'metric' | 'log'` + `logLevel`·`logKeyword`, `preserve.alarmType` 제거(kind 가 대체) in `src/features/alarm/types/alarm.ts`
- [X] T130 [US5] `ConditionRequest` 메트릭 필드 optional + `logLevel`·`logKeyword`; `toCondition` log 분기, `toPolicyRequest alarmType=kind`, `draftFromDetail kind=alarmType` in `src/features/alarm/api/alarmApi.ts`·`alarmMapper.ts`
- [X] T131 [US5] 카드 2장 선택 가능(role=radio 버튼, draft.kind 표시), 종류 변경 시 조건 초기화 in `src/features/alarm/components/WizardStepTarget.tsx`
- [X] T132 [US5] 2단계 로그 조건 UI(로그 레벨 Select·키워드 Input), 로그면 카탈로그·미리보기·임계값 미렌더 in `src/features/alarm/components/WizardStepCondition.tsx`
- [X] T133 [US5] 요약 알람 종류·로그 레벨·키워드 행, 페이지 `isStepValid`·`STEP_BY_FIELD`·종류 변경 안내·카탈로그 훅 조건 in `WizardStepSummary.tsx`·`src/pages/observability/AlarmPolicyWizardPage.tsx`
- [X] T134 테스트 — LOG payload·필수 순서·편집 kind 프리필 in `tests/alarm/alarmMapper.test.ts`
- [ ] T135 브라우저 검증 — 카드 전환·조건 초기화 안내·로그 조건 입력·요약·제출(서버 400 표시). **백엔드 LOG 개방 전 정상 생성 불가**

## Phase 34: 대상 범위 UI 제거 (2026-09-29 사용자 요청 — DIFF-053)

- [X] T136 [US5] 대상 범위 라디오·개별 대상 Select 제거, targetScope 'all' 기본, 역할·배포영역 변경 시 ALL 전환, INDIVIDUAL 보존 안내 in `src/features/alarm/components/WizardStepTarget.tsx`·`WizardStepSummary.tsx`; 테스트 갱신 `tests/alarm/alarmMapper.test.ts`
- [X] T137 조사 기록 — 대상 자원 후보 API 부재·id 체계·후보 소스 4종 in `api-ui-differences.md` DIFF-053

## Dependencies & Execution Order (Phase 2)

- Phase 13: T040 → T045. T041은 계정·권한 종속(코드 진행 불필요).
- Phase 3(2026-09-29): Phase 24(T091∥T092∥T093 → T094; T095 계정 종속) → Phase 25(T096 → T097) → Phase 26(T098)∥Phase 27(T099 → T100)∥Phase 28(T101 → T102 → T103; T104 결정 종속) → Phase 29(T105∥T106∥T107) → Phase 30(T108·T109 → T110 → T111 → T112) → Phase 31(T113 결정 → T114~T122, T118·T120 순차) → Phase 32(T123 → T124 → T125∥T126∥T127 → T128).
- Phase 14: T042∥T043∥T044 → T045 → T046 → T047.
- Phase 15(US1 MVP) → Phase 16·17(US2, T052·T053·T056·T057은 T047 직후 병렬 가능) → Phase 18(US3, T062는 T049 의존) → Phase 19(US5~7 병렬 T066∥T067∥T068) → Phase 20(US4·8) → Phase 21 → 22 → 23.
- T080(fixture 삭제)은 모든 fixture 참조 제거 task 이후.

## Parallel Example: Phase 24·26~28·31

```text
T091 api ∥ T092 alarmQuery ∥ T093 types → T094 mapper → T096 queries → T097 state
T098 HistoryPanel ∥ (T099 Toolbar → T100 PolicyPanel) ∥ (T101 StepTarget → T102 → T103)
T114 ∥ T115 ∥ T116 ∥ T117 ∥ T119 ∥ T121 ∥ T122   (T118·T120 은 QueryClient 픽스처 공유 — 순차)
```

## Parallel Example: Phase 14·19

```text
T042 options ∥ T043 alarmQuery ∥ T044 types → T045 api → T046 mapper → T047 queries
T066 StepTarget ∥ T067 StepCondition ∥ T068 RecipientSelector → T069 Summary → T071 저장
```

## Implementation Strategy

- MVP = Phase 13~15(서버 발생 이력 목록). 이후 전송·메시지(16) → 확인(17) → 정책 조회(18) → 마법사 조회(19) → 변경(20) → 검증·문서·게이트(21~23).
- 403(DIFF-031) 상태에서는 코드 task(T040·T042~T050·T052~T054·T056~T058·T060~T064·T066~T069·T071~T074·T076~T081·T087~T089)를 진행하고, 브라우저·실측 task(T041·T051·T055·T059·T065·T070·T075·T083~T086·T090의 API 의존 부분)는 백엔드 수정 후 수행한다.
- Phase 3 MVP = Phase 24~26(발생 이력 필터 활성) → 27(정책 필터) → 28(마법사·회귀) → 29·30(교차) → 31(테스트, 승인 시) → 32(실측 검증). 미승인·미해소 항목은 체크하지 않고 사유를 남긴다.
- 미확정 DIFF-005·009·019·022는 비활성·안내로 구현하고 백엔드 확인 후 매핑만 추가한다(DIFF-005는 2026-09-29 해소 → Phase 3). 변경 동작 검증은 테스트 환경·`[TEST]` 정책·수신자 없이 수행하며 실제 발송을 유발하는 수신자를 넣지 않는다.
