import type { ReactNode } from 'react'

/**
 * 지표·집계 카드 (Figma 자원 탐색기_카드 10:44171·10:44796).
 * 카드 컴포넌트는 디자인 시스템에 없어 직접 구현한다(research R-06-1).
 * 상단 아이콘+라벨, 우하단 값(+보조 캡션).
 */
interface MetricCardProps {
  icon?: ReactNode
  label: string
  value: ReactNode
  caption?: string
  /** 카드 헤더 우측 보조 텍스트 — 예: Max 계열 카드의 대상 경로 "/data" (10:45214) */
  headerRight?: string
}

export default function MetricCard({ icon, label, value, caption, headerRight }: MetricCardProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col rounded-md border border-gray-75 bg-white">
      <div className="flex items-center gap-1.5 px-3.5 pt-3.5">
        {icon}
        <span className="text-[13px] font-medium text-gray-900">{label}</span>
        {headerRight !== undefined && (
          <span className="ml-auto text-[13px] font-medium text-gray-300">{headerRight}</span>
        )}
      </div>
      <div className="flex flex-col items-end gap-1 px-5 pb-4 pt-7">
        <div className="text-[28px] font-bold leading-[1.4] text-gray-900">{value}</div>
        {caption !== undefined && (
          <span className="text-[13px] font-medium text-gray-300">{caption}</span>
        )}
      </div>
    </div>
  )
}
