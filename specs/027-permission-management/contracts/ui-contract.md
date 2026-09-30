# UI Contract: 권한 관리 (027)

참고 화면: 네트워크 구역 목록·상세·Form Modal·삭제 Dialog(`src/pages/network/NetworkZonePage.tsx`, `NetworkZoneDetailPage.tsx`, `src/features/network-zone/components/*`), IP 주소 상태 Badge(`src/features/ip-address/components/IpStatusBadge.tsx`).

## 1. 메뉴·라우트

`menuTree.ts` — `/asset` 그룹 다음에 추가:

```ts
{ path: '/access', label: '권한 관리', depth: 1, icon: accessIcon, children: [
  { path: '/access/users', label: '사용자', depth: 2 },
  { path: '/access/permissions', label: '권한', depth: 2 },
  { path: '/access/roles', label: '역할', depth: 2 },
]}
```

| 경로 | element | breadcrumb | title | 비고 |
|---|---|---|---|---|
| `/access/users` | `UserPage` | CMP > 권한 관리 > 사용자 | 사용자 | leaf(자동) |
| `/access/permissions` | `PermissionPage` | CMP > 권한 관리 > 권한 | 권한 | leaf. `?roleId=` 선택 동기화 |
| `/access/roles` | `RolePage` | CMP > 권한 관리 > 역할 | 역할 | leaf |
| `/access/users/:userId` | `UserDetailPage` | CMP > 권한 관리 > 사용자 > 상세 | 사용자 상세 | 수동 추가 라우트 |
| `/access/roles/:roleId` | `RoleDetailPage` | CMP > 권한 관리 > 역할 > 상세 | 역할 상세 | 수동 추가 라우트 |

모두 `RequireAuth > AuthenticatedShell` 하위. LNB 활성은 prefix 매칭. `specs/002-layout-redesign/contracts/routes.md`에 5행 추가.

## 2. 사용자 목록 (`UserPage`)

- 컨테이너 `flex h-full flex-col gap-4 px-6 pb-6`.
- **UserToolbar**: `Button` 생성(primary) · 편집 · 삭제(secondary, 선택 시 활성) | 구분선 | `Select`(검색 대상: 전체·이메일·이름·소속 기관, 140px) · `SearchInput`(260px, Enter 시 검색) · `IconButton refresh`(툴바 key 재마운트 + refetch).
- **UserTable**(`Table`): 열 이메일 · 이름 · 소속 기관 · 상태(`UserStatusBadge`) · 역할(쉼표 결합, 비면 "역할 없음") · 생성일시(`YYYY-MM-DD HH:mm`, null "-"). `useClientPagination`, pageSize 10, 정렬, 단일 선택(`useTableSelection`), `getRowId=id`, `isLoading/isError/errorMessage`(accessErrorMessage) / `emptyMessage` "등록된 사용자가 없습니다." / `emptySearchMessage` "검색 결과가 없습니다.".
- **UserBottomPanel**: 선택 시 `KeyValueTable`(이메일·이름·소속 기관·상태·역할·생성일시) + "상세 보기" → navigate.
- 검색 필터는 Table 밖(`matchesUserSearch`), 조건 변경 시 pageIndex 0·필터 밖 선택 해제.
- 조회 403: Table `isError` + errorMessage "권한이 없어 조회할 수 없습니다."(로그아웃 없음).

## 3. 사용자 상세 (`UserDetailPage`)

- 5분기: 비숫자 id → not-found / `isPending` → Loading / 404·403 → 안내 + "목록으로" 링크 / 기타 → 오류 + `다시 시도` / 성공.
- 상단 버튼: 편집 · 상태 변경 · 삭제.
- `ContentCard "상세 정보"` → `KeyValueTable`: 이메일 · 이름 · 소속 기관 · 상태(Badge) · 생성일시 · 사용자 ID. 비밀번호 항목 없음.
- `ContentCard "역할"` → **UserRolePanel**: 보유 역할 행(이름 · 해제 버튼 또는 `Tooltip` "역할 목록에서 찾을 수 없음 / 이름 중복") + 부여 영역(`Select` 미보유 역할, 역할 조회 실패 시 `isError`·비활성 + "역할 목록을 불러오지 못했습니다" · `Button 부여`, 선택 없으면 비활성).
- 본인 배지: 대상이 본인이면 제목 옆 `Badge neutral "본인"`.

## 4. 사용자 Modal·Dialog

