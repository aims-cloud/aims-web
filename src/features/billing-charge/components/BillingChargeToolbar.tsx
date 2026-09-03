import { useState } from 'react'
import { Button, DateField, IconButton, SearchInput, type DateValue } from '@innogrid/ui'
import excelIcon from '../assets/excel.svg'

interface BillingChargeToolbarProps {
  /** 선택 없음 또는 이미 확정이면 확정 버튼 비활성(FR-025). */
  confirmDisabled: boolean
  onClickConfirm: () => void
  /** 월 선택 변경 — 즉시 필터 적용(FR-005). */
  onChangeMonth: (month: Date | null) => void
  /** 검색창에서 Enter로 확정된 배포영역 검색어(FR-006). */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/** Excel 내보내기 seam — 실제 XLSX 생성·다운로드는 API 연동 범위(FR-021 계열) */
function handleExportChargeExcel() {
  // no-op: specs/015 목록 Excel(Figma 10:108733 우측 아이콘)
}

/**
 * 목록 상단 툴바 (Figma 10:108733 — 청구 금액 확정 + 월 선택 + 검색창 240,
 * 우측 Excel·새로고침 아이콘). DateField type 'month'는 repo 첫 사용(R-2 —
 * 기본 format/placeholder가 YYYY-MM이라 재정의 불필요).
 * 새로고침은 부모가 key 재마운트로 입력 상태를 초기화한다(011 선례).
 */
export default function BillingChargeToolbar({
  confirmDisabled,
  onClickConfirm,
  onChangeMonth,
  onSearch,
  onClickRefresh,
}: BillingChargeToolbarProps) {
  const [month, setMonth] = useState<DateValue>(null)
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" disabled={confirmDisabled} onClick={onClickConfirm}>
            청구 금액 확정
          </Button>
          <DateField
            type="month"
            startDate={month}
            onChange={(next: DateValue) => {
              setMonth(next)
              onChangeMonth(next)
            }}
          />
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
          placeholder="검색어를 입력해주세요."
          customSize={{ width: 240 }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="청구 금액 Excel 내보내기"
          onClick={handleExportChargeExcel}
          className="flex size-8 items-center justify-center"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
