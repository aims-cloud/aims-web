# Tasks: 권한 관리 (사용자·권한·역할)

**Input**: Design documents from `/specs/027-permission-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/(api-contract·api-query-contract·ui-contract), quickstart.md, api-ui-differences.md

**Tests**: 저장소 러너는 `node --test`(순수 함수만). spec이 mapper·lookup·search 단위 테스트를 요구(plan R-15)하므로 해당 테스트 태스크를 포함한다. 화면·API는 quickstart 수동 검증.

**Organization**: 스토리 우선순위 순 — US1(P1 사용자 조회) → US2(P1 사용자 변경) → US4(P1 역할) → US3(P2 사용자 역할) → US5(P2 권한). US3는 US1·US4에, US5는 US4에 의존한다(명시적 예외).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일·미완료 의존 없음 → 병렬 가능
- **[Story]**: US1~US5(스토리 phase만)

---

## Phase 1: Setup — 계약·컴포넌트 재조사 (작업 범위 1)

- [X] T001 `http://101.79.72.52:8080/v3/api-docs`를 재조회해 `사용자 관리`·`역할/권한` 태그 15 endpoint·스키마가 `specs/027-permission-management/contracts/api-contract.md`와 일치하는지 대조하고, 차이가 있으면 api-contract.md와 `api-ui-differences.md`에 기록한다(신규 `permission` 경로·`DELETE .../permissions`·목록 파라미터 추가 여부 포함)
- [ ] T002 (계정 미제공 — 미실측, DIFF-004 두 형태 허용 유지) 인증 계정이 제공되면 `specs/027-permission-management/quickstart.md` §1 실측(R-01~R-05)을 수행해 `research.md`·`api-ui-differences.md` "실측 기록"에 결과를 기록한다. 계정이 없으면 "미실측" 유지하고 DIFF-004 두 형태 허용 상태로 진행
- [X] T003 [P] innogrid-ui MCP `get_component_props`로 Modal·AlertDialog·Password·Badge·Select·SearchInput·Tooltip props를 확인하고 `ui-contract.md` §4 Dialog `type` 값(warning 존재 여부)·Badge color 목록을 확정해 갱신한다
- [X] T004 [P] `src/features/network-zone/components/NetworkZoneFormModal.tsx`·`NetworkZoneDeleteDialog.tsx`·`NetworkZoneTable.tsx`·`NetworkZoneToolbar.tsx`·`src/pages/network/NetworkZoneDetailPage.tsx`를 읽어 재사용할 props·상태 처리 관례(FieldLabel, Modal props, AlertDialog false 반환, 5분기)를 확인하고 계획과 다른 점이 있으면 `plan.md` D-1~D-10에 반영한다

---

## Phase 2: Foundational — 메뉴·라우트·API 계층 (작업 범위 2·3, 모든 스토리 선행)

