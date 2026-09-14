import { AlertDialog } from '@innogrid/ui'
import type { IpAddressViewModel } from '../types/ipAddress'

interface IpAddressDeleteDialogProps {
  /** 삭제 확인 대상(다중 허용). null이거나 비어 있으면 렌더하지 않는다. 부분 실패 후에는 실패 건만 남는다. */
  targets: IpAddressViewModel[] | null
  isPending: boolean
  onConfirm: (targets: IpAddressViewModel[]) => void
  onClose: () => void
}

/**
 * IP 주소 삭제 확인 대화상자 — Figma 미정의로 디자인 시스템 표준 AlertDialog를 직접 렌더한다(확립된 방식, FR-023).
 *
 * IP-ADDRESS-API-UI-DIFF-012: 일괄 삭제 endpoint가 없어 대상마다 `DELETE /{ipId}`를 순차 호출한다(useDeleteIps). 거부·실패는 025 토스트가
 *   안내하고 다이얼로그는 실패 대상만 남겨 유지한다(onClickConfirm이 false를 반환하면 AlertDialog가 닫지 않음, 닫힘은 페이지가 성공 시 수행).
 *   대상 전 목록을 표기해 다른 페이지에서 선택한(현재 화면에 보이지 않는) 항목도 삭제 대상임을 분명히 한다(plan의 "비표시 건수" 대신 —
 *   Table이 페이지 행 모델을 노출하지 않아 정확한 건수 계산이 불가, research R-15 추기).
 *   할당된(ALLOCATED) IP 삭제 정책은 미기재 → 대상에 포함될 때만 경고(Clarify Q1=A). **할당 해제·포트 삭제를 프런트가 실행하지 않는다.**
 */
export default function IpAddressDeleteDialog({ targets, isPending, onConfirm, onClose }: IpAddressDeleteDialogProps) {
  if (targets === null || targets.length === 0) return null

  const hasAllocated = targets.some((target) => target.status === 'allocated')
  const headline =
    targets.length === 1
      ? `'${targets[0].ip}' IP 주소를 삭제하시겠습니까?`
      : `'${targets[0].ip}' 외 ${targets.length - 1}건의 IP 주소를 삭제하시겠습니까?`

  return (
    <AlertDialog
      isOpen
      type="error"
      title="IP 주소 삭제"
      confirmButtonText={isPending ? '삭제 중…' : '삭제'}
      cancelButtonText="취소"
      onClickConfirm={() => {
        if (!isPending) onConfirm(targets)
        return false
      }}
      onClickClose={() => {
        if (!isPending) onClose()
      }}
    >
      <div className="flex flex-col gap-2">
        <p>{headline}</p>
        {targets.length > 1 && (
          <ul className="max-h-32 overflow-y-auto rounded bg-gray-25 px-3 py-2 text-[13px] text-gray-600">
            {targets.map((target) => (
              <li key={target.id}>
                {target.ip} <span className="text-gray-400">({target.subnetCidr})</span>
              </li>
            ))}
          </ul>
        )}
        {hasAllocated && (
          <p className="text-[13px] text-gray-600">
            할당된 IP 주소는 서버가 삭제를 거부할 수 있으며, 삭제해도 자원의 IP 할당은 해제되지 않습니다.
          </p>
        )}
      </div>
    </AlertDialog>
  )
}
