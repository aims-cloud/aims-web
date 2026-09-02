import type { IntegratedReport } from '../types/report'
import excelIcon from '../assets/excel.svg'
import pdfGlyphIcon from '../assets/pdf-glyph.svg'
import ReportDailyUsageSection from './ReportDailyUsageSection'
import ReportEmptyState from './ReportEmptyState'
import ReportHeader from './ReportHeader'
import ReportOverviewSection from './ReportOverviewSection'
import ReportResourceChartsSection from './ReportResourceChartsSection'
import ReportServerInfoSection from './ReportServerInfoSection'

interface ReportPreviewProps {
  /** 선택된 보고서 — null이면 빈 상태 */
  report: IntegratedReport | null
  /** URL의 reportId가 fixture에 없음 — 오류 상태(FR-010) */
  notFound: boolean
}

/**
 * PDF/Excel 내보내기 seam — API 미연동 단계에서는 파일을 생성하지 않는다(FR-017).
 * 클릭 시 오류 없이 반환하는 명명된 callback으로 두어 연동 시 이 함수만 채운다.
 */
function handleExportPdf() {
  // no-op: 서버 파일 생성은 API 연동 범위(specs/012 US6)
}

function handleExportExcel() {
  // no-op: 서버 파일 생성은 API 연동 범위(specs/012 US6)
}

/**
 * 우측 보고서 미리보기 패널 (Figma 10:95554) — 헤더 '보고서' + PDF/Excel 버튼(선택 시),
 * 회색 배경 위 흰 종이(960px) 문서. 상태: 미선택 빈 상태 / 미존재 오류 / 문서.
 * 문서 영역만 독립 스크롤한다(FR-005).
 */
export default function ReportPreview({ report, notFound }: ReportPreviewProps) {
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-gray-75 bg-white">
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-gray-50 px-4">
        <p className="text-sm font-semibold text-gray-900">보고서</p>
        {report !== null && (
          <div className="flex items-center gap-1.5 pr-1">
            {/* IconButton union에 pdf/excel 부재(R-2) — Figma 원본 asset 버튼(R-8) */}
            <button
              type="button"
              aria-label="PDF 내보내기"
              onClick={handleExportPdf}
              className="relative flex size-8 items-center justify-center rounded border border-gray-75 bg-white"
            >
              <img src={pdfGlyphIcon} alt="" className="mb-1 h-4 w-[13px]" />
              <span className="absolute bottom-[5px] left-[8px] flex h-[9px] w-[17px] items-center justify-center rounded-[1px] bg-gray-500 text-[6px] font-extrabold tracking-tight text-white">
                PDF
              </span>
            </button>
            <button
              type="button"
              aria-label="Excel 내보내기"
              onClick={handleExportExcel}
              className="flex size-8 items-center justify-center"
            >
              <img src={excelIcon} alt="" className="size-8" />
            </button>
          </div>
        )}
      </div>
      {report === null ? (
        <div className="flex flex-1 items-center justify-center">
          <ReportEmptyState
            message={
              notFound
                ? '존재하지 않는 보고서입니다. 목록에서 보고서를 선택해주세요.'
                : '새 보고서를 생성하거나 기존 보고서를 선택해주세요.'
            }
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto bg-gray-10 p-6">
          <div className="mx-auto flex w-full max-w-[960px] flex-col gap-10 bg-white px-12 py-14 shadow-sm">
            <ReportHeader report={report} />
            <ReportOverviewSection
              title="01. 개요"
              rows={report.overview}
              emptyMessage="개요 데이터가 없습니다."
            />
            <ReportServerInfoSection rows={report.serverInfo} />
            <ReportOverviewSection
              title="03. 자원 현황"
              rows={report.resourceStatuses}
              emptyMessage="자원 현황 데이터가 없습니다."
            />
            <ReportDailyUsageSection groups={report.dailyUsages} />
            <ReportResourceChartsSection groups={report.resourceUsageSeries} />
          </div>
        </div>
      )}
    </div>
  )
}
