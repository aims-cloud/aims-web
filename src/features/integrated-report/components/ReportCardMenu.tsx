import { DropdownMenu, type DropdownMenuData } from '@innogrid/ui'
import type { IntegratedReport } from '../types/report'
import moreIcon from '../assets/more.svg'

interface ReportCardMenuProps {
  report: IntegratedReport
  onEdit: (report: IntegratedReport) => void
  onDelete: (report: IntegratedReport) => void
}

/**
 * 카드 ⋮ 메뉴 (DropdownMenu — DDM-LAYOUT-TRIGGER/TONE 검증, research R-2).
 * 메뉴 항목은 수정/삭제 — Figma(10:95554)는 복제/삭제이나 사용자 요청·스펙(FR-014) 우선(R-4).
 * 트리거 클릭이 카드 선택으로 전파되지 않게 분리한다(R-12).
 */
export default function ReportCardMenu({ report, onEdit, onDelete }: ReportCardMenuProps) {
  const menus: DropdownMenuData[] = [
    { label: '수정', onSelect: () => onEdit(report) },
    { label: '삭제', color: 'negative', onSelect: () => onDelete(report) },
  ]

  return (
    <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <DropdownMenu menus={menus} align="end">
        <button
          type="button"
          aria-label={`${report.title} 보고서 메뉴`}
          className="flex size-8 items-center justify-center rounded hover:bg-gray-25"
        >
          <img src={moreIcon} alt="" className="size-5" />
        </button>
      </DropdownMenu>
    </div>
  )
}
