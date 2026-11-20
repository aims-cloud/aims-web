import { UNAVAILABLE_REASON_LABELS } from '../../model/rackOperationsPresentation'
import type { UnavailableReason } from '../../types/rackOperations'

/** 값 셀의 "미제공" — 숫자·단위·배지 없이 사유만(FR-063, ui-contract §12.3). */
export default function UnavailableValue({ reason }: { reason: UnavailableReason }) {
  return <span className="text-gray-400">미제공 — {UNAVAILABLE_REASON_LABELS[reason]}</span>
}
