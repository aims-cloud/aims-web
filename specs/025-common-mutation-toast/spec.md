# Feature Specification: 공통 Mutation 결과 토스트

**Feature Branch**: `025-common-mutation-toast`

**Created**: 2026-09-09

**Status**: Implemented (2026-09-09)

**Input**: User description: "생성·수정·삭제 API 결과 토스트를 특정 feature가 아닌 프로젝트 전체의 공통 기능으로 구현하고 적용한다. 기존 토스트·QueryClient·Mutation 오류 처리를 조사해 기반이 있으면 확장하고 중복 Provider·라이브러리를 추가하지 않는다. 모달 닫힘·라우트 이동에도 유지되는 위치에 Provider를 두고, TanStack Query 구조에 맞춘 공통 Mutation 알림 정책으로 작업별 성공 문구·실패 기본 문구·제외 여부를 지정한다. HTTP Client에서 일괄 토스트를 띄우지 않는다. 실제 API 성공 후에만 성공을 표시하고, 취소는 표시하지 않고, 최종 결과에 1회만 표시하며, 내부 오류·인증정보를 노출하지 않는다. 문구 규칙, 상태 처리(중복 제출 방지·draft 보존·부분 실패), 전체 feature 적용, 개발 규칙 기록, 검증·보고."

## 개요

API 연동된 모든 변경 작업(생성·수정·삭제·저장·추가·해제·확인)의 결과를 한 곳의 정책으로 사용자에게 알린다. 각 feature는 mutation에 **작업별 문구(meta)** 만 선언하고, 표시·오류 문구 선택·취소 판정·중복 방지는 공통 계층이 담당한다.

### 조사 결과 (2026-09-09)

| 항목 | 확인 결과 |
|---|---|
| 기존 공통 토스트 | 없음. `src/` 전체에 toast·window.alert·Snackbar 사용 0건 |
| innogrid-ui 토스트 | `ToastProvider`·`useToast().open({children,status,position,title,duration,showCloseButton})`·`Toast` 제공(MCP Toast 문서 + `@innogrid/ui` main export 확인). status `positive\|issue\|negative\|neutral`, 기본 bottom-right·4000ms |
| QueryClient | `src/app/queryClient.ts` `new QueryClient()` 옵션 없음 → `mutationCache` 설정 가능 |
| 공통 오류 모델 | 023 `ApiError(status,message,{code,body})`, `StaleSessionError`, `isAbortError`. envelope `success:false`는 HTTP 2xx라도 ApiError로 throw(parseResponse) |
| 기존 mutation | 알람 5개(`alarmQueries.ts`: 확인·정책 생성·수정·삭제·복제), 가상서버 그룹 6개(`useVsgMutations.ts`), 로그인 1개(`useLogin.ts`, 토스트 대상 아님) |
| 기존 알림 | 모달·다이얼로그·툴바 내 inline 오류 문구(`submitError`·`errorMessage`·`saveError`), 네트워크 맵 "저장되었습니다." 3초 안내 → 공통 토스트와 중복이므로 정리 대상 |
| 변경 API 중 조회·인증 성격 | `POST /auth/login`·`/validate`·`/refresh`(auth:'none') — 업무 변경이 아니므로 제외 |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 변경 결과 알림 (Priority: P1)

운영자가 그룹·정책을 생성/수정/삭제하면 실제 API 성공 후 "{대상}이 …되었습니다." 토스트가, 실패하면 서버가 준 사용자 문구 또는 "{작업}에 실패했습니다. 다시 시도해주세요." 토스트가 표시된다. 모달이 닫히거나 페이지가 이동해도 토스트는 유지된다.

**Independent Test**: 가상서버 그룹 생성 모달에서 저장 → 성공 토스트 + 모달 닫힘. 서버 400 응답 → 실패 토스트(서버 message) + 모달·입력값 유지.

**Acceptance Scenarios**:

1. **Given** 생성 모달 입력 완료, **When** 서버 200, **Then** 모달이 닫히고 positive 토스트 1개가 표시된다.
2. **Given** 생성 모달, **When** 서버 400 `{success:false,message}`, **Then** negative 토스트에 서버 message가 표시되고 모달·입력값이 유지된다.
3. **Given** 생성 모달, **When** 서버 500, **Then** 내부 문구 없이 "가상서버 그룹 생성에 실패했습니다. 다시 시도해주세요."가 표시된다.
4. **Given** 상세 페이지, **When** 삭제 성공 후 목록으로 이동, **Then** 목록 페이지에서 삭제 토스트가 보인다.

