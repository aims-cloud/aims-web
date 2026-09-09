import { AlertDialog } from '@innogrid/ui'
import type { RemoveMembersResult } from '../hooks/useVsgMutations'
import type { GroupMember } from '../types/virtualServerGroup'

interface MemberDetachDialogProps {
  /** null이면 닫힘 */
  targets: GroupMember[] | null
  /**
   * VSG-API-UI-DIFF-010: network-map 캐시에서 계산한 관련 UI 간선 개수. 캐시가 없으면 null(개수 미표시, 추측 금지).
   */
  edgeCount: number | null
  isPending: boolean
  /** 순차 해제 결과 — 부분 실패를 전체 성공으로 표시하지 않는다(VSG-API-UI-DIFF-025) */
  result: RemoveMembersResult | null
  onConfirm: (targets: GroupMember[]) => void
  onClose: () => void
}

/**
 * 가상서버 소속 해제 확인 (FR-034·FR-072). 그룹 소속만 해제하며 가상서버 자체는 삭제하지 않는다
 * (VSG-API-UI-DIFF-024: VM 삭제 API 미호출). 단건 DELETE를 순차 호출하고 첫 실패에서 중단한다.
 */
export default function MemberDetachDialog({
  targets,
  edgeCount,
  isPending,
  result,
  onConfirm,
  onClose,
}: MemberDetachDialogProps) {
  if (targets === null) return null

  if (result !== null && result.failed !== null) {
    const failedName = targets.find((t) => t.memberId === result.failed?.memberId)?.name ?? result.failed.memberId
    return (
      <AlertDialog
        isOpen
        type="error"
        title="가상서버 소속 해제"
        confirmButtonText="닫기"
        onClickClose={onClose}
        onClickConfirm={onClose}
      >
        {result.done.length === 0
          ? `해제되지 않았습니다. '${failedName}' 처리 중 오류: ${result.failed.message}`
          : `${result.done.length}대 해제 완료, '${failedName}' 처리 중 오류로 중단했습니다: ${result.failed.message}. 이후 항목은 해제되지 않았습니다.`}
      </AlertDialog>
    )
  }

  return (
    <AlertDialog
      isOpen
      type="error"
      title="가상서버 소속 해제"
      confirmButtonText={isPending ? '해제 중…' : '해제'}
      cancelButtonText="취소"
      onClickClose={() => {
        if (!isPending) onClose()
      }}
      onClickConfirm={() => {
        // AlertDialog는 onClickConfirm이 false를 반환하면 닫지 않는다(confirm = Radix Action). 닫힘은 페이지가 성공 시 수행한다
        if (!isPending) onConfirm(targets)
        return false
      }}
    >
      {`선택한 가상서버 ${targets.length}대의 그룹 소속을 해제하시겠습니까? 가상서버는 삭제되지 않습니다.`}
      {edgeCount !== null && edgeCount > 0 && ` 이 가상서버에 연결된 연결 ${edgeCount}개도 함께 사라집니다.`}
    </AlertDialog>
  )
}
