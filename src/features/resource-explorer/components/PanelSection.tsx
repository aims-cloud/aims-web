import type { ReactNode } from 'react'

/**
 * 패널 섹션 제목(● 불릿 + 16px SemiBold) + 본문 (Figma 10:82856 "활성 이벤트 현황" 등).
 * 대응 컴포넌트 부재로 직접 구현(research R-07-3).
 */
interface PanelSectionProps {
  title: string
  children: ReactNode
}

export default function PanelSection({ title, children }: PanelSectionProps) {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-gray-900" />
        <span className="text-[16px] font-semibold text-gray-900">{title}</span>
      </div>
      {children}
    </div>
  )
}
