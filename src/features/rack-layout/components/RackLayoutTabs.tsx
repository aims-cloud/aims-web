import type { KeyboardEvent } from 'react'

export type RackLayoutTab = '2d' | '3d'

interface RackLayoutTabsProps {
  value: RackLayoutTab
  onChange: (tab: RackLayoutTab) => void
}

const TABS: { id: RackLayoutTab; label: string }[] = [
  { id: '2d', label: '2D' },
  { id: '3d', label: '3D' },
]

/**
 * 2D/3D 카드형 탭 (Figma 13:128594 — specs/019 FR-002 개정, 2026-09-22).
 *
 * 직접 구현을 유지한다 — 설치 Tabs 는 labels/components 병렬 배열·밑줄형 시각으로 Figma 카드형과
 * 다르다(research R-14-1). 두 탭 모두 활성이며 전환 시 필터·검색·선택·스크롤·카메라 상태는 페이지가
 * 유지한다(패널을 언마운트하지 않고 hidden 전환).
 *
 * RACK-LAYOUT-API-UI-DIFF-030: 3D 는 표현용 기본값·범용 형상으로 구현한다(DIFF-021 제외 결론 폐기).
 */
export default function RackLayoutTabs({ value, onChange }: RackLayoutTabsProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const index = TABS.findIndex((t) => t.id === value)
    const next = TABS[(index + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]
    onChange(next.id)
    document.getElementById(`rack-layout-tab-${next.id}`)?.focus()
  }

  return (
    <div role="tablist" aria-label="랙실장도 보기 방식" className="flex" onKeyDown={handleKeyDown}>
      {TABS.map((tab) => {
        const selected = tab.id === value
        return (
          <button
            key={tab.id}
            id={`rack-layout-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`rack-layout-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={
              selected
                ? 'w-[156px] rounded-t-md border border-b-0 border-gray-75 bg-white py-3 text-[14px] font-semibold text-gray-900'
                : 'w-[156px] rounded-t-md border border-b-0 border-transparent bg-gray-25 py-3 text-[14px] font-medium text-gray-600 hover:text-gray-900'
            }
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
