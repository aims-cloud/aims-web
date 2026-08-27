---
paths:
  - "src/**/*.{ts,tsx}"
---

# 상태 관리 규칙

상태의 성격에 따라 관리 도구를 구분한다.

## 상태 선택 우선순위

다음 순서로 상태 관리 방법을 검토한다.

1. Local State
2. URL State
3. Server State
4. Global Client State

필요 이상으로 전역 상태를 만들지 않는다.

---

## TanStack Query

서버에서 가져오는 데이터는 기본적으로 TanStack Query를 사용한다.

예:

- 사용자 목록
- 사용자 상세
- Dashboard 데이터
- 서버 설정
- 서버 자원 상태

서버 데이터를 Zustand에 다시 복사하여 관리하지 않는다.

---

## Zustand

여러 컴포넌트 또는 페이지가 공유해야 하는 클라이언트 상태에 사용한다.

예:

- Sidebar 상태
- 전역 UI Preference
- 여러 화면에서 공유되는 클라이언트 상태

하나의 거대한 Store를 만들지 않는다.

기능 또는 역할에 따라 Store 분리를 검토한다.

---

## Local State

하나의 컴포넌트 또는 가까운 컴포넌트 트리에서만 사용하는 상태는 `useState` 또는 `useReducer`를 사용한다.

예:

```tsx
const [open, setOpen] = useState(false);
```

단순 Modal 열림 여부 같은 상태를 이유 없이 Zustand에 넣지 않는다.

---

## Derived State

기존 상태로 계산할 수 있는 값은 별도의 상태로 저장하지 않는다.

---

## URL State

다음 상태는 URL Search Params 사용을 우선 검토한다.

- Pagination
- 검색어
- 정렬
- Filter
- Tab

예:

```text
/users?page=2&keyword=kim&status=active
```

새로고침이나 URL 공유 후에도 유지되어야 하는 상태는 컴포넌트 state에만 저장하지 않는다.

---

## 중복 상태 금지

동일한 정보를 다음과 같이 여러 위치에 중복 저장하지 않는다.

```text
TanStack Query Cache
+
Zustand
+
useState
```

각 데이터의 Source of Truth를 명확하게 유지한다.