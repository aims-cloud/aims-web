# Contract: Navigation 인터랙션 모션

**대상**: `src/features/navigation/components/NavigationItem.tsx`의 LNB 행(1depth 그룹 · 2depth 리프)과 그 하위 그룹 래퍼.

**근거**: research R-014. 모든 수치는 `@innogrid/ui@0.0.54` 설치본 CSS 실측값이며 Figma 14:179909에는 hover/press 정의가 없다(R-014-1).

---

## 1. 상태 우선순위

행은 아래 순서로 하나의 표현만 갖는다. 위가 강하다.

1. `active` (리프 선택) — `bg-gray-50` + `font-bold text-brand`
2. `pressed` (마우스 누름 중) — 글자색 `--color-brand`
3. `hover`
4. `ancestor` (조상 그룹) — `font-bold text-gray-900`
5. `normal`

**선택된 리프에는 hover 배경을 덧입히지 않는다**(R-014-8-2). 선택 배경 `gray-50`이 hover 배경 `gray-25`보다 진하므로 덧입히면 약해 보인다.

---

## 2. hover

| 대상 | normal | hover | 전환 |
|---|---|---|---|
| 행 배경 (비선택 행) | 없음 | `--color-gray-25` (#F2F2F2) | `background-color 200ms ease-in-out` |
| 행 글자색 (`normal` 행) | `--color-gray-600` | `--color-gray-900` | `color 150ms ease-in-out` |
| 행 글자색 (`ancestor` 그룹) | `--color-gray-900` | 변화 없음 | — |
| chevron 색 | `--color-gray-500` | `--color-gray-900` | `background-color 150ms ease-in-out` |
| 1depth 메뉴 아이콘 | 원본 다색 | **변화 없음** (R-014-5) | — |

hover는 행 전체(`<button>` / `<a>`)가 트리거다. 아이콘·라벨 개별 hover는 없다.

---

## 3. press (`:active`)

| 대상 | 표현 | 전환 |
|---|---|---|
| 행 글자색 | `--color-brand` (#268EFF) | `color 150ms ease-in-out` |
| 행 배경 | hover 배경 유지 | — |

값 선택 근거: 설치본 규약은 "press = primary 글자색"이며, 이 화면의 primary는 `#268EFF`다(R-014-3). 설치본이 쓰는 `#0066FF`를 그대로 쓰면 선택 상태 색과 충돌한다.

크기 변화(scale)·리플·그림자는 **만들지 않는다**. 설치본에 그런 규약이 없다.

---

## 4. chevron 회전 (그룹 행)

`<img src>` 2장 교체 → **단일 글리프 mask + background-color**로 바꾼다(R-014-4).

```
mask: url(chevron-normal.svg) no-repeat center / contain;
background-color: <색>;
transition: rotate 150ms ease-in-out, background-color 150ms ease-in-out;
```

전환 대상은 `transform`이 아니라 **`rotate`**다. Tailwind 4의 `rotate-180`은 `transform: rotate(...)`가 아니라 독립 속성 `rotate: 180deg`를 낸다(브라우저 실측, 2026-09-21). `transform`을 전환하면 각도는 바뀌지만 애니메이션이 걸리지 않는다.

| 상태 | transform | background-color |
|---|---|---|
| 접힘 | `rotate: none` (0deg) | `--color-gray-500` |
| 펼침 | `rotate: 180deg` | `--color-gray-900` |
| 접힘 + hover | `rotate: none` (0deg) | `--color-gray-900` |

`chevron-open.svg`는 참조가 사라진다 → 삭제.

---

## 5. 그룹 펼침 / 접힘

자식 `<ul>`을 감싸는 래퍼를 CSS grid로 전환한다(R-014-6).

| 상태 | `grid-template-rows` | 지속시간 |
|---|---|---|
| 펼침 | `1fr` | `250ms ease-in-out` |
| 접힘 | `0fr` | `200ms ease-in-out` |

- 래퍼는 `display:grid; overflow:hidden`.
- 자식 `<ul>`은 `min-height:0` (grid 아이템 기본 `min-height:auto`가 0fr 축소를 막는다).
- 자식은 **항상 마운트**된다. 접힘 상태의 래퍼에 `inert`를 부여해 링크가 포커스·클릭 대상이 되지 않게 한다.
- 기존 `aria-expanded`는 그룹 `<button>`에 그대로 유지한다.

---

## 6. `prefers-reduced-motion`

```css
@media (prefers-reduced-motion: reduce) {
  /* 이 증분이 도입한 transition/animation만 0s로 */
}
```

상태 표현(색·배경·회전 각도·펼침 여부)은 그대로 유지하고 **전환 시간만 제거**한다. 설치본 컴포넌트의 모션에는 손대지 않는다(R-014-7).

---

## 7. 변하지 않는 것

이 계약은 시각 전환만 추가한다. 아래는 002 본계약 그대로다.

- 라우팅 동작(FR-008/FR-009), 다중 펼침(FR-010), 선택 판정(FR-011), 조상 자동 펼침(FR-012), 초기 접힘(FR-013)
- 행 높이(44/40px), 패딩, radius 4, 폰트 크기 13px
- 선택 상태 표현(`gray-50` 배경 + `#268EFF` Bold + 말줄임)
- Header, PlatformSelector, 메뉴 데이터, 라우터
