# Data Model: 가격 정책 UI

파일: `src/features/price-policy/types/pricePolicy.ts` (+ mocks). Clarifications(2026-09-03)·research.md R-1/R-5 기준.

## 원칙: Money

- 가격은 **0 이상의 정수 number**(원, KRW, VAT 별도). 소수·음수·NaN·무한대 없음(Clarifications).
- 문자열로 계산하지 않는다 — 저장·계산은 number, 표시만 `formatKrw`(천 단위 콤마 + "원"은 컬럼/단위 라벨 측).
- 별도 Money 타입 대신 `hourlyPrice: number`에 위 불변식을 주석으로 명시(불필요한 추상화 금지).

## Entities

### ResourceType (union)

```ts
type ResourceType = 'vcore' | 'memory' | 'disk'
```

### ResourcePrice

| 필드 | 타입 | 제약 | 비고 |
|------|------|------|------|
| resourceType | ResourceType | 필수·유일 | 행 식별 |
| displayName | string | 필수 | 'Vcore' / '메모리' / '디스크' (Figma 표기) |
| unit | string | 필수 | '1 Core' / '1 GB' / '1 GB' |
| hourlyPrice | number | 0 이상 정수 | 1시간당 가격(원, VAT 별도) |

### CatalogPrice

| 필드 | 타입 | 제약 | 비고 |
|------|------|------|------|
| catalogId | string | 필수·유일 | 'rocky-catalog-01' 등 slug |
| catalogName | string | 필수 | 'Rocky catalog 01' / 'CentOS_7.9(기본OS)' / 'RedHat8(64bit)' |
| hourlyPrice | number | 0 이상 정수 | 1시간당 가격(원, VAT 별도) |

### PricePolicy

| 필드 | 타입 | 제약 | 비고 |
|------|------|------|------|
| id | string | 필수·유일 | fixture: `price-policy-${Date.now()}`(012 선례) |
| name | string | 필수 | 생성 시 `가격 정책 YYYY-MM-DD` 임시 생성(Clarifications) — **편집 불가** |
| effectiveDate | string | 필수, `YYYY-MM-DD` | date 단일 입력(R-1d — datetime 아님) |
| creator | string | 필수 | fixture 고정값(예: '관리자') |
| createdAt | string | 필수, `YYYY-MM-DD HH:mm:ss` | 생성 시각(012 `toFullText`) |
| resourcePrices | ResourcePrice[] | 길이 3 고정 | vcore/memory/disk 각 1행 |
| catalogPrices | CatalogPrice[] | 길이 3 고정 | 카탈로그 3종 각 1행 |

- 값 없음(레거시 fixture의 선택 필드 부재)은 표시 계층에서 "-" 처리(FR-002) — 타입은 필수 유지하되 목록 표시 함수가 빈 문자열/누락 방어.

### PricePolicyDraft (Modal 편집 상태)

| 필드 | 타입 | 제약 | 비고 |
|------|------|------|------|
| effectiveDate | Date \| null | null=미입력(제출 불가) | DateField `startDate` 직결 |
| resourcePrices | { resourceType, hourlyPrice: number }[] | 길이 3 | 초기값 0(create) / 기존값(edit). NaN 가능(제출 불가) — 아래 구현 확정 참조 |
| catalogPrices | { catalogId, hourlyPrice: number }[] | 길이 3 | 동일 |

> **구현 확정(2026-09-03)**: 설치본 NumberField 런타임은 빈 입력을 `Number('') = 0`으로 보고해
> "빈 값" 상태가 표현 불가하고, `-` 단독 등 비정상 입력은 NaN으로 올라온다. 따라서 Draft 가격은
> `number | null`이 아닌 **`number`(NaN 허용)** 로 확정 — `isValidPrice`(정수·0 이상)가 NaN·음수·소수를
> 모두 차단하므로 FR-011/012의 제출 불가 조건은 동일하게 성립한다.

- name·creator·createdAt은 Draft에 없음(이름 편집 불가 — FR-016, 생성 규칙은 repository 책임).

## Validation (`model/pricePolicyValidation.ts` — 순수 함수)

```ts
isValidPrice(v: number | null): v is number
// Number.isInteger(v) && v >= 0  (null·음수·소수·NaN·Infinity → false)

isDraftSubmittable(draft: PricePolicyDraft): boolean
// effectiveDate !== null && 모든 resourcePrices/catalogPrices의 hourlyPrice가 isValidPrice
```

→ Modal `buttonDisabled = !isDraftSubmittable(draft)` (FR-012).

## 고정 항목 fixture (`mocks/priceItems.ts` — FR-024)

```ts
RESOURCE_PRICE_ITEMS: { resourceType, displayName, unit }[]   // 3종 고정
CATALOG_ITEMS: { catalogId, catalogName }[]                   // 3종 고정
```

- 에디터·표·Draft 초기화가 이 배열에서 파생 — 향후 API 교체 시 이 파일만 대체. 추가·삭제 UI 없음.

## Repository (`repository/pricePolicyRepository.ts`)

```ts
interface PricePolicyRepository {
  listPolicies(): PricePolicy[]                      // 참조 안정(useSyncExternalStore)
  getPolicyById(id: string): PricePolicy | null
  createPolicy(draft: PricePolicyDraft): PricePolicy // 이름 '가격 정책 YYYY-MM-DD'·id·creator·createdAt 부여, 목록 앞에 추가
  updatePolicy(id: string, draft: PricePolicyDraft): PricePolicy | null // 적용일·가격만 갱신(이름 불변)
  removePolicy(id: string): void
  subscribe(listener: () => void): () => void        // 변경 통지(012 선례)
}
```

- 동기 호출·네트워크/지연 흉내 금지. fixture 구현(`fixturePricePolicyRepository`)은 module `let` 배열 + `emitChange`. 페이지 주입: `const pricePolicyRepository: PricePolicyRepository = fixturePricePolicyRepository` 한 줄(API 전환 지점).

## State Transitions

- 생성: Draft(유효) → createPolicy → 목록 반영 + **새 정책 rowSelection 선택**(FR-013) → 하단 패널 표시.
- 수정: 선택/상세 → edit Modal(기존 값 프리필) → updatePolicy → 구독 통지로 목록·패널·상세 즉시 반영.
- 삭제: 확인 다이얼로그 확정 → removePolicy → 목록: 선택·패널 초기화 / 상세: 목록 이동(FR-019).
