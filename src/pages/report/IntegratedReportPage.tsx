import { useState, useSyncExternalStore } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@innogrid/ui'
import ReportCardMenu from '../../features/integrated-report/components/ReportCardMenu'
import ReportDeleteDialog from '../../features/integrated-report/components/ReportDeleteDialog'
import ReportListPanel from '../../features/integrated-report/components/ReportListPanel'
import ReportPreview from '../../features/integrated-report/components/ReportPreview'
import { fixtureReportRepository } from '../../features/integrated-report/repository/fixtureReportRepository'
import type { ReportRepository } from '../../features/integrated-report/repository/reportRepository'
import type { IntegratedReport } from '../../features/integrated-report/types/report'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-021, contracts C-1). */
const reportRepository: ReportRepository = fixtureReportRepository

/**
 * 보고서 > 통합 보고서 — 목록+미리보기 마스터-디테일 (Figma 10:105049·10:95554,
 * specs/012-integrated-report). `/report/integrated`와 `/report/integrated/:reportId` 겸용.
 * 선택 상태의 단일 소스는 URL(:reportId)이다(research R-11).
 * breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더한다.
 */
export default function IntegratedReportPage() {
  const navigate = useNavigate()
  const { reportId } = useParams()
  const reports = useSyncExternalStore(reportRepository.subscribe, reportRepository.listReports)
  const selectedId = reportId ?? null
  const selectedReport = selectedId === null ? null : reportRepository.getReportById(selectedId)
  const notFound = selectedId !== null && selectedReport === null
  const [deleteTarget, setDeleteTarget] = useState<IntegratedReport | null>(null)

  const handleConfirmDelete = (report: IntegratedReport) => {
    reportRepository.removeReport(report.id)
    setDeleteTarget(null)
    // 선택 중이던 보고서 삭제 시 미리보기를 빈 상태로 전환한다(FR-016)
    if (report.id === selectedId) {
      navigate('/report/integrated')
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 px-6 pb-6">
      <div>
        <Button color="primary" size="medium" onClick={() => navigate('/report/integrated/new')}>
          보고서 생성
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 gap-4">
        <ReportListPanel
          reports={reports}
          selectedId={selectedId}
          onSelectReport={(report) => navigate(`/report/integrated/${report.id}`)}
          renderCardMenu={(report) => (
            <ReportCardMenu
              report={report}
              onEdit={(target) => navigate(`/report/integrated/${target.id}/edit`)}
              onDelete={setDeleteTarget}
            />
          )}
        />
        <ReportPreview report={selectedReport} notFound={notFound} />
      </div>
      <ReportDeleteDialog
        report={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
