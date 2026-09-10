import { Link, useParams } from 'react-router-dom'
import UsageAnalysisPanel from '../../features/usage-amount/components/UsageAnalysisPanel'
import UsageSummarySection from '../../features/usage-amount/components/UsageSummarySection'
import { fixtureUsageAmountRepository } from '../../features/usage-amount/repository/fixtureUsageAmountRepository'
import type { UsageAmountRepository } from '../../features/usage-amount/repository/usageAmountRepository'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-024, contracts C-1). */
const usageAmountRepository: UsageAmountRepository = fixtureUsageAmountRepository

/**
 * 이용 금액 현황 상세 (Figma 10:114109, specs/016 US4~US7).
 *
 * - breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더한다.
 * - 요약 카드·차트의 모든 값은 fixture 권위값 표시(재계산 0건 — SC-004).
 * - 존재하지 않는 scopeId는 안내와 목록 링크를 표시한다(FR-007).
 */
export default function UsageAmountDetailPage() {
  const { scopeId } = useParams()
  const detail = scopeId !== undefined ? usageAmountRepository.getDetail(scopeId) : null

  if (detail === null) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 이용 금액 현황입니다.</p>
        <Link to="/billing/usage-amount" className="text-[13px] text-status-positive underline">
          이용 금액 현황 목록으로 이동
        </Link>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <UsageSummarySection detail={detail} />
      <div className="flex flex-col pt-2">
        {/* scopeId 변경(다른 대상 진입) 시 탭·기간을 초기화한다 */}
        <UsageAnalysisPanel key={detail.scopeId} detail={detail} />
      </div>
    </div>
  )
}
