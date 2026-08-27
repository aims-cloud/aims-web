---
paths:
  - "src/**/*.{ts,tsx}"
---

# 디자인 시스템 사용 규칙

## 기본 원칙

이 프로젝트의 UI 구현은 `innogrid-ui` 디자인 시스템을 최우선으로 사용한다.

UI를 구현하기 전에 반드시 MCP로 연결된 `innogrid-ui` 문서를 확인한다.

컴포넌트 이름, Props, Variant, 사용법을 추측하지 않는다.

---

## 컴포넌트 사용 우선순위

UI 구현 시 다음 우선순위를 따른다.

1. 기존 프로젝트에서 사용 중인 innogrid-ui 컴포넌트
2. innogrid-ui MCP에서 제공되는 컴포넌트
3. 프로젝트의 기존 공통 컴포넌트
4. 위 방법으로 구현할 수 없는 경우에만 직접 구현

innogrid-ui에 동일한 목적의 컴포넌트가 존재하는데
HTML + Tailwind로 새롭게 구현하지 않는다.

---

## Figma와 innogrid-ui의 역할

Figma는 다음의 기준이다.

- 화면 구조
- 배치
- 크기
- 상태
- 사용자 인터랙션
- 시각적 결과

innogrid-ui는 다음의 기준이다.

- 실제 사용할 UI 컴포넌트
- Component API
- Props
- Variant
- Size
- 상태 표현
- 디자인 토큰

UI 구현 시 Figma에서 보이는 요소를 먼저 분석하고
innogrid-ui MCP에서 대응되는 컴포넌트를 찾는다.

---

## 구현 전 컴포넌트 매핑

화면 구현 전에 다음과 같이 대응 관계를 파악한다.

예:

Figma 요소 → innogrid-ui 컴포넌트

- 사용자 프로필 → 대응 컴포넌트 검색
- 아이콘 버튼 → 대응 Button/IconButton 검색
- Navigation Item → 대응 Navigation/Menu 컴포넌트 검색
- Dropdown → 대응 Dropdown/Menu 컴포넌트 검색
- Tooltip → 대응 Tooltip 컴포넌트 검색

실제 컴포넌트 이름은 MCP에서 확인한다.

추측하여 이름을 만들어 사용하지 않는다.

---

## 직접 구현 제한

다음과 같은 직접 구현은 대응되는 innogrid-ui 컴포넌트가 없는 경우에만 허용한다.

```tsx
<button className="...">
  ...
</button>
```

```tsx
<input className="..." />
```

```tsx
<div className="..." onClick={...}>
  ...
</div>
```

Button, Input, Checkbox, Select, Menu 등 의미 있는 UI 요소는
innogrid-ui 존재 여부를 먼저 확인한다.

---

## Tailwind 사용 범위

Tailwind는 주로 다음 용도로 사용한다.

- Layout
- 배치
- Grid
- Flex
- Page-level spacing

innogrid-ui 컴포넌트 자체의 디자인을 Tailwind로 재구현하지 않는다.

특히 다음 스타일을 임의로 덮어쓰지 않는다.

- Color
- Typography
- Border
- Radius
- Component Height
- Component State

필요한 표현이 있다면 먼저 innogrid-ui의 Props 또는 Variant를 확인한다.

---

## 디자인 시스템 확장

innogrid-ui로 구현할 수 없는 UI가 발견되면 바로 직접 구현하지 않는다.

먼저 다음을 확인한다.

1. 동일 목적의 기존 컴포넌트 존재 여부
2. 다른 Variant로 구현 가능한지
3. Composition으로 구현 가능한지
4. 기존 프로젝트에 Wrapper Component가 존재하는지

모두 불가능한 경우에만 별도 구현을 검토한다.

---

## 금지 사항

다음을 금지한다.

- MCP 확인 없이 innogrid-ui API 추측
- 존재할 것 같은 컴포넌트 이름을 임의로 import
- innogrid-ui 컴포넌트를 Tailwind로 동일하게 재구현
- 디자인 시스템에 존재하는 Button/Input/Menu 등을 직접 구현
- Figma만 보고 디자인 시스템을 무시한 UI 작성
- innogrid-ui를 import만 하고 실제 UI는 직접 구현하는 형태