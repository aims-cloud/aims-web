# Spec 기반 개발 규칙

## 기본 원칙

기능 개발은 가능한 경우 Spec을 기준으로 진행한다.

`specs/` 디렉터리에 관련 명세가 존재하는지 먼저 확인한다.

---

## 역할 구분

Spec은 다음을 정의한다.

> 무엇을 구현할 것인가

`CLAUDE.md`와 `.claude/rules/`는 다음을 정의한다.

> 어떻게 구현할 것인가

두 역할을 혼동하지 않는다.

예:

Spec:

```text
사용자는 사용자 목록을 검색할 수 있어야 한다.
```

Rule:

```text
검색 조건은 URL Search Params로 관리한다.
서버 데이터는 TanStack Query를 사용한다.
```

---

## 개발 흐름

새로운 기능을 구현할 때 다음 순서를 따른다.

1. 사용자의 요청 확인
2. 관련 Spec 확인
3. 기존 코드 구조 분석
4. 기존 공통 컴포넌트 확인
5. 관련 UI 문서 확인
6. 관련 API 명세 확인
7. 구현 범위 파악
8. 구현
9. 검증

---

## 기존 코드 분석

구현 전에 관련 Feature가 이미 존재하는지 확인한다.

확인할 항목:

- 디렉터리 구조
- 기존 Components
- Hooks
- API
- Query Key
- Type
- Zustand Store
- 공통 UI Component

기존 구조가 존재한다면 동일한 패턴을 우선 사용한다.

---

## 요구사항 추측 금지

명세에 없는 중요한 기능을 임의로 추가하지 않는다.

특히 다음 내용을 추측하지 않는다.

- 사용자 권한
- API 구조
- Validation 정책
- Pagination 정책
- 삭제 정책
- 업무 프로세스
- 서버 동작
- 데이터 형식

---

## Figma / UI Document

MCP를 통해 UI 문서를 확인할 수 있다면 구현 전에 관련 화면을 확인한다.

다음을 확인한다.

- Layout
- Component
- Typography
- Spacing
- 사용자 Interaction
- 상태별 UI
- Empty State
- Loading State
- Error State

UI 문서를 그대로 하나의 거대한 컴포넌트로 구현하지 않는다.

기능과 책임을 기준으로 적절하게 컴포넌트를 분리한다.

---

## Swagger / API Document

API MCP가 연결되어 있는 경우 실제 API 명세를 확인한다.

프론트엔드에서 API 인터페이스를 추측하지 않는다.

확인해야 할 항목:

- Endpoint
- Method
- Query Parameter
- Path Parameter
- Request Body
- Response
- Nullable
- Enum
- Error Response

---

## Spec과 Figma

Spec은 기능 요구사항을 우선 설명한다.

Figma 또는 UI Document는 화면 표현과 Interaction을 설명한다.

둘 중 하나만 보고 전체 요구사항을 판단하지 않는다.

---

## 기존 코드 우선

Spec에 구현 방식이 명시되어 있지 않다면 프로젝트의 기존 패턴을 따른다.

새로운 아키텍처나 라이브러리를 임의로 도입하지 않는다.

---

## 정보 충돌

다음 정보가 서로 충돌할 수 있다.

- 사용자 요청
- Spec
- Figma
- UI Document
- Swagger
- 현재 코드

충돌이 발생하면 조용히 임의 결정하지 않는다.

어떤 내용이 충돌하는지 명확하게 설명한다.

단, 구현에 영향을 주지 않는 사소한 차이는 기존 코드와 프로젝트 패턴을 기준으로 합리적으로 처리할 수 있다.

---

## 구현 범위

요청받은 Feature와 직접 관련된 범위만 수정한다.

기능 구현을 이유로 프로젝트 전체를 임의로 리팩터링하지 않는다.

---

## 검증

구현 후 가능한 경우 다음을 확인한다.

1. Spec 충족 여부
2. Figma/UI 일치 여부
3. Swagger/API 일치 여부
4. TypeScript 오류
5. ESLint 오류
6. 관련 테스트
7. Production Build