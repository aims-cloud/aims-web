---
paths:
  - "src/**/*.{ts,tsx}"
---

# 아키텍처 규칙

## 기능 중심 구조

기능 또는 도메인 단위로 코드를 구성한다.

특정 기능에서만 사용하는 코드는 해당 feature 내부에 위치시킨다.

예:

```text
features/user/
├── api/
├── components/
├── hooks/
├── model/
├── types/
└── utils/
```

---

## 의존성 방향

기본 의존성 방향은 다음과 같다.

```text
app
 ↓
pages
 ↓
features
 ↓
shared
```

다음 의존성을 만들지 않는다.

- `shared → features`
- `features → pages`
- `features → app`

하위 계층이 상위 계층에 의존하지 않도록 한다.

---

## app

`src/app`에는 애플리케이션 전체 설정을 배치한다.

예:

- Router
- Provider
- Error Boundary
- 애플리케이션 초기화
- 전역 설정

비즈니스 로직을 `app`에 넣지 않는다.

---

## pages

`pages`는 라우팅 단위 화면을 담당한다.

Page 컴포넌트는 가능하면 다음 역할만 담당한다.

- Feature 조합
- Layout 구성
- URL Parameter 연결
- 페이지 단위 상태 연결

세부 비즈니스 로직은 Feature 내부에 배치한다.

---

## features

도메인 또는 사용자 기능별 코드를 관리한다.

예:

```text
features/
├── auth/
├── user-management/
├── dashboard/
└── resource-monitoring/
```

Feature 내부에는 해당 기능에서만 필요한 코드를 배치한다.

---

## shared

`shared`에는 도메인에 종속되지 않는 공통 코드를 배치한다.

예:

- Button
- Modal
- Input
- API Client
- 날짜 Format
- 공통 Hook

`UserTable`, `ServerStatusCard`처럼 특정 도메인 의미를 가지는 컴포넌트를 shared에 배치하지 않는다.

---

## 공통화 기준

코드가 단순히 비슷하다는 이유만으로 즉시 공통화하지 않는다.

다음 조건을 고려한다.

- 여러 기능에서 실제로 사용되는가
- 도메인에 종속되지 않는가
- 동일한 책임을 가지는가
- 향후 독립적으로 변경될 가능성이 낮은가

공통화로 인해 API가 지나치게 복잡해지면 중복을 허용할 수 있다.

---

## 순환 의존성

Feature와 Shared 간 순환 의존성이 발생하지 않도록 한다.

순환 의존성이 발견되면 책임과 계층을 다시 검토한다.

---

## Barrel Export

과도한 `index.ts` 기반 Barrel Export를 만들지 않는다.

Barrel Export로 인해 순환 의존성이 발생하거나 코드 추적이 어려워지면 직접 import를 사용한다.