- [X] T005 [P] `src/shared/assets/icons/menu/access.svg` 신규 24px 단색 stroke 아이콘 생성(기존 `asset.svg` 규격 복제, R-13)
- [X] T006 `src/features/navigation/model/menuTree.ts`에 `/access` 그룹(label '권한 관리', icon access.svg)과 리프 `/access/users`(사용자)·`/access/permissions`(권한)·`/access/roles`(역할)를 `/asset` 다음에 추가한다(ui-contract §1)
- [X] T007 `specs/002-layout-redesign/contracts/routes.md`에 리프 3행·상세 2행(`/access/users/:userId`, `/access/roles/:roleId`)을 추가한다
- [X] T008 [P] `src/features/access-management/types/access.ts` — `UserStatus`, `UserViewModel`, `RoleViewModel`, `PermissionViewModel`, `RoleAssignment`, `UserCreateFormValue`, `UserEditFormValue`, `RoleFormValue`, `PermissionFormValue`, `UserSearchColumn`, `RoleSearchColumn` 정의(data-model §2~§4)
- [X] T009 [P] `src/features/access-management/api/accessApi.ts` — DTO(`UserResponse`·`CreateUserRequest`·`UpdateUserRequest`·`RoleResponse`·`RoleRequest`·`CreatePermissionRequest`) + `apiClient` 호출 함수 15개(`fetchUsers`·`fetchUser`·`createUser`·`updateUser`·`changeUserStatus`(params `{status}`)·`deleteUser`·`assignRole`·`removeRole`·`fetchRoles`·`fetchRole`·`createRole`·`updateRole`·`deleteRole`·`fetchRolePermissions`(`unknown` 반환)·`addPermission`). path param은 `encodeURIComponent`. 파일 상단 주석에 DIFF-002·005·007 인용
- [X] T010 `src/features/access-management/api/accessMapper.ts` — `MappingError(field)`, `mapUser`·`mapUsers`·`mapRole`·`mapRoles`·`mapPermissions`(R-01 두 형태: 객체 배열 / `리소스:액션` 문자열 배열, 그 외 MappingError)·`parsePermissionKey`. status 미정의 값은 `'unknown'` + `statusRaw` 보존(DIFF-004·006)
- [X] T011 `src/features/access-management/api/accessQueries.ts` — `accessKeys`, `ACCESS_ID_PATTERN`, `shouldRetry`(401/403/404/409·MappingError 무재시도), `AccessErrorKind`(conflict 포함), `classifyAccessError`, `accessErrorMessage(err, subject, fallback?)`(api-query-contract §1·§3, DIFF-013·017)
- [X] T012 [P] `src/features/access-management/model/labels.ts` — 상태 라벨(활성/비활성/대기)·Badge color 매핑(ACTIVE normal, INACTIVE neutral, PENDING warning, 기타 neutral) + `formatDateTime(iso|null)` → `YYYY-MM-DD HH:mm`/`-`(R-12)
- [X] T013 [P] `src/features/access-management/model/userSearch.ts` — `matchesUserSearch(user, keyword, column)`; `src/features/access-management/model/roleSearch.ts` — `matchesRoleSearch(role, keyword, column)`(대소문자 무시 부분 일치, 빈 keyword true)
- [X] T014 [P] `src/features/access-management/model/roleLookup.ts` — `roleLookup(userRoles, roles): RoleAssignment[]`(missing·duplicate 판정) + `assignableRoles(userRoles, roles)`(R-08, DIFF-003)
- [X] T015 `src/features/access-management/hooks/useUserQueries.ts` — `useUsersQuery()`, `useUserQuery(userId)`(enabled 패턴, initialData 목록 캐시, staleTime 0); `src/features/access-management/hooks/useRoleQueries.ts` — `useRolesQuery(enabled)`(staleTime 60s), `useRoleQuery(roleId)`, `useRolePermissionsQuery(roleId|null)`(api-query-contract §2)
- [X] T016 [P] `src/features/access-management/components/FieldLabel.tsx`(관례 복제, 13px semibold, required `*`) 및 `src/features/access-management/components/UserStatusBadge.tsx`(labels.ts 사용, unknown은 원문 표시)
- [X] T017 (analyze F1: T018 placeholder 없이 실제 페이지와 함께 작성) `src/app/router.tsx` — import 5개 페이지, `pageElements`에 `/access/users`·`/access/permissions`·`/access/roles`, `pageHandles`에 breadcrumb `['CMP','권한 관리','사용자'|'권한'|'역할']`·title, 상세 라우트 `access/users/:userId`(breadcrumb `[...,'사용자','상세']`, title '사용자 상세')·`access/roles/:roleId`(title '역할 상세') 추가. 페이지 파일은 T018에서 placeholder로 먼저 생성
- [X] T018 `src/pages/access/UserPage.tsx`·`UserDetailPage.tsx`·`RolePage.tsx`·`RoleDetailPage.tsx`·`PermissionPage.tsx`를 컨테이너(`flex h-full flex-col gap-4 px-6 pb-6`)만 있는 최소 컴포넌트로 생성해 라우팅·breadcrumb·LNB 활성이 동작하는 상태를 만든다(quickstart S1)

**Checkpoint**: 메뉴 순서·아이콘·breadcrumb·상세 URL 활성 표시 확인(필수 검증 "메뉴와 실제 라우트 일치"). `npm run build` 통과.

---

## Phase 3: User Story 1 — 사용자 목록 조회·검색·상세 확인 (Priority: P1) 🎯 MVP

**Goal**: `/access/users` 목록(검색·정렬·페이징)·하단 패널·`/access/users/:userId` 상세 조회.

**Independent Test**: quickstart S2 + 상세 진입, 403/404/비숫자 id 분기, 검색 결과 없음 안내.

