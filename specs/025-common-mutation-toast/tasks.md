# Tasks: 공통 Mutation 결과 토스트

**Input**: spec.md, plan.md, contracts/mutation-toast-contract.md

## Phase 1: 조사

- [X] T001 기존 토스트·alert·QueryClient·mutation·inline 알림 조사 → spec.md 조사 결과 표
- [X] T002 innogrid-ui Toast MCP(props·examples) + `@innogrid/ui` export 확인(`ToastProvider`·`useToast`·`OpenToastProps`)

## Phase 2: 공통 구조

- [X] T003 `src/shared/notification/toastOpener.ts` — registerToastOpener/showToast
- [X] T004 `src/shared/notification/ToastBridge.tsx` — ToastProvider 내부 등록 컴포넌트
- [X] T005 `src/shared/notification/mutationToast.ts` — MutationToastMeta·Register 확장·toastMessages·withSubjectParticle·toUserErrorMessage·isSilentMutationError·createMutationCache
- [X] T006 `src/app/queryClient.ts` mutationCache 주입, `src/app/providers.tsx` ToastProvider+ToastBridge(라우터 상위)

## Phase 3: feature 적용 (US1·US2)

- [X] T007 022 `hooks/useVsgMutations.ts` 6개 mutation meta(추가 N대·해제 부분 실패 issue 포함)
- [X] T008 010 `api/alarmQueries.ts` 5개 mutation meta, `useDeletePolicies(toast?)` 맥락별 문구
- [X] T009 중복 inline 알림 제거 — VSG FormModal/PickerModal/DeleteDialog `submitError`·`errorMessage`, NetworkMapToolbar `saveError`·`savedNotice`(+ 페이지 3초 타이머), AlarmAckModal 오류 span, PolicyDeleteDialog `errorMessage`, AlarmPolicyPanel `duplicateError`, Wizard `cancelError`·mutation `submitError`(필드 검증용은 유지)
- [X] T010 확인 다이얼로그 `onClickConfirm` `return false`(VSG 삭제·해제, 정책 삭제) — 실패 시 유지, pending 문구 표시
- [X] T011 해제 결과 상세 문구도 `toUserErrorMessage`로 5xx 내부 문구 차단

## Phase 4: 문서·규칙 (US3)

- [X] T012 `.claude/rules/api.md` "Mutation 결과 토스트" 규칙 추가
- [X] T013 022·010 api-ui-differences 관련 행(VSG-013/014, ALARM-010/026/027)에 025 이관 주석
- [X] T014 spec/plan/contracts/quickstart 작성

## Phase 5: 검증

- [X] T015 quickstart S1~S8·S10 브라우저·CLI 검증 기록
- [ ] T016 실제 서버 성공 응답 검증(테스트 대상 승인 후, 022 T074와 함께)
