import excelIcon from '../assets/excel.svg'
import pdfGlyphIcon from '../assets/pdf-glyph.svg'
import type { BillingCharge, Invoice } from '../types/billingCharge'
import InvoiceDepartmentTable from './InvoiceDepartmentTable'
import InvoiceDetailTable from './InvoiceDetailTable'
import InvoiceHistoryChart from './InvoiceHistoryChart'
import InvoiceSummaryCards from './InvoiceSummaryCards'

interface InvoiceDocumentProps {
  charge: BillingCharge
  invoice: Invoice
}

/**
 * PDF/Excel 내보내기 seam — API 미연동 단계에서는 파일을 생성하지 않는다(FR-021).
 * 클릭 시 오류 없이 반환하는 명명된 callback으로 두어 연동 시 이 함수만 채운다.
 */
function handleExportInvoicePdf() {
  // no-op: 서버 파일 생성은 API 연동 범위(specs/015 US5)
}

function handleExportInvoiceExcel() {
  // no-op: 서버 파일 생성은 API 연동 범위(specs/015 US5)
}

/**
 * 인쇄형 청구서 문서 (Figma 10:111216 — 012 ReportPreview 종이 카드 골격 재사용).
 * 회색 배경 위 흰 종이, 우상단 PDF/Excel asset 버튼(IconButton union에 원본 아이콘
 * 부재 — 012 선례 R-3), 섹션: 요약 → 부서별 요약 → 상세 내역 → 최근 1년 차트.
 */
export default function InvoiceDocument({ charge, invoice }: InvoiceDocumentProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          aria-label="청구서 PDF 내보내기"
          onClick={handleExportInvoicePdf}
          className="relative flex size-8 items-center justify-center rounded border border-gray-75 bg-white"
        >
          <img src={pdfGlyphIcon} alt="" className="mb-1 h-4 w-[13px]" />
          <span className="absolute bottom-[5px] left-[8px] flex h-[9px] w-[17px] items-center justify-center rounded-[1px] bg-gray-500 text-[6px] font-extrabold tracking-tight text-white">
            PDF
          </span>
        </button>
        <button
          type="button"
          aria-label="청구서 Excel 내보내기"
          onClick={handleExportInvoiceExcel}
          className="flex size-8 items-center justify-center"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
      </div>
      <div className="bg-gray-10 p-6">
        <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-10 bg-white px-10 py-12 shadow-sm">
          <InvoiceSummaryCards charge={charge} invoice={invoice} />
          <InvoiceDepartmentTable rows={invoice.departmentRows} />
          <div className="flex flex-col gap-4">
            <p className="text-[13px] font-semibold text-gray-900">• 상세 내역</p>
            <InvoiceDetailTable rows={invoice.detailRows} />
          </div>
          <div className="flex flex-col gap-4">
            <p className="text-[13px] font-semibold text-gray-900">• 최근 1년간 청구 금액</p>
            <InvoiceHistoryChart history={invoice.history} />
          </div>
        </div>
      </div>
    </div>
  )
}
