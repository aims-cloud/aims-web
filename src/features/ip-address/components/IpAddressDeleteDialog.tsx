import { AlertDialog } from '@innogrid/ui'
import type { IpAddressViewModel } from '../types/ipAddress'

interface IpAddressDeleteDialogProps {
  /** 삭제 확인 대상(다중 허용). null이거나 비어 있으면 렌더하지 않는다. */
  targets: IpAddressViewModel[] | null
  onClose: () => void
}

/**
 * IP 주소 삭제 확인 대화상자 — Figma 미정의로 디자인 시스템 표준
 * AlertDialog를 직접 렌더한다(확립된 방식, FR-023).
 * 다중 선택 삭제를 허용하며 건수를 표기한다(spec Assumptions).
 * 확인·취소 모두 닫기만 수행하고 데이터는 변경하지 않는다(FR-019).
 */
export default function IpAddressDeleteDialog({ targets, onClose }: IpAddressDeleteDialogProps) {
  if (targets === null || targets.length === 0) return null

  const message =
    targets.length === 1
      ? `'${targets[0].ip}' IP 주소를 삭제하시겠습니까?`
      : `'${targets[0].ip}' 외 ${targets.length - 1}건의 IP 주소를 삭제하시겠습니까?`

  return (
    <AlertDialog
      isOpen
      type="error"
      title="IP 주소 삭제"
      confirmButtonText="삭제"
      cancelButtonText="취소"
      onClickConfirm={onClose}
      onClickClose={onClose}
    >
      {message}
    </AlertDialog>
  )
}