### User Story 2 - 중복·취소·부분 실패 (Priority: P1)

같은 버튼을 여러 번 눌러도 요청·토스트는 1회이고, 취소된 요청은 실패로 표시하지 않으며, 여러 요청으로 된 작업이 일부만 성공하면 "issue" 상태로 부분 결과를 알린다.

**Acceptance Scenarios**:

1. **Given** 저장 버튼, **When** 3회 연속 클릭, **Then** 요청 1건·토스트 1개.
2. **Given** 요청 중, **When** AbortError, **Then** 토스트 없음.
3. **Given** 가상서버 2대 소속 해제, **When** 1건 성공 후 1건 실패, **Then** "2대 중 1대만 소속이 해제되었습니다…" issue 토스트 + 다이얼로그에 실패 항목 상세 유지.

### User Story 3 - 후속 feature 재사용 (Priority: P2)

새 feature는 `useMutation({ meta: mutationToast({ success, failure }) })` 한 줄로 동일 정책을 얻는다. 규칙은 `.claude/rules/api.md`에 기록된다.

### Edge Cases

- 401: 공통 인증 계층이 로그인으로 이동시키므로 토스트 생략(중복 알림 방지). 403은 "권한이 없어 요청을 처리할 수 없습니다."
- 2xx이지만 envelope `success:false`: 공통 Client가 ApiError로 던지므로 실패 토스트.
- 성공 후 재조회(invalidate)만 실패: 성공 토스트는 이미 표시됨(API 성공 직후). 재조회 실패는 각 화면의 조회 오류 표시가 담당하며 저장 실패로 표시하지 않는다.
- 비동기 접수 응답: 현재 연동 API에 없음. 도입 시 `success`에 `{status:'neutral', message:'요청이 접수되었습니다.'}`를 지정한다.
- ToastBridge 마운트 전 알림: 표시 불가 → 개발 모드 console.warn(조용한 실패 금지).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 공통 계층은 `meta.toast`가 지정된 mutation의 **최종** 결과(재시도 종료 후)에 대해서만 토스트를 1회 표시해야 한다. meta가 없는 mutation은 표시하지 않는다(opt-in).
- **FR-002**: `ToastProvider`는 라우터·모달보다 상위(app Providers)에 1개만 두어 모달 닫힘·페이지 이동 뒤에도 토스트가 유지되어야 한다.
- **FR-003**: 성공 토스트는 mutationFn resolve 이후에만 표시한다. 로컬 draft 반영·fixture·클라이언트 검증 통과를 성공으로 표시하지 않는다.
- **FR-004**: 실패 문구 우선순위 — 403 권한 고정 문구 → status 0 네트워크 문구 → 4xx `ApiError.message` → 작업별 기본 문구. 5xx·MappingError·예상 밖 예외는 기본 문구만 표시한다(내부 상세·stack·body 미노출).
- **FR-005**: AbortError·StaleSessionError·401은 실패 토스트를 생략한다.
- **FR-006**: 작업별 meta는 성공 문구(문자열·함수·null), 실패 기본 문구(문자열·false)를 지정할 수 있어야 하며, 함수형 성공 문구는 결과·인자로 `positive|issue|neutral` 상태와 문구를 결정할 수 있어야 한다.
- **FR-007**: 문구 헬퍼는 "{대상}이/가 생성·수정·삭제·저장되었습니다.", "{작업}에 실패했습니다. 다시 시도해주세요."를 제공하고 받침에 따라 조사를 고른다. 최종 문구를 직접 지정해 덮어쓸 수 있다.
- **FR-008**: 여러 요청으로 구성된 작업(순차 소속 해제)은 요청 단위가 아닌 작업 단위로 1회 알리고, 부분 성공은 issue 상태로 표시한다.
- **FR-009**: 요청 중 중복 제출은 각 화면의 `isPending` 가드로 방지하고, 실패 시 폼 입력·맵 draft를 유지한다. 필드 검증 오류는 기존대로 필드/폼 영역에 표시한다(토스트 대상 아님).
- **FR-010**: 공통 토스트와 동일 목적의 inline 완료·실패 문구는 제거한다. 단, 부분 실패 상세(해제 다이얼로그)·필드 검증·조회 오류·권한 안내는 유지한다.
- **FR-011**: HTTP Client는 method 기준으로 토스트를 띄우지 않는다. 로그인·토큰 갱신·조회 목적 POST는 meta 미지정으로 제외한다.

### Key Entities

