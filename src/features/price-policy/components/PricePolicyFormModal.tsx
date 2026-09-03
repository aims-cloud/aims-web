import { useState } from 'react'
import { Button, DateField, Modal, type DateValue } from '@innogrid/ui'
import { CATALOG_ITEMS, RESOURCE_PRICE_ITEMS } from '../mocks/priceItems'
import {
  getCatalogPrice,
  getResourcePrice,
  parseDateText,
} from '../model/pricePolicyPresentation'
import { isDraftSubmittable } from '../model/pricePolicyValidation'
import type { PricePolicy, PricePolicyDraft, ResourceType } from '../types/pricePolicy'
import CatalogPriceEditor from './CatalogPriceEditor'
import ResourcePriceEditor from './ResourcePriceEditor'

// 입력 필드 라벨 — innogrid-ui Label은 MCP에 문서화되지 않아 사용하지 않는다
// (constitution I, 005 선례). Figma 입력 필드_타이틀(13px SemiBold + red/500 필수 마크) 재현.
function FieldLabel({ children }: { children: string }) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      <span className="text-[13px] font-semibold text-red-500">*</span>
    </div>
  )
}

interface PricePolicyFormModalProps {
  mode: 'create' | 'edit'
  /** edit 모드에서 기존 적용일·가격을 미리 채운다(FR-016). 이름은 편집 대상이 아니다. */
  target?: PricePolicy
  onClose: () => void
  /** isDraftSubmittable 통과 시에만 호출된다 — repository 반영은 페이지 책임. */
  onSubmit: (draft: PricePolicyDraft) => void
}

/** create: 가격 6개 기본값 0(FR-011) / edit: 기존 값 프리필, 행 없음은 0. */
function initialDraft(target?: PricePolicy): PricePolicyDraft {
  return {
    effectiveDate: target !== undefined ? parseDateText(target.effectiveDate) : null,
    resourcePrices: RESOURCE_PRICE_ITEMS.map((item) => ({
      resourceType: item.resourceType,
      hourlyPrice: target !== undefined ? (getResourcePrice(target, item.resourceType) ?? 0) : 0,
    })),
    catalogPrices: CATALOG_ITEMS.map((item) => ({
      catalogId: item.catalogId,
      hourlyPrice: target !== undefined ? (getCatalogPrice(target, item.catalogId) ?? 0) : 0,
    })),
  }
}

/**
 * 가격 정책 생성·편집 모달 (생성: Figma 10:106006 — width 720, 이름 입력 없음(FR-010).
 * 편집 모달은 Figma 미정의로 생성 모달 구조를 재사용한다 — spec Clarifications, 005 선례).
 *
 * 적용일 필수 + 모든 가격이 0 이상 정수일 때만 주 버튼이 활성된다(FR-011/012 —
 * 과거 날짜·기간 충돌 검증은 하지 않는다). 제목·포커스 트랩은 Modal 내장(FR-021).
 * 열 때마다 조건부 마운트되므로 입력 상태는 닫힘과 함께 폐기된다(005 선례).
 */
export default function PricePolicyFormModal({ mode, target, onClose, onSubmit }: PricePolicyFormModalProps) {
  const [draft, setDraft] = useState<PricePolicyDraft>(() => initialDraft(target))

  const handleChangeResourcePrice = (resourceType: ResourceType, value: number) => {
    setDraft((prev) => ({
      ...prev,
      resourcePrices: prev.resourcePrices.map((price) =>
        price.resourceType === resourceType ? { ...price, hourlyPrice: value } : price,
      ),
    }))
  }

  const handleChangeCatalogPrice = (catalogId: string, value: number) => {
    setDraft((prev) => ({
      ...prev,
      catalogPrices: prev.catalogPrices.map((price) =>
        price.catalogId === catalogId ? { ...price, hourlyPrice: value } : price,
      ),
    }))
  }

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '가격 정책 생성' : '가격 정책 편집'}
      size={{ width: 720 }}
      onRequestClose={onClose}
      action={() => onSubmit(draft)}
      buttonTitle={mode === 'create' ? '생성' : '확인'}
      buttonDisabled={!isDraftSubmittable(draft)}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <FieldLabel>적용일</FieldLabel>
          <DateField
            type="date"
            startDate={draft.effectiveDate}
            onChange={(date: DateValue) => setDraft((prev) => ({ ...prev, effectiveDate: date }))}
            placeholder="YYYY-MM-DD"
          />
        </div>
        <ResourcePriceEditor values={draft.resourcePrices} onChangePrice={handleChangeResourcePrice} />
        <CatalogPriceEditor values={draft.catalogPrices} onChangePrice={handleChangeCatalogPrice} />
      </div>
    </Modal>
  )
}