- [X] T019 [P] [US1] `src/features/access-management/components/UserToolbar.tsx` — 생성·편집·삭제 Button(선택 여부로 활성), 검색 대상 Select(전체·이메일·이름·소속 기관)·SearchInput(Enter)·refresh IconButton. props: `selectedUser`, `onCreate/onEdit/onDelete/onSearch/onChangeColumn/onRefresh`(ui-contract §2)
- [X] T020 [P] [US1] `src/features/access-management/components/UserTable.tsx` — Table 열 이메일·이름·소속 기관·상태(UserStatusBadge)·역할(쉼표, 빈 "역할 없음")·생성일시. `useClientPagination`·`useTableSort`·`useTablePagination(pageSize 10)`·단일 선택·`isLoading/isError/errorMessage/emptyMessage/emptySearchMessage`. `pagination` 외부 제어 props로 검색 시 pageIndex 0 리셋 지원
- [X] T021 [P] [US1] `src/features/access-management/components/UserBottomPanel.tsx` — `KeyValueTable`(이메일·이름·소속 기관·상태·역할·생성일시) + "상세 보기" Button
- [X] T022 [US1] `src/pages/access/UserPage.tsx` — `useUsersQuery`, `useTableSelection`, 검색 상태(useState), `matchesUserSearch` 필터(Table 밖), 조건 변경 시 pageIndex 0·필터 밖 선택 해제, toolbarKey 재마운트 새로고침, isError 시 빈 배열 + errorMessage(`accessErrorMessage`). 생성·편집·삭제 핸들러는 US2에서 연결(현재 no-op 금지 → 버튼 disabled)
- [X] T023 [US1] `src/pages/access/UserDetailPage.tsx` — `useParams userId`, 5분기(비숫자 not-found / Loading / 404·403 안내+목록 링크 / 기타 오류+다시 시도 / 성공), `ContentCard "상세 정보"` + `KeyValueTable`(이메일·이름·소속 기관·상태 Badge·생성일시·사용자 ID), 본인이면 `Badge neutral "본인"`(`useAuth().user.id === user.id`). 버튼·역할 패널 자리는 US2·US3에서 추가

**Checkpoint**: S2 통과, 상세 4개 오류 분기 확인(DevTools 403/404 stub 가능).

---

## Phase 4: User Story 2 — 사용자 생성·정보 수정·상태 변경·삭제 (Priority: P1)

**Goal**: 생성 Modal → 상세 이동, 편집 Modal, 상태 변경 Dialog, 삭제 Dialog. 본인 경고·본인 삭제 시 로그아웃.

**Independent Test**: quickstart S3·S4·S5·S8·S13, 본인 삭제 경고(S7 후반).

- [X] T024 [US2] `src/features/access-management/hooks/useUserMutations.ts` — `useCreateUser`·`useUpdateUser(id)`·`useChangeUserStatus(id)`·`useDeleteUser`(api-query-contract §4: meta.mutationToast, setQueryData/invalidate/removeQueries). `useDeleteUser`는 `{ userId, isSelf }` 변수를 받아 성공 시 isSelf면 `logout(queryClient)`(`features/auth/model/authSession`) 호출
- [X] T025 [P] [US2] `src/features/access-management/components/UserFormModal.tsx` — `mode: 'create' | 'edit'`, Modal(size 480, subButton 취소, `isButtonLoading=isSubmitting`, `buttonDisabled`=필수 미충족). create: Input 이메일·Password(`autoComplete="new-password"`)·Input 이름·Input 소속 기관. edit: 이메일 `disabled`, 이름·소속 기관. 제출 후 password 상태 초기화. 조건부 마운트(닫히면 상태 폐기)(DIFF-007·008)
- [X] T026 [P] [US2] `src/features/access-management/components/UserStatusDialog.tsx` — AlertDialog(T003에서 확정한 type), 현재 상태 Badge + Select(현재 제외 2개) + `isSelf` 경고 문구, 확인 "변경"/"변경 중…", `onClickConfirm` false 반환, 실패 시 열림 유지(DIFF-006)
- [X] T027 [P] [US2] `src/features/access-management/components/UserDeleteDialog.tsx` — AlertDialog type error, 본문 "{name} ({email}) 사용자를 삭제합니다." + isSelf 경고 "본인 계정입니다. 삭제하면 현재 세션이 종료됩니다.", 확인 "삭제"/"삭제 중…"(DIFF-009)
- [X] T028 [US2] `src/pages/access/UserPage.tsx`에 생성 Modal(성공 → `navigate('/access/users/'+id)`)·편집 Modal(`EditUserModal` 분리, `useUpdateUser(target.id)`)·삭제 Dialog 연결. 실패 시 Modal·Dialog 유지, 성공 콜백에서만 닫기·선택 정리
- [X] T029 [US2] `src/pages/access/UserDetailPage.tsx`에 편집·상태 변경·삭제 버튼과 Modal/Dialog 연결. 삭제 성공: isSelf면 logout(RequireAuth가 `/login` 이동), 아니면 `navigate('/access/users')`

