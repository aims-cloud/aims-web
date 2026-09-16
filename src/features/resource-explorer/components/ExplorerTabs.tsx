import type { ReactNode } from 'react'
import { Tabs } from '@innogrid/ui'
import { TAB_LABELS, type ExplorerTab } from '../model/explorerSelection'

interface ExplorerTabsProps {
  tabs: ExplorerTab[]
  value: ExplorerTab
  onChange: (tab: ExplorerTab) => void
  render: (active: ExplorerTab) => ReactNode
}

/**
 * URL(`tab`)과 동기화되는 탭 래퍼 (FR-040).
 * innogrid Tabs는 비제어(값 = 인덱스 문자열)라 `key`로 재마운트하며 `defaultValue`를 맞춘다.
 * 활성 탭 콘텐츠만 렌더한다 — 비활성 탭의 조회는 마운트되지 않아 요청이 나가지 않는다(query contract §5).
 */
export default function ExplorerTabs({ tabs, value, onChange, render }: ExplorerTabsProps) {
  const index = Math.max(0, tabs.indexOf(value))
  return (
    <Tabs
      key={`${tabs.join('|')}:${index}`}
      defaultValue={String(index)}
      labels={tabs.map((tab) => TAB_LABELS[tab])}
      components={tabs.map((tab) => (
        <div key={tab}>{tab === tabs[index] ? render(tab) : null}</div>
      ))}
      className="p-5"
      onValueChange={(next) => {
        const target = tabs[next]
        if (target !== undefined && target !== value) onChange(target)
      }}
    />
  )
}