| 컴포넌트 | 구성 | 확인 조건 |
|---|---|---|
| `UserFormModal mode="create"` | `Modal size 480`, title "사용자 생성". `FieldLabel required` + `Input`(이메일) · `Password`(초기 비밀번호, `autoComplete="new-password"`) · `Input`(이름) · `Input`(소속 기관). subButton 취소 | email·password·name trim 비어 있지 않음. `isButtonLoading=isPending` |
| `UserFormModal mode="edit"` | title "사용자 수정". 이메일 `Input disabled`(읽기 전용) · 이름 · 소속 기관. 비밀번호 없음 | name 비어 있지 않음 |
| `UserStatusDialog` | `AlertDialog type="error"?` → `type="warning"`(MCP 확인, 없으면 error) title "상태 변경". 본문: 현재 상태 Badge → `Select`(현재 제외 2개) + 본인이면 경고 문구. 확인 "변경"/"변경 중…" | 상태 선택됨. `onClickConfirm` false 반환 유지, 성공 시 닫기 |
| `UserDeleteDialog` | `AlertDialog type="error"` title "사용자 삭제". 본문 "{name} ({email}) 사용자를 삭제합니다." + 본인 경고 "본인 계정입니다. 삭제하면 현재 세션이 종료됩니다." 확인 "삭제"/"삭제 중…" | — |
| `RoleRemoveDialog`(UserRolePanel 내부) | title "역할 해제". "{roleName} 역할을 해제합니다." + 본인 경고 | — |

## 5. 역할 목록·상세

- **RolePage**: 툴바(생성·편집·삭제 | 검색 대상 전체·이름·설명 + SearchInput + refresh), `RoleTable` 열 이름 · 설명 · 권한 수, 하단 패널(이름·설명·권한 수 + 상세 보기).
- **RoleDetailPage**: 5분기. 버튼 편집 · 삭제 · "권한 관리로 이동"(→ `/access/permissions?roleId={id}`). `ContentCard "상세 정보"`(이름·설명·역할 ID) + `ContentCard "권한"` → **RolePermissionTable**(역할 상세 `permissions` 문자열 분해: 리소스 · 액션, `usePagination=false`, 빈 → `EmptyTabContent "연결된 권한이 없습니다."`).
- `RoleFormModal`(생성/수정, 이름 필수 · 설명 Textarea) · `RoleDeleteDialog`(본문 "{name} 역할을 삭제합니다. 이 역할이 부여된 사용자에게 영향을 줄 수 있습니다.").

## 6. 권한 페이지 (`PermissionPage`)

- 상단: `FieldLabel "역할"` + `Select`(useRolesQuery; 로딩 placeholder "역할 불러오는 중…", 실패 `isError`) + `Button "권한 추가"`(역할 선택 시 활성) + refresh.
- 역할 미선택: `EmptyTabContent "역할을 선택하면 권한 목록이 표시됩니다."`
- 선택 시 **RolePermissionTable**(useRolePermissionsQuery; 열 리소스 · 액션 · 설명(R-01 실측 후 설명 열 유무 확정), 로딩/오류/빈 상태). contract 오류 → "권한 데이터를 해석할 수 없습니다."
- `PermissionAddModal`: title "권한 추가 — {roleName}". `Input` 리소스(필수) · `Input` 액션(필수) · `Textarea` 설명. 확인 "추가". 중복은 서버 응답에 따름(409·4xx message 토스트, Modal 유지).
- `roleId` 쿼리: 선택 변경 시 `setSearchParams({roleId})`(replace), 목록에 없는 roleId면 미선택 + 안내 "선택한 역할을 찾을 수 없습니다."
- 수정·삭제·전체 권한 UI 없음.

## 7. 상태 표시 규칙

| 상태 | 라벨 | Badge color |
|---|---|---|
| ACTIVE | 활성 | normal(파랑) |
| INACTIVE | 비활성 | neutral |
| PENDING | 대기 | warning |
| 기타 | 원문 | neutral |

## 8. 오류·로딩 상태 요약

| 상황 | 목록 | 상세 | Modal/Dialog |
|---|---|---|---|
| 로딩 | Table isLoading | `Loading` | 버튼 로딩 |
| 빈 결과 | emptyMessage / emptySearchMessage | 권한 EmptyTabContent | — |
| 입력 검증 | — | — | 확인 비활성(요청 없음) |
| 409 | — | — | 서버 message 토스트, 유지 |
| 401 | 023 갱신→로그아웃 | 동일 | 무음 |
| 403 | Table isError "권한이 없어 조회할 수 없습니다." | 안내 + 목록 링크 | 토스트 "권한이 없어 요청을 처리할 수 없습니다.", 유지 |
| 404 | — | "존재하지 않는 …" + 목록 링크 | 토스트 |
| 네트워크/서버 | Table isError + 문구 | 오류 + 다시 시도 | 토스트, 유지 |
| 계약(MappingError) | isError "응답 형식을 해석할 수 없습니다 (field)" | 동일 | — |

## 9. 직접 구현 허용(innogrid 부재 확인)

- `FieldLabel`(Label 미문서), 페이지 컨테이너·툴바 flex 배치(Tailwind 레이아웃), 하단 패널 카드. 그 외 시각 컴포넌트 자체 구현 금지.
