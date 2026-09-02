import type { ReactNode } from 'react'

/**
 * 패널 전치 매트릭스 (Figma 10:82856·10:82148 — 좌측 항목 라벨 열 + GPU 열).
 * Table(행 데이터·정렬·가상 스크롤)과 책임이 달라 직접 구현한다(research R-05).
 */
interface PanelMatrixProps {
  /** 좌측 열 헤더 — "항목" */
  rowHeader: string
  rowLabels: string[]
  columns: { label: string; cells: ReactNode[] }[]
}

export default function PanelMatrix({ rowHeader, rowLabels, columns }: PanelMatrixProps) {
  return (
    <div className="w-full">
      <div className="flex w-full items-center border-y border-gray-100 bg-gray-10">
        <div className="flex h-[42px] w-[180px] shrink-0 items-center px-3.5 text-[13px] font-semibold text-gray-900">
          {rowHeader}
        </div>
        {columns.map((column) => (
          <div
            key={column.label}
            className="flex h-[42px] min-w-0 flex-1 items-center border-l border-gray-50 px-3.5 text-[13px] font-semibold text-gray-900"
          >
            {column.label}
          </div>
        ))}
      </div>
      <div className="flex w-full items-start border-b border-gray-100">
        <div className="w-[180px] shrink-0 bg-gray-10">
          {rowLabels.map((label) => (
            <div
              key={label}
              className="flex h-[42px] items-center border-b border-gray-50 px-3.5 text-[13px] font-medium text-gray-600 last:border-b-0"
            >
              {label}
            </div>
          ))}
        </div>
        {columns.map((column) => (
          <div key={column.label} className="min-w-0 flex-1">
            {rowLabels.map((label, rowIndex) => (
              <div
                key={label}
                className="flex h-[42px] items-center justify-center border-b border-gray-25 border-l border-l-gray-50 px-3.5 text-[13px] font-medium text-gray-600 last:border-b-0"
              >
                {column.cells[rowIndex]}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
