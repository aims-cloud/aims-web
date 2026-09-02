import { useState } from 'react'
import { DateField, IconButton, SearchInput, type DateValue } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'

/** DateValue(Date | null) → 'YYYY-MM-DD' (fixture 비교용 — 010 선례) */
function toIsoDate(value: DateValue): string | null {
  if (value === null) return null
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${value.getFullYear()}-${month}-${day}`
}

interface LogToolbarProps {
  /** 시작>종료 — DateField 오류 시각 + 문구 표시(FR-011) */
  invalidRange: boolean
  onChangeRange: (rangeStart: string | null, rangeEnd: string | null) => void
  /** 검색창 Enter로 확정된 검색어(FR-012) */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * 로그 목록 툴바 (Figma 10:37545 — 날짜 범위 캘린더 + 구분선 + 검색창,
 * 우측 Excel·새로고침). 검색대상 드롭다운은 없다(010과의 차이 — R-1a).
 * Excel 버튼은 시각 표시만 한다(Clarifications, FR-016·018).
 * 새로고침은 부모가 key 재마운트로 입력 상태를 초기화한다(005 선례).
 */
export default function LogToolbar({ invalidRange, onChangeRange, onSearch, onClickRefresh }: LogToolbarProps) {
  const [rangeStart, setRangeStart] = useState<DateValue>(null)
  const [rangeEnd, setRangeEnd] = useState<DateValue>(null)
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-start justify-between">
      <div className="flex items-start gap-3">
        <div className="flex flex-col gap-1">
          <DateField
            isRange
            type="date"
            variant={invalidRange ? 'err' : 'default'}
            startDate={rangeStart}
            endDate={rangeEnd}
            onChange={([nextStart, nextEnd]) => {
              setRangeStart(nextStart)
              setRangeEnd(nextEnd)
              onChangeRange(toIsoDate(nextStart), toIsoDate(nextEnd))
            }}
          />
          {/* DateField에 errMessage prop 부재(설치본 확인 R-8) — 필드 오류 문구 직접 표기 */}
          {invalidRange && (
            <span className="text-xs font-medium text-red-500">
              시작일은 종료일보다 늦을 수 없습니다.
            </span>
          )}
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
          placeholder="검색어를 입력해주세요."
          customSize={{ width: 260 }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        {/* Excel 내보내기 — 시각 표시만(Clarifications), IconButton union에 excel 부재(010 R-02d) */}
        <button type="button" aria-label="Excel 내보내기" className="flex size-8 items-center justify-center">
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