**Checkpoint**: S3·S4·S5·S8·S13 통과. Network 탭에서 비밀번호가 POST body 외에 없고 URL·로그에 없음 확인.

---

## Phase 5: User Story 4 — 역할 목록·상세·생성·수정·삭제 (Priority: P1)

**Goal**: `/access/roles` 목록·하단 패널, `/access/roles/:roleId` 상세(권한 테이블), 생성·수정 Modal, 삭제 Dialog.

**Independent Test**: quickstart S9(권한 관리로 이동 링크는 US5 완료 후 최종 확인).

- [X] T030 [P] [US4] `src/features/access-management/components/RolePermissionTable.tsx` — props `permissions: PermissionViewModel[]`, `showDescription`, `isLoading/isError/errorMessage`. 열 리소스·액션(·설명). `usePagination=false`. 빈 → `EmptyTabContent "연결된 권한이 없습니다."`(역할 상세·권한 페이지 공용)
- [X] T031 [P] [US4] `src/features/access-management/components/RoleToolbar.tsx`·`RoleTable.tsx`(열 이름·설명·권한 수)·`RoleBottomPanel.tsx` — US1 사용자 컴포넌트와 동일 구조, 검색 대상 전체·이름·설명
- [X] T032 [P] [US4] `src/features/access-management/components/RoleFormModal.tsx`(이름 Input 필수·설명 Textarea, create/edit) 및 `RoleDeleteDialog.tsx`(본문 "{name} 역할을 삭제합니다. 이 역할이 부여된 사용자에게 영향을 줄 수 있습니다.")(DIFF-011·016)
- [X] T033 [US4] `src/features/access-management/hooks/useRoleMutations.ts` — `useCreateRole`·`useUpdateRole(id)`(invalidate rolesList + `accessKeys.users`)·`useDeleteRole`(removeQueries role·rolePermissions, invalidate rolesList·users). `useAddPermission(roleId)`는 US5에서 추가
- [X] T034 [US4] `src/pages/access/RolePage.tsx` — 목록·검색·선택·하단 패널·생성/편집 Modal·삭제 Dialog 연결(UserPage와 동일 흐름)
- [X] T035 [US4] `src/pages/access/RoleDetailPage.tsx` — 5분기, 버튼 편집·삭제·"권한 관리로 이동"(`/access/permissions?roleId={id}`), `ContentCard "상세 정보"`(이름·설명·역할 ID) + `ContentCard "권한"` → RolePermissionTable(역할 `permissions` 문자열을 `parsePermissionKey`로 분해, showDescription=false). 삭제 성공 → `navigate('/access/roles')`

**Checkpoint**: S9(링크 제외) 통과.

---

## Phase 6: User Story 3 — 사용자 역할 부여·해제 (Priority: P2, 의존: US1·US4)

**Goal**: 사용자 상세 역할 패널에서 부여·해제, 미존재·중복 역할 처리, 본인 시 세션 재검증.

**Independent Test**: quickstart S6·S7(전반).

