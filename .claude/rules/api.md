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