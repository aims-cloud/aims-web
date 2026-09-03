# Data Model: 청구 금액 UI

파일: `src/features/billing-charge/types/billingCharge.ts` (+ mocks). Clarifications(2026-09-03)·research R-5/R-6 기준.

## 원칙: 금액

- 모든 금액은 **정수 number(원, KRW)**. 표시할 때만 원화 포맷(`formatKrwUnit` — 천 단위 콤마 + '원' suffix, Figma R-1a) 적용. UI 컴포넌트 내부에서 부동소수점 계산을 하지 않는다.
- **권위값 vs 파생값(R-6)**: `usageAmount`·`vatAmount`·`finalAmount`·`Invoice.summary`는 fixture 권위값(재계산 금지). **보정 금액(합계)만** `sumSignedAmounts(adjustments)`로 파생.

## Entities

### BillingStatus (union)

```ts
type BillingStatus = 'unconfirmed' | 'confirmed'
```
- 표시 라벨: 미확정 / 확정 (plain text — R-2). 전이: unconfirmed → confirmed 단방향(확정 취소 없음 — Clarifications).

### BillingCharge

| 필드 | 타입 | 제약 | 비고 |
|------|------|------|------|
| id | string | 필수·유일 | fixture: `billing-charge-###` |
| deploymentZone | string | 필수 | 배포영역(검색 대상) |
| billingMonth | string | 필수, `YYYY-MM` | 월 필터·날짜값 정렬 대상 |
| usageAmount | number | 권위값 | 이용 금액(원) |
| vatAmount | number | 권위값 | 부가세(원) |
| finalAmount | number | 권위값 | 실 청구 금액(원) — 보정 CRUD로 변하지 않음 |
| status | BillingStatus | 필수 | |
| adjustments | BillingAdjustment[] | 0~n | 보정 목록(세션 CRUD 대상) |

- 목록·상세의 "보정 금액" = `sumSignedAmounts(adjustments)` 파생(저장 필드 아님).
- 값 없음 표시("-")는 presentation 계층 방어(FR-002).

### BillingAdjustment

| 필드 | 타입 | 제약 | 비고 |
|------|------|------|------|
| id | string | 필수·유일 | `billing-adjustment-${Date.now()}` |
| chargeId | string | 필수 | 소속 청구 |
| direction | 'increase' \| 'decrease' | 필수 | 증액/감액 |
| amount | number | **정수 · > 0** | 절댓값(0원 불허 — Clarifications) |
| reason | string | 필수(공백 불가) | 사유(검색 대상) |
| attachment | BillingAttachment \| null | 선택 | |
| createdAt / updatedAt | string | `YYYY-MM-DD HH:mm:ss` | 012 toFullText 재사용 |

- `signedAmount(adjustment) = direction === 'decrease' ? -amount : amount` — 표시·정렬용 파생(FR-026).

### BillingAttachment

| 필드 | 타입 | 비고 |
|------|------|------|
| name | string | 파일명 |
| size | number | bytes(FileInput files가 요구하는 최소 형태) |
| mimeType | string | 표시·메타 전용 |
| localFile | File \| null | 세션에서 새로 선택한 실제 File(업로드 없음) |

- fixture 첨부는 메타데이터만(downloadUrl 없음) — 다운로드는 callback seam(FR-034). 임의 원격 URL 금지.

### Invoice (읽기 전용)

| 필드 | 타입 | 비고 |
|------|------|------|
| chargeId | string | 1:1 |
| billingMonth / deploymentZone | string | 제목 3줄(R-1b) |
| summary | { usageAmount; vatAmount; totalAmount } | **권위값** — 청구서의 보정 금액 카드는 여기 저장하지 않고 항상 `sumSignedAmounts(charge.adjustments)` 파생으로 표시한다(FR-016 — 이중 소스 불일치 방지, analyze 2026-09-03) |
| departmentRows | InvoiceDepartmentRow[] | 부서명·serverCount·catalog·cpu·memory·disk·total(원) — Total 행은 렌더 시 합산(표시 전용 집계는 정산 로직 아님, Figma Total 행) |
| detailRows | InvoiceDetailRow[] | 부서명·서버명·카탈로그(이름/단가)·CPU(vCore/단가)·Memory(GB/단가)·기간·Disk(GB/단가)·기간·비용 5종 |
| history | { month: string; amount: number }[] | 최근 1년 12포인트(차트) |

- 빈 케이스: departmentRows/detailRows/history가 빈 배열인 fixture 1건 포함(FR-020 검증).

### BillingAdjustmentDraft (Modal 상태)

| 필드 | 타입 | 비고 |
|------|------|------|
| direction | 'increase' \| 'decrease' | 기본 'increase'(Figma '+') |
| amount | number | NumberField — 빈 입력은 0으로 보고됨(014 확정), 검증이 차단 |
| reason | string | |
| attachment | File \| BillingAttachment \| null | edit 프리필은 기존 메타 유지, 새 선택 시 File 교체 |

## Validation (`model/billingAdjustmentValidation.ts` — 순수 함수)

```ts
isValidAdjustmentAmount(v: number): boolean   // Number.isInteger(v) && v > 0 — 0원·소수·NaN·음수 false
isAdjustmentDraftSubmittable(draft): boolean  // isValidAdjustmentAmount(amount) && reason.trim() !== ''
```
- 서버 규칙 확인 시 변경 가능하도록 분리(Clarifications). 첨부는 검증 무관(선택 — FR-029).

## Repository (`repository/billingChargeRepository.ts`)

```ts
interface BillingChargeRepository {
  listCharges(): BillingCharge[]                       // 참조 안정(useSyncExternalStore)
  getChargeById(id: string): BillingCharge | null
  getInvoice(chargeId: string): Invoice | null         // 읽기 전용
  confirmCharge(id: string): BillingCharge | null      // status만 confirmed로(권위값 불변) — 이미 확정이면 no-op
  createAdjustment(chargeId: string, draft: BillingAdjustmentDraft): BillingAdjustment | null
  updateAdjustment(chargeId: string, adjustmentId: string, draft: BillingAdjustmentDraft): BillingAdjustment | null
  removeAdjustment(chargeId: string, adjustmentId: string): void
  subscribe(listener: () => void): () => void
}
```

- 동기·네트워크/지연 흉내 금지. fixture 구현은 module `let` + emitChange(012/014 패턴) — 보정 변경 시 해당 charge 객체와 배열을 새 참조로 교체. **usageAmount/vatAmount/finalAmount는 어떤 변경 경로에서도 수정하지 않는다(R-6)**. 확정 청구에 대한 보정 변경 호출은 방어적으로 무시(UI가 선행 차단).
- 페이지 주입 한 줄: `const billingChargeRepository: BillingChargeRepository = fixtureBillingChargeRepository`.

## State Transitions

- 보정 생성/편집/삭제(미확정 청구만): draft 검증 → repository 반영 → 구독 통지로 보정 목록·보정 금액(합계) 즉시 갱신. 삭제 후 보정 선택 초기화(FR-033).
- 확정: 다이얼로그 확정 → confirmCharge → 상태 텍스트·버튼 비활성·보정 CRUD 잠금 즉시 반영(FR-025).
- Row 선택 변경: 하단 패널 재마운트(`key={chargeId}`) → 상세 탭 복귀·보정 선택/검색 초기화(FR-010).
