# Implementation Plan: 권한 관리 (사용자·권한·역할)

**Branch**: `027-permission-management` | **Date**: 2026-09-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/027-permission-management/spec.md`

## Summary

1단계 메뉴 "권한 관리"(`/access`)와 리프 "사용자"(`/access/users`)·"권한"(`/access/permissions`)·"역할"(`/access/roles`)를 `menuTree`에 추가하고, 라우터의 `pageElements`·`pageHandles`에 매핑한다. 상세는 `/access/users/:userId`·`/access/roles/:roleId` 별도 라우트다. 데이터는 태그 `사용자 관리`·`역할/권한` 15개 endpoint를 공통 `apiClient`로 호출하고, DTO → mapper → ViewModel로 변환해 TanStack Query로 관리한다. 목록은 서버 파라미터가 없으므로 전체 배열을 받아 클라이언트 검색·정렬·페이징한다(네트워크 구역 005 패턴). 생성·편집은 Modal, 삭제·상태 변경·역할 해제는 AlertDialog, 결과는 025 공통 Mutation 토스트. 본인 역할 변경 성공 시 `restoreSession()`을 재호출해 표시 역할을 갱신한다.

## Technical Context

**Language/Version**: TypeScript 5 / React 19 / Vite (기존 `package.json`)
**Primary Dependencies**: `@innogrid/ui`(Table·Modal·AlertDialog·Badge·Input·Password·Textarea·Select·SearchInput·Button·IconButton·Tabs·Tooltip), `@tanstack/react-query`, `react-router-dom`, `zustand`(인증 상태 읽기만)
**Storage**: 없음(서버 상태는 Query 캐시, 인증 토큰은 023 sessionStorage 그대로)
**Testing**: `npm test` = `node --test "tests/**/*.test.ts"`(mapper·model 단위 테스트). vitest·playwright 없음. 화면 검증은 브라우저 수동/quickstart
**Target Platform**: 데스크톱 브라우저 SPA(기존 레이아웃 1920 기준)
**Project Type**: 프론트엔드 SPA(feature 모듈 추가)
**Performance Goals**: 목록 단일 응답 수천 건을 클라이언트 필터·페이징으로 100ms 내 렌더(Table `useClientPagination`)
**Constraints**: 서버 검색·페이징 없음, 권한 조회 응답 구조 미문서화(실측 필요), 403 빈 body, 신규 패키지 금지, feature 간 import 금지
**Scale/Scope**: 화면 5개(목록 3·상세 2), Modal 4종(사용자 생성·편집, 역할 생성·편집, 권한 추가), 확인창 4종(사용자 삭제·상태 변경·역할 해제, 역할 삭제), API 15개

**미해결 → research.md로 이관**: R-01 권한 조회 응답 구조, R-02 상태 허용값·전이, R-03 본인 대상 작업 서버 허용, R-04 배정된 역할 삭제 응답, R-05 15 endpoint 403 여부(모두 인증 계정 필요). 그 외 NEEDS CLARIFICATION 없음.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 사용 컴포넌트를 MCP `list_components`·`get_component_props(Table)`로 확인. Form·Drawer·Label은 innogrid에 없어 기존 관례(로컬 `FieldLabel`, 페이지 컨테이너 Tailwind)로 처리하며 보고 시 명시. 자체 Table·Modal 구현 없음 |
| II. Spec-Driven | PASS | spec.md·contracts/api-contract.md(Swagger v0.1.0 추출)를 기준. 미문서 항목(권한 응답 구조·상태 전이·본인 정책)은 research 실측 항목으로 두고 추측하지 않음. 독립 권한 CRUD·서버 검색 미설계 |
| III. Reuse Before Creation | PASS | `apiClient`·`ApiError`·`mutationToast`·`toastMessages`·`ContentCard`·`KeyValueTable`·`EmptyTabContent`·`useTableSelection`·`restoreSession`·`RequireAuth`/`AuthenticatedShell` 재사용. 알람 `role-candidates`는 인프라 역할이라 재사용 대상 아님(research R-06). 신규 패키지 없음 |
| IV. Type Safety·Error Handling | PASS | DTO(전 필드 optional) → mapper(`MappingError`) → ViewModel. 오류 분류 `classifyAccessError`(not-found/forbidden/network/contract/conflict/server). 빈 catch 없음 |
| V. Minimal Scope | PASS | 변경 파일: `menuTree.ts`, `router.tsx`, 라우트 계약 문서, 신규 아이콘 1개, `features/access-management/*`, `pages/access/*`. 기존 feature 코드 수정 없음. 023 `authSession.ts`는 수정하지 않고 `restoreSession` export를 호출만 함 |

**Post-design 재검토(Phase 1 후)**: 위 판정 유지. 유일한 추가 고려는 `FieldLabel` 로컬 복제(10개 feature 관례) — shared 승격은 범위 밖(V)이라 복제 유지.

## Project Structure

### Documentation (this feature)

```text
specs/027-permission-management/
├── spec.md
├── plan.md                      # 이 파일
├── research.md                  # Phase 0
├── data-model.md                # Phase 1
├── quickstart.md                # Phase 1
├── api-ui-differences.md        # ACCESS-API-UI-DIFF-NNN
├── contracts/
│   ├── api-contract.md          # Swagger 추출(specify 단계)
│   ├── api-query-contract.md    # query key·재시도·invalidate·오류 분류
│   └── ui-contract.md           # 라우트·화면 구성·컴포넌트·상태
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                  # pageElements·pageHandles 3건 + 상세 라우트 2건 추가
├── features/
│   ├── navigation/model/menuTree.ts                # '/access' 그룹 + 리프 3개 (자산 관리 다음)
│   ├── auth/                                       # 변경 없음 — restoreSession·useAuth 호출만
│   └── access-management/                          # 신규 (기존 빈 types/ 디렉터리 활용)
│       ├── api/
│       │   ├── accessApi.ts                        # DTO + fetch/mutate 15개 (BASE /api/v1/users, /api/v1/roles)
│       │   ├── accessMapper.ts                     # mapUser·mapRole·mapPermissions(+MappingError)
│       │   └── accessQueries.ts                    # accessKeys·shouldRetry·classifyAccessError·accessErrorMessage
│       ├── hooks/
│       │   ├── useUserQueries.ts                   # useUsersQuery·useUserQuery
│       │   ├── useUserMutations.ts                 # create·update·changeStatus·delete·assignRole·removeRole
│       │   ├── useRoleQueries.ts                   # useRolesQuery·useRoleQuery·useRolePermissionsQuery
│       │   └── useRoleMutations.ts                 # create·update·delete·addPermission
│       ├── model/
│       │   ├── userSearch.ts                       # matchesUserSearch(column·keyword)
│       │   ├── roleSearch.ts
│       │   ├── roleLookup.ts                       # 역할명→RoleViewModel 대응(중복·미존재 판정)
│       │   └── labels.ts                           # 상태 라벨·Badge 색 매핑
│       ├── components/
│       │   ├── FieldLabel.tsx                      # 관례상 로컬 복제
│       │   ├── UserStatusBadge.tsx
│       │   ├── UserToolbar.tsx / UserTable.tsx / UserBottomPanel.tsx
│       │   ├── UserFormModal.tsx                   # create(비밀번호 포함) / edit(이메일 읽기 전용)
│       │   ├── UserStatusDialog.tsx                # 상태 선택 + 확인(본인 경고)
│       │   ├── UserDeleteDialog.tsx
│       │   ├── UserRolePanel.tsx                   # 보유 역할 목록 + 부여 Select + 해제(RoleRemoveDialog)
│       │   ├── RoleToolbar.tsx / RoleTable.tsx / RoleBottomPanel.tsx
│       │   ├── RoleFormModal.tsx
│       │   ├── RoleDeleteDialog.tsx
│       │   ├── RolePermissionTable.tsx             # 리소스·액션(·설명) — 역할 상세·권한 페이지 공용
│       │   └── PermissionAddModal.tsx
│       └── types/
│           └── access.ts                           # ViewModel·FormValue·SearchColumn 타입
├── pages/access/
│   ├── UserPage.tsx / UserDetailPage.tsx
│   ├── RolePage.tsx / RoleDetailPage.tsx
│   └── PermissionPage.tsx                          # ?roleId= 동기화
└── shared/assets/icons/menu/access.svg             # 신규 24px 아이콘

tests/access-management/
├── accessMapper.test.ts                            # DTO→VM, 누락·형식 오류
├── roleLookup.test.ts                              # 이름→ID 대응, 중복·미존재
└── userSearch.test.ts
```

**Structure Decision**: 기존 feature 구조(005 network-zone: api/hooks/model/components/types + pages)를 그대로 따른다. 사용자·역할·권한은 서로 캐시를 invalidate해야 하므로 **하나의 feature**(`access-management`)로 묶어 feature 간 import 금지 규칙을 지킨다. 페이지 디렉터리는 라우트 prefix에 맞춰 `pages/access/`.

## 핵심 설계 결정 (요약 — 상세는 research.md·contracts/)

| # | 결정 | 근거 |
|---|---|---|
| D-1 | 목록 3개 모두 클라이언트 검색·정렬·페이징(`useClientPagination`, 필터는 Table 밖 `matches*Search`) | API 파라미터 없음(api-contract §0). 005 R-11b와 동일 이유로 `globalFilterFn` 대신 페이지에서 필터 |
| D-2 | 상세 `initialData`는 목록 캐시에서, `staleTime:0`으로 즉시 재조회 | 005 패턴. 목록 항목 = 상세 스키마 동일(`UserResponse`/`RoleResponse`) |
| D-3 | 역할명→ID 대응은 `useRolesQuery` 결과로 `roleLookup` 순수 함수가 수행. 미존재·중복이면 `unresolvable` 사유 반환 | 사용자 응답은 이름, 부여·해제는 ID. 추측 대응 금지 |
| D-4 | 권한 표시 모델은 R-01 실측 후 확정. mapper는 ① 배열 항목에 `resource`·`action` 존재 ② 문자열 `리소스:액션` 두 형태만 허용하고 그 외 `MappingError` | 응답 `object` 미문서화. 두 형태 외 추측 금지 |
| D-5 | 본인 판정 = `useAuth().user.id === target.id`. 본인 역할·상태 변경 성공 → `revalidateUser()`(023 `authSession.ts`에 신규 — validate 만 호출, status 불변). 본인 삭제 성공 → `logout(queryClient)` | clarify Q2·Q4. analyze I1: `restoreSession`은 `checking`으로 RequireAuth 전면 Loading → 화면 언마운트. 023 변경은 함수 1개 추가(헌장 V 최소 범위, 기존 동작 불변) |
| D-6 | mutation은 `meta: mutationToast(...)` + `onSuccess` invalidate. `isPending` 동안 Modal 확인·Dialog 확인 버튼 비활성/로딩으로 중복 제출 차단 | 025 계약. 낙관적 갱신 없음 |
| D-7 | 오류 분류에 `conflict`(409) 추가: 이메일 중복·권한 중복 등 서버 거부를 서버 message로 표시. 4xx message 없는 409는 "이미 존재하거나 충돌하는 요청입니다" | 사용자 요청(409 구분). 계약에 409 미문서화이므로 문구는 서버 message 우선 |
| D-8 | 권한 페이지 역할 선택만 `useSearchParams`(`roleId`)로 관리, 그 외 목록 상태는 `useState` | spec FR-034. 기존 목록 화면 관례(useState) 유지 |
| D-9 | 상태 변경은 Dialog 안에서 Select로 대상 상태 선택 → 확인 → PATCH query `status` | 전이 규칙 미문서(R-02). 3 enum 중 현재 제외 |
| D-10 | 메뉴 아이콘 `access.svg`는 기존 아이콘과 같은 24px·단색 stroke 규격으로 신규 제작 | Figma 자산 없음. 디자인 확정 시 교체 가능하도록 파일 1개로 격리 |

## Complexity Tracking

위반 없음. 기록할 항목 없음.
