import { AlertDialog } from '@innogrid/ui'
import type { NetworkZoneViewModel } from '../types/networkZone'

interface NetworkZoneDeleteDialogProps {
  /** 삭제 확인 대상. null이면 렌더하지 않는다. */
  target: NetworkZoneViewModel | null
  isPending: boolean
  onConfirm: (target: NetworkZoneViewModel) => void
  onClose: () => void
}

/**
 * 삭제 확인 다이얼로그 — Figma 미정의로 디자인 시스템 표준
 * AlertDialog를 직접 렌더한다(clarification Q3, research.md R-6).
 *
 * NETWORK-ZONE-API-UI-DIFF-002: DELETE /network/zones/{zoneId} 연동. 결과는 025 공통 토스트가 알리고
 *   실패 시 다이얼로그를 유지한다(onClickConfirm이 false를 반환하면 AlertDialog가 닫지 않음 — 닫힘은 페이지가 성공 시 수행).
 * NETWORK-ZONE-API-UI-DIFF-003: 하위 서브넷·인터페이스가 있어 서버가 거부하면 message를 안내할 뿐,
 *   프런트가 하위 자원을 연쇄 삭제하지 않는다.
 */
export default function NetworkZoneDeleteDialog({ target, isPending, onConfirm, onClose }: NetworkZoneDeleteDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="네트워크 구역 삭제"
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
      {`'${target.name}' 네트워크 구역을 삭제하시겠습니까? 소속 서브넷·인터페이스는 함께 삭제되지 않으며, 남아 있으면 서버가 삭제를 거부할 수 있습니다.`}
    </AlertDialog>
  )
}
