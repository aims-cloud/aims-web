import { useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@innogrid/ui'
import PricePolicyDeleteDialog from '../../features/price-policy/components/PricePolicyDeleteDialog'
import PricePolicyDetailContent from '../../features/price-policy/components/PricePolicyDetailContent'
import PricePolicyFormModal from '../../features/price-policy/components/PricePolicyFormModal'
import { fixturePricePolicyRepository } from '../../features/price-policy/repository/fixturePricePolicyRepository'
import type { PricePolicyRepository } from '../../features/price-policy/repository/pricePolicyRepository'
import type { PricePolicy, PricePolicyDraft } from '../../features/price-policy/types/pricePolicy'
import ContentCard from '../../shared/components/ContentCard'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-023, contracts C-1). */
const pricePolicyRepository: PricePolicyRepository = fixturePricePolicyRepository

/**
 * 가격 정책 상세 (Figma 10:107057, specs/014-price-policy US5~US7).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - repository를 구독해 같은 세션의 수정이 즉시 반영된다(FR-017, Edge Case).
 * - 직접 URL 진입을 지원하며, 존재하지 않는 policyId는 안내와 목록 링크를 표시한다(FR-015).
 */
export default function PricePolicyDetailPage() {
  const navigate = useNavigate()
  const { policyId } = useParams()
  const policies = useSyncExternalStore(
    pricePolicyRepository.subscribe,
    pricePolicyRepository.listPolicies,
  )
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<PricePolicy | null>(null)

  const policy = policies.find((item) => item.id === policyId) ?? null

  if (policy === null) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 가격 정책입니다.</p>
        <Link to="/billing/price-policy" className="text-[13px] text-status-positive underline">
          가격 정책 목록으로 이동
        </Link>
      </div>
    )
  }

  /** 수정 확정 — 구독 통지로 이 화면이 즉시 갱신된다(FR-016/017). */
  const handleSubmitEdit = (draft: PricePolicyDraft) => {
    pricePolicyRepository.updatePolicy(policy.id, draft)
    setIsEditOpen(false)
  }

  /** 삭제 확정 — 목록으로 이동한다(FR-019). */
  const handleConfirmDelete = (target: PricePolicy) => {
    pricePolicyRepository.removePolicy(target.id)
    setDeleteTarget(null)
    navigate('/billing/price-policy')
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" onClick={() => setIsEditOpen(true)}>
          편집
        </Button>
        <Button color="secondary" onClick={() => setDeleteTarget(policy)}>
          삭제
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <PricePolicyDetailContent policy={policy} />
      </ContentCard>
      {isEditOpen && (
        <PricePolicyFormModal
          mode="edit"
          target={policy}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleSubmitEdit}
        />
      )}
      <PricePolicyDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
