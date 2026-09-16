import { EMPTY_VALUE } from '../model/explorerFormat'

/**
 * 테이블 게이지 셀 (Figma 테이블_게이지 10:44212).
 * RESOURCE-EXPLORER-API-UI-DIFF-012: Figma "14 / 254 · 5%" ↔ API 사용률 %만(사용/전체 없음) → % + 4px 바만 표시,
 *   null(미수집) → "-" + 바 없음.
 * features/subnet의 IpUsageIndicator와 표현·소속이 달라 별도 구현한다(research R-06-5 — feature 간 import 금지).
 */
interface GaugeCellProps {
  percent: number | null
}

export default function GaugeCell({ percent }: GaugeCellProps) {
  if (percent === null) return <span className="text-[13px] font-medium text-gray-300">{EMPTY_VALUE}</span>
  const clamped = Math.min(100, Math.max(0, percent))
  const label = Number.isInteger(percent) ? String(percent) : percent.toFixed(1)
  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="flex items-center justify-end">
        <span className="text-[13px] font-medium text-gray-600">{label}%</span>
      </div>
      <div className="h-1 w-full overflow-clip bg-gray-50">
        <div className="h-1 bg-status-positive" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  )
}
