import type { ReactNode } from 'react'

export interface KeyValuePair {
  label: string
  value: ReactNode
}

interface KeyValueTableProps {
  /** 한 행에 1쌍(전체 폭) 또는 2쌍을 배치한다 (Figma 테이블_좌우_세트) */
  rows: KeyValuePair[][]
  /** 라벨 컬럼 폭 — 하단 패널·상세 160px, Modal 120px */
  labelWidth?: 120 | 160
}

/**
 * 2열 Key-Value 표 (Figma 테이블_좌우 — 상하 gray-100 보더, 행 42px).
 * Table 컴포넌트는 행 데이터 그리드용이라 직접 구성한다
 * (plan Complexity — 008 PolicyTargetModal·009 InfoGrid 선례).
 */
export default function KeyValueTable({ rows, labelWidth = 160 }: KeyValueTableProps) {
  const labelClass = labelWidth === 160 ? 'w-[160px]' : 'w-[120px]'
  return (
    <div className="w-full border-y border-gray-100">
      {rows.map((pairs, rowIndex) => (
        <div key={rowIndex} className="flex w-full border-b border-gray-25 last:border-b-0">
          {pairs.map((pair) => (
            <div key={pair.label} className="flex min-w-0 flex-1 items-center">
              <div className={`flex h-[42px] ${labelClass} shrink-0 items-center px-3.5 text-[13px] font-semibold text-gray-900`}>
                {pair.label}
              </div>
              <div className="flex h-[42px] min-w-0 flex-1 items-center border-l border-gray-25 px-3.5 text-[13px] font-medium text-gray-600">
                {pair.value}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
