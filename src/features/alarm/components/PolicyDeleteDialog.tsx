import { AlertDialog } from '@innogrid/ui'
import type { AlarmPolicyListItemViewModel } from '../types/alarm'

interface PolicyDeleteDialogProps {
  /** 삭제 확인 대상. null이면 렌더하지 않는다. */
  target: AlarmPolicyListItemViewModel | null
  isPending: boolean
  errorMessage: string | null
  onConfirm: () => void
  onClose: () => void
}

/**
 * 정책 삭제 확인 다이얼로그 — Figma 미정의로 디자인 시스템 표준 AlertDialog 사용(005 선례).
 *
 * ALARM-API-UI-DIFF-027 / ALARM-API-UI-DIFF-040 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 확정 = 닫힘 + 선택 해제(Phase 1). 정확히 1건 선택 시 활성
 * Swagger: DELETE /policies?ids= (콤마 구분 다중). 삭제가 기존 발생 이력에 미치는 영향 미기재
 * 처리: 확정 → 삭제 mutation(1건). 성공 시 목록 갱신·선택 해제·닫힘, 실패 시 다이얼로그 내 오류 유지.
 *       이력 화면은 삭제 후 응답 값을 그대로 표시(삭제 표시 추가 없음)
 * 제한: 다중 삭제 UI 는 Figma 근거 없어 1건 유지. AlertDialog 에 로딩 prop 이 없어 요청 중 문구로 안내
 */
export default function PolicyDeleteDialog({ target, isPending, errorMessage, onConfirm, onClose }: PolicyDeleteDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="알람 정책 삭제"
      confirmButtonText={isPending ? '삭제 중…' : '삭제'}
      cancelButtonText="취소"
      onClickConfirm={() => {
        if (!isPending) onConfirm()
      }}
      onClickClose={() => {
        if (!isPending) onClose()
      }}
    >
      <div className="flex flex-col gap-2">
        <span>{`'${target.name}' 알람 정책을 삭제하시겠습니까?`}</span>
        {errorMessage !== null && (
          <span role="alert" className="text-xs font-medium text-red-500">
            {errorMessage}
          </span>
        )}
      </div>
    </AlertDialog>
  )
}
