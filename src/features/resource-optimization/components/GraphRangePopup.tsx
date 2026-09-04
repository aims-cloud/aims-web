import { IconButton, Slider } from '@innogrid/ui'
import { toMonthDayLabel } from '../model/optimizationPresentation'
import type { ForecastRange } from '../types/resourceOptimization'

interface GraphRangePopupProps {
  range: ForecastRange
  /** 현재 선택 [startIndex, endIndex] — 3개 그래프 공통(FR-021) */
  value: [number, number]
  onChange: (next: [number, number]) => void
  onClose: () => void
}

/**
 * 그래프 범위 팝업 (Figma 13:122327 — specs/018 US8).
 * 설치 Popover는 iconPath 트리거 전용이라 ThresholdPopup 패턴의 anchored popup을
 * 쓴다(Clarifications 19, research R-3d). Slider 조정은 즉시 적용된다 — Figma에
 * 적용 버튼이 없고, 팝업을 닫아도 범위가 유지된다(FR-021).
 */
export default function GraphRangePopup({ range, value, onChange, onClose }: GraphRangePopupProps) {
  return (
    <div className="absolute right-0 top-[calc(100%+8px)] z-10 flex w-[380px] flex-col rounded-[4px] border border-gray-100 bg-white drop-shadow-[0px_3px_5px_rgba(0,0,0,0.15)]">
      <div className="flex items-center gap-2.5 pl-4 pr-3 pt-3.5">
        <p className="min-w-0 flex-1 text-[13px] font-semibold text-gray-900">그래프 범위</p>
        <IconButton icon="close_sm" tooltip="닫기" aria-label="그래프 범위 팝업 닫기" onClick={onClose} />
      </div>
      <div className="flex flex-col gap-1 p-6">
        {/* showTooltip 값 버블(MM. DD)이 뜨는 공간 — ThresholdPopup 선례의 pt-6 */}
        <div className="pt-6">
          <Slider
            value={value}
            min={0}
            max={range.dates.length - 1}
            step={1}
            showTooltip
            valueFormatter={(index) => toMonthDayLabel(range.dates[index] ?? '')}
            // Radix가 thumb 교차를 막아 start ≤ end가 항상 보장된다(FR-020)
            onValueChange={([start, end]) => onChange([start, end])}
            aria-label="그래프 범위 — 왼쪽 썸은 시작일, 오른쪽 썸은 종료일"
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-gray-300">{range.minLabel}</span>
          <span className="text-[11px] font-medium text-gray-300">{range.maxLabel}</span>
        </div>
      </div>
    </div>
  )
}
