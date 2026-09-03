import { DateField, IconButton, type DateValue } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'

interface UsageAnalysisToolbarProps {
  range: [DateValue, DateValue]
  /** 시작월 > 종료월 — 오류 테두리와 문구를 함께 표시한다(FR-018, 색상 단독 금지). */
  invalidRange: boolean
  onChangeRange: (range: [DateValue, DateValue]) => void
  onClickRefresh: () => void
}

/** Excel 내보내기 seam — 실제 XLSX 생성·다운로드는 API 연동 범위(FR-022) */
function handleExportAnalysisExcel() {
  // no-op: specs/016 US7
}

/**
 * 분석 영역 툴바 (Figma 10:114109 — 월 범위 필드 + 우측 Excel·새로고침).
 * DateField type 'month' + isRange는 설치본 검증된 조합(repo 첫 사용 — research R-2,
 * 전용 month-range 스타일·onChange 튜플). HTML month input을 만들지 않는다(Clarifications).
 */
export default function UsageAnalysisToolbar({
  range,
  invalidRange,
  onChangeRange,
  onClickRefresh,
}: UsageAnalysisToolbarProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <DateField
          type="month"
          isRange
          startDate={range[0]}
          endDate={range[1]}
          variant={invalidRange ? 'err' : 'default'}
          onChange={(next: [DateValue, DateValue]) => onChangeRange(next)}
        />
        {invalidRange && (
          <p role="alert" className="text-xs font-medium text-red-500">
            시작월이 종료월보다 늦습니다. 기간을 다시 선택해주세요.
          </p>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="이용 금액 분석 Excel 내보내기"
          onClick={handleExportAnalysisExcel}
          className="flex size-8 items-center justify-center"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
