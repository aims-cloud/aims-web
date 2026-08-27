---
paths:
  - "src/**/*.tsx"
  - "src/**/*.jsx"
---

# React 개발 규칙

## 컴포넌트

함수형 컴포넌트를 사용한다.

Class Component를 새로 작성하지 않는다.

컴포넌트는 하나의 명확한 책임을 가지도록 작성한다.

---

## Props

Props 타입을 명확하게 선언한다.

예:

```tsx
interface UserCardProps {
  name: string;
  email: string;
}

export function UserCard({ name, email }: UserCardProps) {
  return (
    <div>
      <strong>{name}</strong>
      <span>{email}</span>
    </div>
  );
}
```

기존 프로젝트에서 별도로 사용하지 않는다면 `React.FC`를 기본적으로 사용하지 않는다.

---

## 상태

상태는 실제 상태로 관리할 필요가 있는 값만 선언한다.

다른 state 또는 props로 계산할 수 있는 값을 별도의 state로 저장하지 않는다.

좋은 예:

```tsx
const fullName = `${firstName} ${lastName}`;
```

지양:

```tsx
const [fullName, setFullName] = useState('');

useEffect(() => {
  setFullName(`${firstName} ${lastName}`);
}, [firstName, lastName]);
```

---

## useEffect

`useEffect`를 상태 계산 용도로 남용하지 않는다.

다음과 같이 외부 시스템과 동기화할 때 사용한다.

- Event Listener
- Browser API
- Subscription
- 외부 라이브러리
- DOM 외부 시스템

---

## useMemo / useCallback

성능 문제가 확인되지 않았는데 습관적으로 사용하지 않는다.

다음 상황을 고려한다.

- 계산 비용이 실제로 높은 경우
- 참조 안정성이 필요한 경우
- Memoized Component에 전달되는 경우

---

## Custom Hook

다음 상황에서 Custom Hook 분리를 검토한다.

- 재사용되는 상태 로직
- 복잡한 이벤트 처리
- 여러 컴포넌트에서 공유되는 React 로직
- API와 UI 사이의 반복되는 연결 로직

Custom Hook 내부에 JSX를 넣지 않는다.

---

## 컴포넌트 분리

다음 상황에서는 컴포넌트 분리를 검토한다.

- 하나의 컴포넌트가 여러 독립적인 책임을 가지는 경우
- 독립적으로 재사용 가능한 UI가 존재하는 경우
- 별도의 상태와 이벤트 흐름을 가지는 경우
- JSX 구조를 이해하기 어려운 경우

단순히 100줄, 200줄을 넘었다는 이유만으로 기계적으로 분리하지 않는다.

---

## Key

리스트 렌더링 시 안정적인 고유 ID를 `key`로 사용한다.

데이터가 추가, 삭제, 정렬될 수 있는 경우 array index를 key로 사용하지 않는다.

---

## 이벤트 함수

역할이 드러나는 이름을 사용한다.

좋은 예:

```text
handleSubmit
handleDeleteUser
handleChangePassword
handleOpenModal
handlePageChange
```

지양:

```text
handler
onClickHandler
doSomething
fn
```

---

## 조건부 렌더링

복잡하게 중첩된 삼항 연산자를 피한다.

주요 상태는 early return을 우선 검토한다.

예:

```tsx
if (isLoading) {
  return <Loading />;
}

if (isError) {
  return <ErrorState />;
}

return <UserList />;
```