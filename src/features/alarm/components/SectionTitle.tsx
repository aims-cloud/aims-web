import type { ReactNode } from 'react'

interface SectionTitleProps {
  children: ReactNode
}

/** ● 불릿 + 16px SemiBold 섹션 타이틀 (Figma 10:25013 — 009 PanelSection 선례) */
export default function SectionTitle({ children }: SectionTitleProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="size-1.5 rounded-full bg-gray-900" />
      <span className="text-base font-semibold text-gray-900">{children}</span>
    </div>
  )
}
