# Data Model: 이용 금액 현황 UI

파일: `src/features/usage-amount/types/usageAmount.ts` (+ mocks). Clarifications(2026-09-03)·research R-1/R-5 기준.

## 원칙: 금액·권위값

- 모든 금액은 **정수 number(원)**. 렌더링할 때만 원화 포맷(`formatKrwUnit` — 천 단위 콤마+'원', 값 없음 "-").
- **전부 권위값**: 이용·보정·청구(예상/확정)·증감액·증감 방향·누적 — fixture 제공 값을 그대로 표시. UI가 VAT·청구·증감·집계를 재계산하지 않는다(FR-012/024). 파생은 표시 포맷과 기간 필터뿐.

## Entities

### UsageAmountSummary (목록 행)

| 필드 | 타입 | 제약 | 비고 |
|------|------|------|------|
| id | string | 필수·유일 | Table getRowId |
| scopeId | string | 필수·유일 | 상세 라우트 식별자 — **안정 fixture ID**(Clarifications) |
| deploymentZone | string | 필수 | 링크 텍스트·검색 대상 |
| resourceType | string | 필수 | 타입 값(정렬 대상) |
| resourceTypeLabel | string | 필수 | 타입 셀 표시 텍스트(예: 'VM Ware') |
| currentMonthUsageAmount | number \| null | 권위값 | 당월 이용 금액(원) — null은 "-" |
| previousMonthChargeAmount | number \| null | 권위값 | 전월 청구 금액(원) |
| twoMonthsAgoChargeAmount | number \| null | 권위값 | 전전월 청구 금액(원) |

### ComparisonDirection (union)

```ts
type ComparisonDirection = 'increase' | 'decrease' | 'unchanged'
```
- 표기: increase ▲(빨강)·decrease ▼(파랑)·unchanged 미표시 — "전월 대비" 텍스트 병행(FR-013). fixture 명시값(재계산 금지 — Clarifications).

### MonthlyBillingSummary (월별 요약 카드 — 권위값)

| 필드 | 타입 | 비고 |
|------|------|------|
| month | string `YYYY-MM` | 카드 제목 표기 `당월 (2026. 03)` 파생은 presentation |
| usageAmount | number \| null | 이용 금액(VAT 포함) |
| adjustmentAmount | number \| null | 보정 금액(VAT 포함) |
| billedAmount | number \| null | 청구 금액(VAT 포함) |
| billingState | 'expected' \| 'confirmed' | 라벨 '청구 예상 금액'/'확정 청구 금액'(R-1c-3) |
| comparisonDirection | ComparisonDirection \| null | null=증감 미표시(Figma 3개월 전 케이스) |
| comparisonAmount | number \| null | 전월 대비 증감액(절댓값 표기) |

### CumulativeBillingSummary (누적 카드 — 권위값)

| 필드 | 타입 | 비고 |
|------|------|------|
| year | number | 카드 제목 `누적 (2026)` |
| usageAmount / adjustmentAmount / billedAmount | number \| null | 누적 3종 — billedAmount 라벨 '누적 청구 금액 (VAT 포함)' |

### UsageAnalysisKind (union) · UsageAnalysisPoint

```ts
type UsageAnalysisKind = 'detail' | 'resource' | 'virtual-server' | 'daily' | 'department' | 'purpose'
```

| Point 필드 | 타입 | 비고 |
|------|------|------|
| category | string | 차트 x축 기준값(월 'YYYY-MM' / 일 'YYYY-MM-DD' / 분류 이름) |
| amount | number | 금액(원 — 권위값) |
| month | string `YYYY-MM` \| null | **기간 필터 대상 월** — 분류형 포인트도 소속 월을 가져 모든 탭에 기간 필터가 일관 적용(R-5). null이면 필터 제외 대상 아님(항상 표시) |

- 탭별 시리즈명(툴팁 label): detail '청구 금액' / resource·virtual-server·department·purpose·daily '이용 금액'(FR-015 의미).
- 상세 탭 category는 month와 동일, 축 라벨은 'YY.MM' 포맷(R-1b).

### UsageAmountDetail

| 필드 | 타입 | 비고 |
|------|------|------|
| scopeId | string | 필수·유일 |
| deploymentZone / resourceTypeLabel | string | 대상 카드 헤더 `미사용 (VM Ware)` |
| monthlySummaries | MonthlyBillingSummary[4] | 당월·전월·전전월·3개월 전 순(권위 기준월 기반 — 시스템 시계 미사용) |
| cumulativeSummary | CumulativeBillingSummary | |
| analysesByKind | Record<UsageAnalysisKind, UsageAnalysisPoint[]> | 탭 6종 시리즈 — 빈 배열 허용(빈 상태 검증) |

## 기간 필터 (`model/usageAmountPeriod.ts` — 순수 함수)

```ts
isInvalidRange(start: Date | null, end: Date | null): boolean   // 둘 다 있고 start의 월 > end의 월
filterPointsByRange(points, start, end): UsageAnalysisPoint[]   // month가 있는 포인트만 [start, end] 양 끝 포함 비교(YYYY-MM),
                                                                // start/end가 null이면 해당 경계 미적용. 원본 불변(파생)
```

## Repository (`repository/usageAmountRepository.ts`)

```ts
interface UsageAmountRepository {
  listSummaries(): UsageAmountSummary[]        // 읽기 전용 — 참조 안정
  getDetail(scopeId: string): UsageAmountDetail | null
}
```

- 동기·읽기 전용(CRUD·구독 없음 — 013 선례). 네트워크·지연 흉내 금지. 페이지 주입 한 줄 교체.

## Fixture 요구 케이스

- 목록 12건+: 배포영역·타입 다양(정렬), 900 vs 1,000 정렬 케이스, 금액 null("-") 케이스, 대소문자 검색 케이스.
- 상세 2건+ 상세 fixture: ① 풍부한 케이스(증감 ▲/▼ 혼재·expected/confirmed 혼재·탭 6종 시리즈·12개월 상세 시리즈) ② 빈 케이스(일부 탭 시리즈 빈 배열·증감 null·일부 금액 null) — 빈 상태·"-" 검증(FR-010/021).
