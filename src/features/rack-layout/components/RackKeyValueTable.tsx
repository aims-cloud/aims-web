import type { ReactNode } from 'react'

export interface RackKeyValuePair {
  label: string
  value: ReactNode
}

interface RackKeyValueTableProps {
  /** 한 행에 1쌍(전체 폭) 또는 2쌍을 배치한다 (Figma 테이블_좌우_세트) */
  rows: RackKeyValuePair[][]
}

/**
 * 2열 Key-Value 표 (Figma 테이블_좌우 — 상하 보더, 행 42px, Modal 라벨 폭 120px).
 *
 * innogrid `Table` 은 행 데이터 그리드용이라 라벨-값 표에는 쓰지 않는다(plan Complexity Tracking).
 * alarm 의 `KeyValueTable` 과 같은 패턴이지만 도메인 경계를 넘는 cross-feature import 대신
 * feature 안에 구성한다 — 008 PolicyTargetModal·009 InfoGrid·010 KeyValueTable 과 동일한 판단.
 */
export default function RackKeyValueTable({ rows }: RackKeyValueTableProps) {
  return (
    <div className="w-full border-y border-gray-100">
      {rows.map((pairs, rowIndex) => (
        <div key={rowIndex} className="flex w-full border-b border-gray-25 last:border-b-0">
          {pairs.map((pair) => (
            <div key={pair.label} className="flex min-w-0 flex-1 items-center">
              <div className="flex h-[42px] w-[120px] shrink-0 items-center px-3.5 text-[13px] font-semibold text-gray-900">
                {pair.label}
              </div>
              <div className="flex h-[42px] min-w-0 flex-1 items-center truncate border-l border-gray-25 px-3.5 text-[13px] font-medium text-gray-600">
                {pair.value}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
