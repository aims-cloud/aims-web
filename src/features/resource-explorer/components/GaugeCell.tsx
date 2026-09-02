/**
 * 테이블 게이지 셀 (Figma 테이블_게이지 10:44212).
 * "used / total"(좌) + 백분율(우) + 4px 게이지 바(#06F).
 * features/subnet의 IpUsageIndicator와 표현·소속이 달라 별도 구현한다
 * (research R-06-5 — feature 간 import 금지).
 */
interface GaugeCellProps {
  percent: number
  /** "14 / 254" 형식 보조 수치 — CPU 컬럼은 백분율만 표시(생략) */
  detail?: string
}

export default function GaugeCell({ percent, detail }: GaugeCellProps) {
  const clamped = Math.min(100, Math.max(0, percent))
  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-gray-300">{detail ?? ''}</span>
        <span className="text-[13px] font-medium text-gray-600">{percent}%</span>
      </div>
      <div className="h-1 w-full overflow-clip bg-gray-50">
        <div className="h-1 bg-status-positive" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  )
}
