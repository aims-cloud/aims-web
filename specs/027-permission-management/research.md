# Research: 권한 관리 (027)

**작성일**: 2026-09-30 | **근거**: `/v3/api-docs` v0.1.0 직접 조회, 무인증 실측, innogrid-ui MCP, 기존 코드(005·023·025).

각 항목은 Decision / Rationale / Alternatives 형식. "실측 필요" 항목은 인증 계정이 제공되면 구현 착수 전 수행하고 결과를 이 파일과 `api-ui-differences.md`에 기록한다.

## R-01. 권한 조회 응답 구조 (`GET /roles/{roleId}/permissions`) — 실측 필요

- **Decision**: mapper가 허용하는 형태를 두 가지로 한정한다. ① `data`가 배열이고 각 항목이 `resource`·`action` 문자열을 가진 객체(`description` 선택, `id` 있으면 보관) ② `data`가 `리소스:액션` 문자열 배열(역할 상세 `permissions`와 동일). 그 외는 `MappingError('permissions')` → 화면 "권한 데이터를 해석할 수 없습니다". 실측 후 실제 형태 하나만 남기고 나머지는 제거한다.
- **Rationale**: Swagger `ApiResponseObject`(data: object)로 구조가 없다. `RoleResponse.permissions` 예시(`vm:create`)와 `CreatePermissionRequest`(resource·action·description)에서 두 후보만 합리적으로 도출된다.
- **Alternatives**: 역할 상세 `permissions`만 사용하고 P1을 호출하지 않는 방안 — 설명(description)을 잃고 계약이 있는 endpoint를 방치하므로 실측 전 fallback으로만 유지.
- **실측 절차**: `curl -H "Authorization: Bearer $T" http://101.79.72.52:8080/api/v1/roles/{존재하는 roleId}/permissions` → `data` 원문을 api-ui-differences DIFF-004에 기록.

## R-02. 사용자 상태 허용값·전이 규칙 — 실측 필요

- **Decision**: 화면은 `UserResponse.status` enum 3종(`ACTIVE`·`INACTIVE`·`PENDING`)만 제시하고 현재 상태를 제외한다. 전이 제한을 클라이언트에 두지 않으며 서버 4xx message를 토스트로 표시한다.
- **Rationale**: `PATCH .../status?status=` 파라미터가 `string`이며 허용값·전이표가 없다. `StatusChangeRequest`는 스케줄러 스키마라 무관.
- **Alternatives**: 스케줄러 전이표 유추 — 다른 도메인이라 기각.
- **실측**: 각 전이(ACTIVE→INACTIVE, →PENDING, PENDING→ACTIVE 등)와 소문자 입력 응답을 기록.

## R-03. 본인 대상 작업(삭제·상태 변경·역할 해제) 서버 허용 여부 — 실측 필요

- **Decision**: 클라이언트는 차단하지 않고 경고 확인창을 둔다(clarify Q4). 본인 삭제 성공 시 `logout(queryClient)`(023) 호출, 본인 역할 변경 성공 시 `restoreSession()` 재호출(Q2).
- **Rationale**: 정책 미문서. `restoreSession`은 single-flight이며 `validate` 응답으로 `user`를 갱신하므로 추가 코드 없이 표시 역할이 갱신된다. 상태 `checking`으로 잠깐 바뀌므로 `RequireAuth`가 Loading을 렌더할 수 있음 → 상세 페이지 잔류를 위해 호출 후 상태 복귀까지 화면은 유지된다(RequireAuth는 `checking`에서 리다이렉트하지 않음, 023 FR-008). 실측으로 깜빡임 정도를 확인해 필요 시 `validate`만 직접 호출하는 얇은 함수(`revalidateUser`)를 auth feature에 추가하는 대안을 검토한다(023 수정 범위 최소).
- **Alternatives**: 즉시 로그아웃, 안내만 — Q2에서 기각.

## R-04. 배정된 역할 삭제 응답 — 실측 필요

- **Decision**: 삭제 확인창에 영향 안내를 넣고 서버 응답에 따른다. 성공 시 역할 캐시 제거 + 사용자 목록·상세 invalidate(사용자 `roles`가 바뀔 수 있음).
- **Rationale**: 미문서. 사용자 캐시 invalidate는 비용이 작고 불일치를 막는다.

## R-05. 15 endpoint의 인증 토큰 응답 — 실측 필요

- **Decision**: ADMIN 토큰으로 GET 4종(users, users/{id}, roles, roles/{id})·permissions GET을 먼저 호출해 200 여부를 확인하고, 403이면 010·011과 같은 "신규 컨트롤러 권한 설정" 이슈로 백엔드에 전달한 뒤 화면은 forbidden 안내로 동작하게 한다.
- **Rationale**: 2026-09-08 `GET /users`는 200이었으나 다른 신규 태그가 403이었던 이력(memory).

## R-06. 기존 역할·사용자 옵션 조회 재사용 여부

- **Decision**: 재사용하지 않고 `access-management` 안에 `useRolesQuery`를 새로 둔다.
- **Rationale**: 알람 `role-candidates`·자원 탐색기 `roles`는 배포 인프라 역할(`roleName`·areaCount)이며 RBAC `RoleResponse{id,name,permissions}`와 다른 자원. 알람 `recipient-candidates`는 조직별 수신자 후보. feature 간 import도 금지.
- **Alternatives**: shared로 승격 — 도메인 전용 코드라 shared 금지(헌장 기술 제약).

## R-07. 목록 검색·정렬·페이징 방식

