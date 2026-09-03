import { IconButton, Tabs } from '@innogrid/ui'
import type { PeriodUsageItem, ResourceUsageKind } from '../types/resourceUsage'
import excelIcon from '../assets/excel.svg'
import PeriodUsageTable from './PeriodUsageTable'
import ResourceUsageChartPanel from './ResourceUsageChartPanel'

interface ResourceUsageDetailPanelProps {
  kind: ResourceUsageKind
  rows: PeriodUsageItem[]
  /** 하단 새로고침 — 하단 표 정렬·페이지만 초기화(상단 불변, contracts C-3) */
  onRefresh: () => void
}

/** 하단 Excel 내보내기 seam — 실제 XLSX 생성·다운로드는 API 연동 범위(FR-020) */
function handleExportPeriodExcel() {
  // no-op: specs/013 US8
}

/**
 * 하단 상세 패널 (Figma 16:189401 하단 — 탭_small '기간별'(기본)/'차트' + Excel·새로고침).
 * 상단 아래 같은 페이지의 문서 흐름에 렌더된다(별도 상세 페이지 없음 — Clarifications).
 */
export default function ResourceUsageDetailPanel({ kind, rows, onRefresh }: ResourceUsageDetailPanelProps) {
  return (
    <div className="flex flex-col gap-2 border-t border-gray-50 pt-5">
      <Tabs
        type="primary"
        labels={['기간별', '차트']}
        components={[
          <div key="period" className="flex flex-col gap-4 pt-4">
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                aria-label="기간별 Excel 내보내기"
                onClick={handleExportPeriodExcel}
                className="flex size-8 items-center justify-center"
              >
                <img src={excelIcon} alt="" className="size-8" />
              </button>
              <IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh} />
            </div>
            <div className="grid h-[400px]">
              <PeriodUsageTable kind={kind} rows={rows} />
            </div>
          </div>,
          <div key="chart" className="pt-4">
            <ResourceUsageChartPanel />
          </div>,
        ]}
      />
    </div>
  )
}
