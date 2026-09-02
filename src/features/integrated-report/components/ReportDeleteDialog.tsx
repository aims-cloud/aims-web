import { AlertDialog } from '@innogrid/ui'
import type { IntegratedReport } from '../types/report'

interface ReportDeleteDialogProps {
  /** 삭제 확인 대상 — null이면 닫힘 */
  report: IntegratedReport | null
  onClose: () => void
  onConfirm: (report: IntegratedReport) => void
}

/**
 * 보고서 삭제 확인 (AlertDialog — 설치본 검증 research R-2).
 * 즉시 삭제하지 않고 확인을 거친다(FR-016).
 */
export default function ReportDeleteDialog({ report, onClose, onConfirm }: ReportDeleteDialogProps) {
  if (report === null) return null
  return (
    <AlertDialog
      isOpen
      type="error"
      title="보고서 삭제"
      confirmButtonText="삭제"
      cancelButtonText="취소"
      onClickClose={onClose}
      onClickConfirm={() => onConfirm(report)}
    >
      {`'${report.title}' 보고서를 삭제하시겠습니까? 삭제된 보고서는 복구할 수 없습니다.`}
    </AlertDialog>
  )
}
