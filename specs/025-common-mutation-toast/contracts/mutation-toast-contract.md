# 공통 Mutation 토스트 계약·사용 지침

구현 위치(2026-09-09): `src/shared/notification/mutationToast.ts`(정책·문구·MutationCache), `src/shared/notification/toastOpener.ts`(React 밖 → 토스트 연결점), `src/shared/notification/ToastBridge.tsx`(ToastProvider 안에서 `useToast().open` 등록), `src/app/queryClient.ts`(`mutationCache: createMutationCache()`), `src/app/providers.tsx`(`ToastProvider` + `ToastBridge`).

## 1. 규칙

1. 변경 mutation은 `meta: mutationToast({...})`로 문구를 선언한다. 선언하지 않으면 토스트가 뜨지 않는다(opt-in). 로그인·토큰 갱신·조회 목적 POST는 선언하지 않는다.
2. 컴포넌트에서 `useToast`를 직접 호출해 mutation 결과를 알리지 않는다(중복 표시 방지). 화면은 `isPending`으로 중복 제출을 막고, `mutate(vars, { onSuccess })`로 닫기·이동·선택 초기화만 처리한다.
3. 실패 시 모달·다이얼로그·draft를 유지한다. inline 실패 문구를 추가하지 않는다. 예외: 필드 검증 오류(폼 영역), 부분 실패 상세(결과 다이얼로그).
4. 여러 요청으로 된 작업은 mutationFn 하나로 묶어 결과 객체를 resolve하고, `success` 함수에서 전체/부분/0건을 판정한다. 개별 요청마다 토스트를 띄우지 않는다.
5. 성공 토스트는 API 성공 직후(MutationCache onSuccess → mutation onSuccess 순서) 표시되며 재조회 완료를 기다리지 않는다. 재조회 실패는 화면의 조회 오류 표시가 담당한다.
6. 5xx·MappingError·예상 밖 예외는 기본 문구만 노출한다. `ApiError.body`·stack을 토스트에 넣지 않는다.

## 2. 타입

```ts
interface MutationToastMeta<TData = unknown, TVariables = unknown> {
  success: string | null | ((data: TData, variables: TVariables) => ToastOutcome | string | null)
  failure: string | false
}
interface ToastOutcome { message: string; status?: 'positive' | 'issue' | 'negative' | 'neutral' }

function mutationToast<TData, TVariables>(meta: MutationToastMeta<TData, TVariables>): MutationMeta
const toastMessages: { created(t): string; updated(t): string; deleted(t): string; saved(t): string; failed(action): string }
function withSubjectParticle(noun: string): string   // '그룹' → '그룹이', '정책' → '정책이', '데이터' → '데이터가'
function toUserErrorMessage(error: unknown, fallback: string): string
function isSilentMutationError(error: unknown): boolean  // Abort · StaleSession · 401
```

`declare module '@tanstack/react-query' { interface Register { mutationMeta: { toast?: MutationToastMeta } } }`로 `meta.toast`가 타입 검사된다.

## 3. 사용 예

```ts
// 단순 생성
useMutation({
  mutationFn: (input: GroupInput) => createGroup(toGroupRequest(input)).then(mapGroup),
  meta: mutationToast({ success: toastMessages.created('가상서버 그룹'), failure: toastMessages.failed('가상서버 그룹 생성') }),
  onSuccess: async (created) => { /* 캐시 갱신만 */ },
})

// 인자 기반 문구
meta: mutationToast<unknown, string[]>({
  success: (_data, serverIds) => `가상서버 ${serverIds.length}대가 그룹에 추가되었습니다.`,
  failure: toastMessages.failed('가상서버 추가'),
})

// 부분 실패(순차 요청) — mutationFn은 결과를 resolve, success에서 상태 판정
meta: mutationToast<RemoveMembersResult, string[]>({
  success: (result, ids) => {
    if (result.failed === null) return `가상서버 ${result.done.length}대의 그룹 소속이 해제되었습니다.`
    if (result.done.length === 0) return { status: 'negative', message: toastMessages.failed('가상서버 소속 해제') }
    return { status: 'issue', message: `${ids.length}대 중 ${result.done.length}대만 소속이 해제되었습니다. 나머지는 해제되지 않았습니다.` }
  },
  failure: toastMessages.failed('가상서버 소속 해제'),
})

// 맥락별 문구(같은 훅을 다른 작업으로 사용) — 훅이 meta 인자를 받는다
useDeletePolicies({ success: null, failure: '복제된 정책을 정리하지 못했습니다. 목록에서 삭제해주세요.' })

// 비동기 접수 응답
meta: mutationToast({ success: { message: '요청이 접수되었습니다.', status: 'neutral' } as ToastOutcome ... })  // 함수형으로 반환
```

## 4. 예외 처리

| 상황 | 동작 |
|---|---|
| 성공 토스트 불필요(취소 정리 등) | `success: null` |
| 실패를 화면이 직접 상세 표시 | `failure: false` (부분 실패 다이얼로그처럼 토스트 요약도 원하면 success 함수에서 issue 반환) |
| 401 | 공통 인증 계층이 로그인 이동 → 토스트 생략 |
| 403 | "권한이 없어 요청을 처리할 수 없습니다." |
| status 0 | "서버에 연결할 수 없습니다. 네트워크 상태를 확인해주세요." |
| AbortError / StaleSessionError | 생략 |
| ToastBridge 미마운트 | 표시 불가, DEV console.warn |

## 5. innogrid-ui AlertDialog 주의

`onClickConfirm`이 `false`를 반환하면 다이얼로그가 닫히지 않는다(확인 버튼이 Radix Action이라 기본은 닫힘). 확인 다이얼로그는 `return false`로 두고 페이지가 성공 시 `target=null`로 닫는다 — 실패 시 다이얼로그가 유지되고 토스트가 알린다. Promise를 반환하면 로딩 상태를 내장 처리한다.
