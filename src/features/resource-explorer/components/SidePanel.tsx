import type { ReactNode } from 'react'
import panelClose from '../assets/panel-close.svg'

/**
 * 우측 사이드패널 셸 (Figma 10:81578 계열 '내정보관리_환경설정' 프레임).
 * innogrid-ui 46종에 Drawer/SidePanel 대응이 없어 직접 구현한다(research R-03).
 * 하단 버튼 조합은 Figma에서 hidden — 렌더하지 않는다(FR-012).
 */
interface SidePanelProps {
  title: string
  onClose: () => void
  children: ReactNode
}

export default function SidePanel({ title, onClose, children }: SidePanelProps) {
  return (
    <div className="absolute right-0 top-0 z-10 flex h-full w-[780px] flex-col bg-white shadow-[-4px_0px_6px_rgba(0,0,0,0.15)]">
      <div className="flex shrink-0 items-center justify-end px-2 pt-3">
        <button type="button" aria-label="패널 닫기" className="cursor-pointer p-1.5" onClick={onClose}>
          <img src={panelClose} alt="" className="size-3" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-7 pb-7">
        <p className="text-[20px] font-bold text-gray-900">{title}</p>
        {children}
      </div>
    </div>
  )
}
