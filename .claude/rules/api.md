---
paths:
  - "src/**/api/**/*.ts"
  - "src/**/api/**/*.tsx"
  - "src/shared/api/**/*.ts"
---

# API 개발 규칙

## 기본 원칙

API 호출을 React UI 컴포넌트에 직접 작성하지 않는다.

다음과 같은 코드를 지양한다.

```tsx
function UserPage() {
  useEffect(() => {
    fetch('/api/users');
  }, []);

  return ...
}
```

API 계층을 분리한다.

---

## Feature API 구조

예:

```text
features/user/
└── api/
    ├── get-users.ts
    ├── get-user.ts
    ├── create-user.ts
    └── update-user.ts
```

프로젝트 기존 패턴이 있다면 해당 구조를 우선한다.

---

## API 명세

Swagger 또는 OpenAPI 문서가 존재하면 반드시 확인한다.

다음을 임의로 추측하지 않는다.

- Endpoint
- HTTP Method
- Request Body
- Query Parameter
- Path Parameter
- Response
- Nullable
- Enum
- Error Response

---

## API Client

프로젝트에 기존 API Client가 있다면 반드시 재사용한다.

예:

- Axios Instance
- Fetch Wrapper
- 인증 Interceptor
- Error Handler

기능마다 새로운 Axios Instance를 생성하지 않는다.

---

## TanStack Query

조회 성격의 서버 데이터는 Query를 사용한다.

서버 데이터를 변경하는 요청은 Mutation을 사용한다.

예:

```ts
useQuery()
useMutation()
```

---

## Query Key

Query Key는 일관된 구조로 관리한다.

가능하면 Query Key Factory 패턴을 사용한다.

예:

```ts
export const userKeys = {
  all: ['users'] as const,

  lists: () => [...userKeys.all, 'list'] as const,

  list: (params: UserListParams) =>
    [...userKeys.lists(), params] as const,

  detail: (id: string) =>
    [...userKeys.all, 'detail', id] as const,
};
```

---

## Mutation 이후 Cache 처리

Mutation 이후 실제로 변경된 데이터와 관련된 Query만 갱신한다.

필요에 따라:

- `invalidateQueries`
- `setQueryData`
- Optimistic Update

등을 검토한다.

전체 Query Cache를 무분별하게 초기화하지 않는다.

---

## Error

HTTP 오류를 정상 데이터처럼 처리하지 않는다.

프로젝트에 공통 Error 타입이나 Error Handler가 있다면 기존 구조를 따른다.

---

## UI와 API 분리

UI 컴포넌트가 API Response 구조를 과도하게 알지 않도록 한다.

필요한 경우 API 응답을 Domain Model로 변환하는 Mapper를 사용한다.

---

## Mutation 결과 토스트

서버 데이터를 변경하는 Mutation의 성공·실패 알림은 공통 계층(`src/shared/notification/mutationToast.ts`, specs/025-common-mutation-toast)이 담당한다.

- 변경 mutation에는 `meta: mutationToast({ success, failure })`로 작업별 문구를 선언한다(opt-in). 선언이 없으면 토스트가 뜨지 않는다.
- 컴포넌트·훅에서 `useToast`를 직접 호출해 mutation 결과를 알리거나 inline 완료·실패 문구를 추가하지 않는다. 화면은 `isPending`으로 중복 제출을 막고 `mutate(vars, { onSuccess })`에서 닫기·이동만 처리한다.
- 실패 시 모달·다이얼로그·draft를 유지한다. 필드 검증 오류는 폼 영역에, 부분 실패 상세는 결과 영역에 표시하고 토스트는 요약만 담는다.
- 문구는 `toastMessages.created/updated/deleted/saved('{대상}')`, `toastMessages.failed('{작업}')`을 기본으로 쓰고 조사가 어색하면 최종 문구를 직접 지정한다. 비동기 접수 응답은 "완료" 대신 `{ status: 'neutral', message: '요청이 접수되었습니다.' }`.
- 여러 요청으로 된 작업은 mutationFn 하나로 묶어 결과를 resolve하고 `success` 함수에서 전체/부분(issue)/실패를 판정한다.
- 로그인·토큰 갱신·조회 목적 POST는 meta를 선언하지 않는다. HTTP Client에서 method 기준 일괄 토스트를 만들지 않는다.
- 401·Abort·이전 세션 오류는 공통 계층이 생략하고, 5xx 내부 문구는 노출하지 않는다.

```ts
useMutation({
  mutationFn: (body) => createThing(body).then(mapThing),
  meta: mutationToast({ success: toastMessages.created('대상'), failure: toastMessages.failed('대상 생성') }),
  onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: thingKeys.list }) },
})
```
