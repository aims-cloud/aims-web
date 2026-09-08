import { useState } from 'react'
import { DateField, IconButton, SearchInput, type DateValue } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'
import { toLocalDateString } from '../model/logQuery'

/** DateValue(Date | null) → 'YYYY-MM-DD' 로컬 */
function toIsoDate(value: DateValue): string | null {
  return value === null ? null : toLocalDateString(value)
}

function fromIsoDate(value: string | null): DateValue {
  if (value === null) return null
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

interface LogToolbarProps {
  /** 초기 기간(draft 초기값) — 페이지의 initialLogQuery 에서 옴(DIFF-004: 오늘~오늘) */
  initialRange: { from: string | null; to: string | null }
  /** 시작>종료 — DateField 오류 시각 + 문구 표시(FR-011) */
  invalidRange: boolean
  onChangeRange: (rangeStart: string | null, rangeEnd: string | null) => void
  /** 검색창 Enter/검색으로 확정된 검색어(FR-027) — 입력 중에는 요청하지 않는다 */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * 로그 목록 툴바 (Figma 10:37545 — 날짜 범위 캘린더 + 구분선 + 검색창, 우측 Excel·새로고침).
 * 입력(draft)은 이 컴포넌트의 지역 상태, 적용 조건은 부모가 보유한다(입력/적용 분리).
 * 새로고침은 부모가 key 재마운트로 draft 를 초기화한다(005 선례).
 */
export default function LogToolbar({ initialRange, invalidRange, onChangeRange, onSearch, onClickRefresh }: LogToolbarProps) {
  const [rangeStart, setRangeStart] = useState<DateValue>(() => fromIsoDate(initialRange.from))
  const [rangeEnd, setRangeEnd] = useState<DateValue>(() => fromIsoDate(initialRange.to))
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
        {/*
          LOG-API-UI-DIFF-008 (specs/011-log-management/api-ui-differences.md)
          화면: Excel 내보내기 버튼 (Figma 10:38833)
          Swagger: 감사 로그 내보내기·파일 응답·작업 생성 endpoint 부재 (전 path 대조 2026-09-08)
          처리: 시각 표시 + aria-label 만 유지(FR-016, 2026-09-02 clarify). 클릭 동작·다운로드 상태 UI 없음
          제한: 서버 다운로드 API 가 추가되면 spec FR-016·037 clarify 후 별도 단계로 구현
        */}
        <button type="button" aria-label="Excel 내보내기" className="flex size-8 items-center justify-center">
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
