import { useState } from 'react'
import { IconButton, SearchInput } from '@innogrid/ui'

interface UsageAmountToolbarProps {
  /** 검색창에서 Enter로 확정된 배포영역 검색어(FR-005). */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * 목록 상단 툴바 (Figma 10:113885 — 검색창 260 + 우측 새로고침만, Excel 없음).
 * 목록 새로고침은 spec 미기재이나 Figma 기준으로 포함한다(research R-1c-1).
 * 새로고침은 부모가 key 재마운트로 입력 상태를 초기화한다(011 선례).
 */
export default function UsageAmountToolbar({ onSearch, onClickRefresh }: UsageAmountToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <SearchInput
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onSearch={onSearch}
        placeholder="검색어를 입력해주세요."
        customSize={{ width: 260 }}
      />
      <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
    </div>
  )
}
