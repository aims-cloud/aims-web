---
paths:
  - "src/**/*.tsx"
  - "src/**/*.css"
---

# 스타일링 규칙

## Tailwind CSS

기본 스타일링 방식으로 Tailwind CSS를 사용한다.

가능하면 별도의 CSS 파일을 생성하지 않는다.

---

## Inline Style

고정값을 표현하기 위한 inline style 사용을 지양한다.

지양:

```tsx
<div style={{ marginTop: 10 }} />
```

우선:

```tsx
<div className="mt-2.5" />
```

단, 런타임에서 계산되는 동적인 값은 예외로 한다.

---

## 조건부 Class

프로젝트에 `cn`, `clsx`, `classnames` 등의 유틸리티가 있다면 기존 유틸리티를 사용한다.

예:

```tsx
className={cn(
  'rounded-md px-4 py-2',
  active && 'bg-primary'
)}
```

---

## 디자인 시스템

프로젝트에 디자인 시스템 또는 공통 UI 컴포넌트가 존재하면 우선 사용한다.

다음 요소를 화면마다 새로 구현하지 않는다.

- Button
- Input
- Select
- Modal
- Dialog
- Checkbox
- Radio
- Table
- Pagination
- Tooltip
- Badge

---

## 임의 값 사용

디자인 토큰이 존재하는 경우 임의의 색상, spacing, font-size를 추가하지 않는다.

지양:

```tsx
<div className="bg-[#123456]" />
```

기존 Tailwind Theme 또는 디자인 토큰을 우선 사용한다.

---

## Figma / UI Document

Figma 또는 UI 문서가 제공된 경우 해당 디자인을 기준으로 구현한다.

임의로 다음을 변경하지 않는다.

- 색상
- 간격
- Border Radius
- Typography
- Component Size
- Layout
- 정렬

디자인 문서에서 확인할 수 없는 값은 기존 프로젝트 디자인 패턴을 우선 참고한다.

---

## 반복 스타일

동일한 UI와 Tailwind Class 조합이 여러 곳에서 반복된다면 공통 컴포넌트화를 검토한다.

단순히 Class 문자열이 비슷하다는 이유만으로 지나치게 추상화하지 않는다.

---

## 반응형

기존 프로젝트의 breakpoint 정책을 따른다.

명세에 없는 모바일 디자인을 임의로 새롭게 설계하지 않는다.