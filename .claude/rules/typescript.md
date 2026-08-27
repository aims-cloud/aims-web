---
paths:
  - "src/**/*.{ts,tsx}"
---

# TypeScript 규칙

## 타입 안정성

`any` 사용을 지양한다.

타입을 알 수 없는 외부 값은 `unknown`을 우선 사용한다.

예:

```ts
function parseResponse(value: unknown) {
  // 타입 검증 후 사용
}
```

---

## 타입 단언

다음과 같은 강제 타입 단언을 최소화한다.

```ts
value as SomeType
```

실제 타입을 보장하거나 Type Guard를 사용하는 방법을 우선 검토한다.

---

## API 타입

API 요청 및 응답 타입을 명확하게 정의한다.

예:

```ts
interface GetUsersParams {
  page: number;
  size: number;
}

interface GetUsersResponse {
  items: User[];
  total: number;
}
```

Swagger 또는 OpenAPI 기반 생성 타입이 존재한다면 동일 타입을 다시 선언하지 않는다.

---

## Domain Model과 DTO

API Response 타입과 화면에서 사용하는 Domain Model이 반드시 동일할 필요는 없다.

필요하다면 다음처럼 분리한다.

```text
UserResponse
    ↓
mapper
    ↓
User
```

API 구조가 화면 전체로 직접 전파되지 않도록 고려한다.

---

## interface와 type

객체의 명확한 계약은 `interface` 사용을 우선 검토한다.

다음은 `type`이 적합하다.

- Union
- Intersection
- Utility Type 조합
- Literal Type

단, 기존 프로젝트 규칙이 있다면 기존 스타일을 따른다.

---

## Enum

단순 문자열 집합을 표현하기 위해 불필요한 TypeScript `enum`을 만들지 않는다.

다음과 같은 Union Type을 우선 검토한다.

```ts
type UserStatus = 'ACTIVE' | 'INACTIVE';
```

또는:

```ts
const USER_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;
```

---

## Nullable

`null`과 `undefined`를 불필요하게 동시에 허용하지 않는다.

다음 타입을 습관적으로 만들지 않는다.

```ts
string | null | undefined
```

실제 API와 도메인 정책을 기준으로 정의한다.

---

## 함수

복잡하거나 외부에 노출되는 함수는 반환 타입을 명확하게 정의한다.

함수 이름은 동작을 표현해야 한다.

---

## Type Guard

외부 값 또는 Union Type을 판별해야 하는 경우 Type Guard 사용을 고려한다.

예:

```ts
function isUser(value: unknown): value is User {
  // 검증 로직
}
```

---

## 타입 중복

동일한 도메인 타입을 여러 위치에서 중복 정의하지 않는다.

다만 역할이 다른 타입까지 억지로 하나로 합치지 않는다.