- **Decision**: 전체 배열 수신 → 페이지에서 `matchesUserSearch`/`matchesRoleSearch`로 필터 → `Table useClientPagination` + `useTableSort` + `useTablePagination(pageSize 10)`. `totalCount`는 필터 결과 길이. 검색 조건 변경 시 pageIndex 0·선택 해제.
- **Rationale**: 파라미터 없음(api-contract). 005 R-11b 검증 결과(`globalFilterFn` 컬럼 변경 미반영)를 그대로 적용.
- **Alternatives**: `globalFilter` prop — 컬럼 선택 검색 불가.

## R-08. 역할명 → 역할 ID 대응

- **Decision**: `roleLookup(userRoles: string[], roles: RoleViewModel[])` → `{ name, role: RoleViewModel | null, reason?: 'missing' | 'duplicate' }[]`. `missing`·`duplicate`는 해제 버튼 없이 Tooltip 사유 표시. 부여 Select 옵션 = roles − 보유(이름 기준).
- **Rationale**: 사용자 `roles`는 이름 배열, 부여·해제는 `roleId`. 중복 이름은 첫 일치를 쓰면 잘못된 역할을 해제할 수 있어 금지.

## R-09. 오류 분류·재시도

- **Decision**: 005 `classifyZoneError` 패턴 + `conflict`(409) 추가. `NO_RETRY = {401,403,404,409}`, 그 외 1회 재시도. 조회 403 → 화면 forbidden 안내, 변경 403 → 025 토스트("권한이 없어…"). 409·기타 4xx는 서버 message 우선, 없으면 종류별 기본 문구. 비숫자 id는 요청 없이 not-found.
- **Rationale**: 403 빈 body(023 실측)로 권한·미존재 구분 불가 → 005 DIFF-011과 동일 처리. 409는 사용자 요청으로 명시 구분.

## R-10. 캐시 갱신 규칙

- **Decision** (`contracts/api-query-contract.md` §4):
  - 사용자 생성: `setQueryData(user detail)` + invalidate users list → 상세로 이동.
  - 사용자 수정: setQueryData detail + invalidate list.
  - 상태 변경·역할 부여·해제: invalidate user detail + users list(응답 Void라 재조회). 본인이면 `restoreSession()`.
  - 사용자 삭제: removeQueries detail + invalidate list. 본인이면 logout.
  - 역할 생성·수정: setQueryData role detail + invalidate roles list.
  - 역할 삭제: removeQueries role detail·permissions + invalidate roles list + users list·모든 user detail(역할명 반영).
  - 권한 추가: invalidate role permissions(roleId) + role detail(roleId) + roles list(권한 수 열).
- **Rationale**: 사용자 요청("부여·해제 후 사용자 상세·역할 정보 갱신", "권한 추가 후 권한 목록·역할 상세 갱신"). Void 응답은 setQueryData 불가.

## R-11. innogrid-ui 컴포넌트 확인 (MCP)

- `list_components`(46종) 확인. `Table` props 실측: `useClientPagination`, `pagination/setPagination`, `sorting/setSorting`, `rowSelection`, `isLoading/isError/errorMessage/emptyMessage/emptySearchMessage`, `onClickRow`, `totalCount` 필수.
- 사용: Table, Modal(`isOpen·title·size·onRequestClose·action·buttonTitle·buttonDisabled·isButtonLoading·subButton` — 005 사용 실적), AlertDialog(`type="error"`·`onClickConfirm` false 반환으로 유지), Badge(`color`: error/warning/important/normal/neutral/purple), Input, Password(`autoComplete="new-password"`), Textarea, Select, SearchInput, Button, IconButton, Tabs, Tooltip, Loading.
- 없음(직접 구현 허용, 보고 시 명시): Form, Drawer, Label(→ 로컬 `FieldLabel`), 페이지 컨테이너(Tailwind 레이아웃).
- 구현 단계에서 Modal·AlertDialog·Password·Badge `get_component_props`를 다시 확인한다(스냅샷 2026-08-27).

## R-12. 상태 Badge 매핑

- **Decision**: `ACTIVE`→`normal`(파랑, "활성"), `INACTIVE`→`neutral`("비활성"), `PENDING`→`warning`("대기"), 그 외 → `neutral` + 원문. (memory: Badge normal = 파랑.)
- **Alternatives**: ACTIVE를 success 계열 — innogrid Badge에 success 색이 문서화되어 있지 않아 `normal` 사용.

## R-13. 메뉴 아이콘

- **Decision**: `src/shared/assets/icons/menu/access.svg` 신규(24px viewBox, 기존 `asset.svg`의 stroke 규격·색 상속 방식 복제). 형태: 자물쇠 또는 사용자+방패 단순 라인.
- **Rationale**: Figma LNB(14:179909)에 권한 관리 항목이 없어 확정 자산이 없다. 아이콘 파일 1개로 격리해 디자인 확정 시 교체.

## R-14. 라우트·breadcrumb

- **Decision**: `pageHandles`: `/access/users` → `['CMP','권한 관리','사용자']`, `/access/permissions` → `[...,'권한']`, `/access/roles` → `[...,'역할']`. 상세: `access/users/:userId` → `[...,'사용자','상세']` title "사용자 상세", `access/roles/:roleId` → `[...,'역할','상세']` title "역할 상세". `specs/002-layout-redesign/contracts/routes.md`에 5행 추가. LNB 활성은 prefix 매칭으로 자동.

## R-15. 테스트 범위

- **Decision**: `node:test`로 순수 함수만: `accessMapper`(정상·id 누락·status 미정의·permissions 두 형태·비허용 형태), `roleLookup`(정상·missing·duplicate), `userSearch`/`roleSearch`. 화면·API는 quickstart 수동 시나리오.
- **Rationale**: 저장소에 컴포넌트 테스트 러너가 없고 신규 패키지 금지.
