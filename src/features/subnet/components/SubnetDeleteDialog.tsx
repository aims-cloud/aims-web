import { AlertDialog } from '@innogrid/ui'
import type { SubnetViewModel } from '../types/subnet'

interface SubnetDeleteDialogProps {
  /** 삭제 확인 대상. null이면 렌더하지 않는다. */
  target: SubnetViewModel | null
  isPending: boolean
  onConfirm: (target: SubnetViewModel) => void
  onClose: () => void
}

/**
 * 서브넷 삭제 확인 대화상자 — Figma 미정의로 디자인 시스템 표준
 * AlertDialog를 직접 렌더한다(clarification Q2, 005 선례).
 *
 * SUBNET-API-UI-DIFF-011: `DELETE /network/subnets/{id}` 1회만 호출. 할당·예약 IP 보유 시 서버 정책은 미기재 →
 *   거부(4xx message)는 025 공통 토스트가 안내하고 다이얼로그를 유지한다(onClickConfirm이 false를 반환하면 AlertDialog가 닫지 않음,
 *   닫힘은 페이지가 성공 시 수행). **프런트가 IP 해제·삭제를 임의 실행하지 않는다.**
 */
export default function SubnetDeleteDialog({ target, isPending, onConfirm, onClose }: SubnetDeleteDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="서브넷 삭제"
      confirmButtonText={isPending ? '삭제 중…' : '삭제'}
      cancelButtonText="취소"
      onClickConfirm={() => {
        if (!isPending) onConfirm(target)
        return false
      }}
      onClickClose={() => {
        if (!isPending) onClose()
      }}
    >
      {`'${target.cidr}' 서브넷을 삭제하시겠습니까? 할당·예약된 IP 주소는 함께 삭제되지 않으며, 남아 있으면 서버가 삭제를 거부할 수 있습니다.`}
    </AlertDialog>
  )
}