- **MutationToastMeta** `{ success: string | null | (data, variables) => ToastOutcome | string | null; failure: string | false }`
- **ToastOutcome** `{ message: string; status?: 'positive'|'issue'|'negative'|'neutral' }`

## 적용 대상 (2026-09-09)

| Feature | 작업 | 훅 | 성공 문구 | 실패 기본 문구 |
|---|---|---|---|---|
| 010 알람 | 알람 확인 | `useAcknowledgeAlarm` | 알람이 확인 처리되었습니다. | 알람 확인에 실패했습니다. 다시 시도해주세요. |
| 010 알람 | 정책 생성/수정/삭제 | `useCreatePolicy`/`useUpdatePolicy`/`useDeletePolicies` | 알람 정책이 생성/수정/삭제되었습니다. | 알람 정책 생성/수정/삭제에 실패했습니다. … |
| 010 알람 | 정책 복제 | `useDuplicatePolicy` | 알람 정책이 복제되었습니다. 내용을 확인한 뒤 저장해주세요. | 알람 정책 복제에 실패했습니다. … |
| 010 알람 | 복제 취소 정리 삭제 | `useDeletePolicies({success:null, failure})` | (없음 — 사용자 작업은 '취소') | 복제된 정책을 정리하지 못했습니다. 목록에서 삭제해주세요. |
| 022 그룹 | 그룹 생성/수정/삭제 | `useCreateGroup`/`useUpdateGroup`/`useDeleteGroup` | 가상서버 그룹이 생성/수정/삭제되었습니다. | 가상서버 그룹 생성/수정/삭제에 실패했습니다. … |
| 022 그룹 | 소속 추가 | `useAddMembers` | 가상서버 N대가 그룹에 추가되었습니다. | 가상서버 추가에 실패했습니다. … |
| 022 그룹 | 소속 해제(순차) | `useRemoveMembers` | N대의 그룹 소속이 해제되었습니다. / 부분: issue "M대 중 N대만 …" / 0건: negative | 가상서버 소속 해제에 실패했습니다. … |
| 022 그룹 | 네트워크 맵 저장 | `useSaveNetworkMap` | 네트워크 맵이 저장되었습니다. | 네트워크 맵 저장에 실패했습니다. … |

### 제외·특수 처리

| 항목 | 이유 |
|---|---|
| 로그인(`useLogin`)·토큰 갱신·검증 | 인증 흐름. 실패는 로그인 폼이 필드 아래 표시, 성공은 화면 이동으로 충분 |
| 복제 취소 시 정리 삭제 | 사용자 관점 작업은 '취소'라 "삭제되었습니다" 성공 토스트가 오해를 부름 → 성공 null, 실패만 전용 문구 |
| 마법사 필드 검증 오류(`submitError`) | 필드 검증은 폼 영역 표시 유지(FR-009). mutation 실패 문구만 토스트로 이동 |
| 소속 해제 다이얼로그 결과 상세 | 어떤 서버에서 중단됐는지는 토스트 길이로 담을 수 없어 다이얼로그에 유지. 토스트는 요약(issue) |
| API 미연동 UI(그룹 '동작'·정책 화면 외 Phase 1 화면 등) | 변경 API가 없어 적용 대상 아님. 각 feature Phase 2에서 meta 선언으로 적용 |
| 011 로그 관리·024 통합 토폴로지 | 조회 전용, mutation 없음 |

## Success Criteria

- **SC-001**: 적용 대상 11개 mutation 모두 meta 선언, `src/`에 inline 완료 알림·중복 실패 문구 0건(필드 검증·부분 결과 상세 제외).
- **SC-002**: 성공·서버 message 실패·5xx 기본 문구·3회 클릭 1회 요청·Abort 무표시·라우트 이동 유지·부분 실패 issue·403 권한 문구를 브라우저에서 확인.
- **SC-003**: lint·build 0 오류.

## Assumptions

- innogrid-ui ToastProvider는 여러 토스트를 동시에 쌓아 표시한다(MCP TST-SYS-MULTI). 동일 작업 반복은 화면 `isPending` 가드로 막는다.
- 서버 4xx `message`는 사용자에게 보여도 되는 문구라고 가정한다(023 실측: "이메일 또는 비밀번호가 올바르지 않습니다" 등). 5xx message는 내부 예외 문구일 수 있어 노출하지 않는다.

## Out of Scope

- Optimistic update, 토스트 큐 제한·중복 병합, 토스트 위치·지속시간 사용자 설정, 조회(useQuery) 오류의 토스트화.
