import { AlertDialog } from '@innogrid/ui'
import type { ServiceItemViewModel } from '../types/explorer'

interface CollectServiceDeleteDialogProps {
  /** 삭제 확인 대상. null이면 렌더하지 않는다. */
  target: ServiceItemViewModel | null
  isPending: boolean
  onConfirm: () => void
  onClose: () => void
}

/**
 * 수집 서비스 삭제 확인 (RESOURCE-EXPLORER-UI-DESIGN-013 — Figma 확인 UI 미정의 → 010 PolicyDeleteDialog·005 선례의 AlertDialog).
 * 계약 `DELETE services/{serviceId}` — 삭제가 기존 로그·트레이스 데이터에 미치는 영향은 미기재라 문구에 단정하지 않는다.
 * 확정 → mutation 1건, 성공 시 페이지가 닫고 목록 invalidate(공통 토스트 1회, DIFF-034 문구 "삭제되었습니다").
 */
export default function CollectServiceDeleteDialog({ target, isPending, onConfirm, onClose }: CollectServiceDeleteDialogProps) {
  if (target === null) return null
  return (
    <AlertDialog
      isOpen
      type="error"
      title="수집 서비스 삭제"
      confirmButtonText={isPending ? '삭제 중…' : '삭제'}
      cancelButtonText="취소"
      onClickConfirm={() => {
        // AlertDialog는 onClickConfirm이 false를 반환하면 닫지 않는다 — 닫힘은 성공 시 페이지가 수행
        if (!isPending) onConfirm()
        return false
      }}
      onClickClose={() => {
        if (!isPending) onClose()
      }}
    >
      {`'${target.serviceName ?? target.serviceId}'의 로그·트레이스 수집 설정을 삭제합니다. 계속하시겠습니까?`}
    </AlertDialog>
  )
}