- [X] T036 [US3] `src/features/access-management/hooks/useUserMutations.ts`에 `useAssignRole(userId)`·`useRemoveRole(userId)` 추가 — 변수 `{ roleId, isSelf }`, 성공 시 invalidate user(userId)·usersList, isSelf면 `await restoreSession()`(`features/auth/model/authSession`)(DIFF-010, FR-047)
- [X] T037 [P] [US3] `src/features/access-management/components/RoleRemoveDialog.tsx` — AlertDialog, "{roleName} 역할을 해제합니다." + isSelf 경고 "본인 계정의 역할입니다."
- [X] T038 [US3] `src/features/access-management/components/UserRolePanel.tsx` — `useRolesQuery` + `roleLookup`으로 보유 역할 행(이름·해제 Button 또는 Tooltip 사유 "역할 목록에서 찾을 수 없음"/"이름이 중복된 역할"), 부여 영역(Select `assignableRoles`, roles 조회 실패 시 `isError`·비활성 + "역할 목록을 불러오지 못했습니다", 부여 Button). `isSelf` prop 전달, RoleRemoveDialog 포함
- [X] T039 [US3] `src/pages/access/UserDetailPage.tsx`에 `ContentCard "역할"` → UserRolePanel 연결. 본인 역할 변경 후 `useAuth().user.roles` 표시가 갱신되는지 확인(RequireAuth `checking` 중 화면 유지 확인, R-03)

**Checkpoint**: S6·S7 통과. 부여·해제 후 상세·목록 역할 열 갱신 확인(필수 검증).

---

## Phase 7: User Story 5 — 역할별 권한 조회·추가 (Priority: P2, 의존: US4)

**Goal**: `/access/permissions` 역할 선택(`?roleId=` 동기화) → 권한 목록 → 권한 추가 Modal.

**Independent Test**: quickstart S10 + S9의 "권한 관리로 이동" 링크.

- [X] T040 [US5] `src/features/access-management/hooks/useRoleMutations.ts`에 `useAddPermission(roleId)` 추가 — 성공 시 invalidate rolePermissions(roleId)·role(roleId)·rolesList(DIFF-012)
- [X] T041 [P] [US5] `src/features/access-management/components/PermissionAddModal.tsx` — title "권한 추가 — {roleName}", Input 리소스(필수)·Input 액션(필수)·Textarea 설명, 확인 "추가", 실패 시 유지
- [X] T042 [US5] `src/pages/access/PermissionPage.tsx` — `useSearchParams` roleId(replace), `useRolesQuery` Select(로딩 placeholder·isError), 미선택 `EmptyTabContent "역할을 선택하면 권한 목록이 표시됩니다."`, 목록에 없는 roleId → 미선택 + "선택한 역할을 찾을 수 없습니다.", `useRolePermissionsQuery(roleId)` → RolePermissionTable(showDescription은 R-01 실측 결과, 실측 전 항목에 description이 있을 때만 true), contract 오류 문구, "권한 추가" Button(역할 선택 시 활성) + refresh. 수정·삭제 UI 없음(DIFF-005)

**Checkpoint**: S10 통과. 추가 후 권한 목록·역할 상세 권한 수·역할 목록 갱신 확인(필수 검증).

---

## Phase 8: Polish — 공통 오류·문서·테스트·검증 (작업 범위 7·8)

- [X] T043 [P] `tests/access-management/accessMapper.test.ts` — mapUser 정상/`id` 누락 MappingError/status 미정의 → unknown+statusRaw/roles 누락 → []; mapRole; mapPermissions 객체 배열·문자열 배열·비허용 형태(MappingError)
- [X] T044 [P] `tests/access-management/roleLookup.test.ts` — 정상 대응, missing, duplicate, assignableRoles 제외 규칙
- [X] T045 [P] `tests/access-management/userSearch.test.ts` — 전체/컬럼별/대소문자/빈 keyword
- [X] T046 각 hook·component 상단 주석에 `ACCESS-API-UI-DIFF-NNN` 인용을 점검하고 `specs/027-permission-management/api-ui-differences.md` "관련 코드 위치"를 실제 경로로 갱신한다
- [X] T047 오류 문구·토스트 문구를 `ui-contract.md` §8과 대조해 통일(403 조회 "권한이 없어 조회할 수 없습니다.", 변경 토스트는 025 기본, 409 서버 message 우선, 네트워크 "네트워크 연결을 확인해 주세요.")하고 `console.log`·에러 로그에 비밀번호·토큰이 찍히는 코드가 없는지 grep(`password`, `accessToken`)으로 확인한다
- [X] T048 `npm run lint` · `npm run build` · `npm test` 통과
- [X] T049 (fetch fixture stub 으로 수행 — 실서버 계정 미제공) 브라우저 검증 — `quickstart.md` §3 S1~S13 수행(인증 계정 필요). 필수 검증 8항목(메뉴·라우트 일치, 401/403, 폼 필수값·서버 오류, 역할 변경 후 갱신, 권한 추가 후 갱신, 본인 권한 변경 처리, 삭제·상태 변경 확인·실패, 비밀번호·토큰 미노출) 결과를 `quickstart.md` 하단에 기록. 실서버 생성·삭제는 사용자 승인 후 테스트 계정·역할로 수행하고 정리한다
- [X] T050 완료 보고 — 변경 파일·설계 판단·검증 결과·innogrid 부재로 직접 구현한 항목(FieldLabel·레이아웃 컨테이너)·미실측 잔여(DIFF-001·004·006·009·011) 명시

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1(Setup) → Phase 2(Foundational) → 스토리 phase → Phase 8.
- Phase 2는 모든 스토리를 차단한다(라우트·API·mapper·query key).
- US1 → US2(같은 페이지 파일에 mutation 연결). US4는 US1과 독립(Phase 2 이후 병렬 가능). US3는 US1·US4 완료 후. US5는 US4 완료 후(US3와 병렬 가능).

