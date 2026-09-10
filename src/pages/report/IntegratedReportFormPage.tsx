import { Button } from '@innogrid/ui'
import { useNavigate, useParams } from 'react-router-dom'
import ReportEmptyState from '../../features/integrated-report/components/ReportEmptyState'
import ReportForm from '../../features/integrated-report/components/ReportForm'
import { draftFromReport, emptyDraft } from '../../features/integrated-report/model/reportPresentation'
import { fixtureReportRepository } from '../../features/integrated-report/repository/fixtureReportRepository'
import type { ReportRepository } from '../../features/integrated-report/repository/reportRepository'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-021, contracts C-1). */
const reportRepository: ReportRepository = fixtureReportRepository

interface IntegratedReportFormPageProps {
  mode: 'create' | 'edit'
}

/**
 * 통합 보고서 생성/수정 폼 페이지 (Figma 10:97196, specs/012-integrated-report).
 * 생성 `/report/integrated/new` · 수정 `/report/integrated/:reportId/edit`.
 * 저장 시 fixture repository의 세션 상태만 변경하고 해당 상세로 이동한다(FR-013·015).
 */
export default function IntegratedReportFormPage({ mode }: IntegratedReportFormPageProps) {
  const navigate = useNavigate()
  const { reportId } = useParams()
  const editingReport =
    mode === 'edit' && reportId !== undefined ? reportRepository.getReportById(reportId) : null

  // 수정 대상이 fixture에 없음(직접 URL 접근·세션 초기화) — 안내 후 목록 복귀 동선(contracts C-2)
  if (mode === 'edit' && editingReport === null) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 px-6 pb-6">
        <ReportEmptyState message="존재하지 않는 보고서입니다. 목록에서 보고서를 선택해주세요." />
        <Button color="secondary" onClick={() => navigate('/report/integrated')}>
          목록으로
        </Button>
      </div>
    )
  }

  const handleSubmit = (draft: Parameters<ReportRepository['createReport']>[0]) => {
    if (mode === 'create') {
      const created = reportRepository.createReport(draft)
      navigate(`/report/integrated/${created.id}`)
      return
    }
    if (editingReport !== null) {
      const updated = reportRepository.updateReport(editingReport.id, draft)
      navigate(`/report/integrated/${updated?.id ?? editingReport.id}`)
    }
  }

  const handleCancel = () => {
    if (mode === 'edit' && editingReport !== null) {
      navigate(`/report/integrated/${editingReport.id}`)
      return
    }
    navigate('/report/integrated')
  }

  return (
    <ReportForm
      mode={mode}
      initialDraft={editingReport !== null ? draftFromReport(editingReport) : emptyDraft()}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
    />
  )
}
