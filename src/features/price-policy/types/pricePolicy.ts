/**
 * 가격 정책 도메인 타입 (specs/014-price-policy data-model.md).
 * 가격은 0 이상의 정수 number(원, KRW, VAT 별도)다 — 소수·음수 없음(Clarifications).
 * 계산·저장은 number로만 하고 표시 포맷은 pricePolicyPresentation이 담당한다.
 */

export type ResourceType = 'vcore' | 'memory' | 'disk'

/** 자원 항목(고정 3종) — 목록은 mocks/priceItems.ts가 소유한다(FR-024). */
export interface ResourcePriceItem {
  resourceType: ResourceType
  /** Figma 표기 그대로: 'Vcore' / '메모리' / '디스크' */
  displayName: string
  /** '1 Core' / '1 GB' */
  unit: string
}

/** 카탈로그 항목(고정 3종) — 목록은 mocks/priceItems.ts가 소유한다(FR-024). */
export interface CatalogItem {
  catalogId: string
  catalogName: string
}

export interface ResourcePrice extends ResourcePriceItem {
  /** 1시간당 가격(원, VAT 별도) — 0 이상 정수 */
  hourlyPrice: number
}

export interface CatalogPrice extends CatalogItem {
  hourlyPrice: number
}

export interface PricePolicy {
  id: string
  /** 생성 시 fixture가 "가격 정책 YYYY-MM-DD"로 임시 생성 — 편집 불가(Clarifications) */
  name: string
  /** YYYY-MM-DD — 적용일 입력은 date 단일(research R-1d) */
  effectiveDate: string
  creator: string
  /** YYYY-MM-DD HH:mm:ss */
  createdAt: string
  /** 항목별 최대 1행 — 행이 없으면 해당 가격은 "값 없음"으로 표시된다(FR-002) */
  resourcePrices: ResourcePrice[]
  catalogPrices: CatalogPrice[]
}

/**
 * 생성/수정 Modal 편집 상태. 이름·생성자·생성 일시는 편집 대상이 아니라 없다(FR-016).
 * 가격은 NumberField가 보고하는 number 그대로 보관한다 — 빈 입력은 0으로 강제되고
 * '-' 단독 입력 등은 NaN으로 올라오며, 유효성 판단은 isValidPrice가 담당한다(R-5).
 */
export interface PricePolicyDraft {
  effectiveDate: Date | null
  resourcePrices: { resourceType: ResourceType; hourlyPrice: number }[]
  catalogPrices: { catalogId: string; hourlyPrice: number }[]
}
