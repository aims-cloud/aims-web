import type { ReactNode } from 'react'

export interface KeyValueItem {
  label: string
  value: ReactNode
}

interface KeyValueTableProps {
  /** 표시 순서대로 나열하면 한 행에 좌/우 2쌍씩 배치된다. */
  items: KeyValueItem[]
}

/**
 * 2열 라벨-값 테이블 (Figma 테이블_좌우 1:46548·1:47994).
 * innogrid-ui에 대응 컴포넌트가 없어 직접 구현한다
 * (research.md R-8 — MCP 46종·설치본 export 전수 대조로 부재 확인).
 */
export default function KeyValueTable({ items }: KeyValueTableProps) {
  const rows: KeyValueItem[][] = []
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2))
  }

  return (
    <div className="w-full overflow-clip border-y border-gray-100">
      {rows.map((pairs) => (
        <div key={pairs[0].label} className="flex w-full border-b border-gray-25">
          {pairs.map((item) => (
            <div key={item.label} className="flex min-w-0 flex-1 items-center">
              <div className="flex h-[42px] w-40 shrink-0 items-center px-3.5 text-[13px] font-semibold text-gray-900">
                {item.label}
              </div>
              <div className="flex h-[42px] min-w-0 flex-1 items-center border-l border-gray-25 px-3.5 text-[13px] font-medium text-gray-600">
                <span className="truncate">{item.value}</span>
              </div>
            </div>
          ))}
          {pairs.length === 1 && <div className="min-w-0 flex-1" />}
        </div>
      ))}
    </div>
  )
}