### 스토리 독립성 예외 (명시)

- US3(역할 부여·해제)는 역할 목록(US4 T015 `useRolesQuery`는 Phase 2에 있으나 화면 검증은 US4 역할 존재가 전제)과 사용자 상세(US1)에 의존한다.
- US5는 역할 상세의 "권한 관리로 이동" 링크(US4 T035)와 `useRolePermissionsQuery`(Phase 2)를 사용한다.

### Parallel Opportunities

- Phase 1: T003 ∥ T004 (T001·T002 후).
- Phase 2: T005 ∥ T008 ∥ T009 ∥ T012 ∥ T013 ∥ T014 ∥ T016; T010·T011은 T008·T009 후; T015는 T010·T011 후; T017·T018은 T006 후.
- US1: T019 ∥ T020 ∥ T021 → T022 → T023.
- US2: T025 ∥ T026 ∥ T027 (T024와 병렬) → T028 → T029.
- US4: T030 ∥ T031 ∥ T032 (T033과 병렬) → T034 → T035. **US4 전체는 US1·US2와 병렬 가능**(다른 파일).
- US3: T037 ∥ T036 → T038 → T039. US5: T041 ∥ T040 → T042. US3 ∥ US5.
- Phase 8: T043 ∥ T044 ∥ T045 ∥ T046 ∥ T047 → T048 → T049 → T050.

## Parallel Example: Phase 2

```text
동시 착수: T005(아이콘) · T008(types) · T009(api) · T012(labels) · T013(search) · T014(roleLookup) · T016(FieldLabel·Badge)
이후:     T010(mapper) · T011(queries) → T015(query hooks)
이후:     T006(menuTree) → T007(routes.md) · T017(router) · T018(placeholder pages)
```

## Implementation Strategy

1. **MVP = Phase 1~3(US1)**: 메뉴·라우트·사용자 목록·상세 조회만으로 배포 가능한 조회 화면.
2. **증분 1 = US2**: 사용자 수명주기 변경(생성·수정·상태·삭제).
3. **증분 2 = US4**: 역할 CRUD(US2와 병렬 진행 가능).
4. **증분 3 = US3·US5**: 사용자-역할 연결, 역할-권한 추가.
5. **Phase 8**: 테스트·문구 통일·브라우저 검증·보고.

각 Checkpoint에서 `npm run build`를 통과시키고, 실측 미완(T002) 상태라면 DIFF-004 두 형태 허용 mapper로 진행하되 실측 즉시 하나로 좁힌다.

## Notes

- 총 50 태스크. 스토리별: US1 5, US2 6, US4 6, US3 4, US5 3, Setup 4, Foundational 14, Polish 8.
- feature 간 import 금지: 알람·자원 탐색기 역할 훅을 가져오지 않는다(DIFF-015).
- 023 `authSession.ts`·`authStore.ts`는 수정하지 않고 `restoreSession`·`logout`·`useAuth`를 호출만 한다.
- 계약에 없는 기능(권한 수정·삭제·전체 목록, 비밀번호·이메일 변경, 서버 검색·페이징)은 어떤 태스크에도 없다.
