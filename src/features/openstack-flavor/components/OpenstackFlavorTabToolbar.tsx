import { useState } from 'react'
import { IconButton, SearchInput } from '@innogrid/ui'
import { SEARCH_PLACEHOLDER } from '../model/openstackFlavorPresentation'

interface OpenstackFlavorTabToolbarProps {
  onSearch: (keyword: string) => void
  onRefresh: () => void
}

/**
 * 행위 이력 탭 툴바 (Figma 609:13592 — 검색창 260 + 우측 새로고침, 동작 버튼 없음,
 * specs/029 ui-contract §2.3). 새로고침은 부모가 key 재마운트로 입력값을 초기화한다.
 */
export default function OpenstackFlavorTabToolbar({ onSearch, onRefresh }: OpenstackFlavorTabToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <SearchInput
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onSearch={onSearch}
        placeholder={SEARCH_PLACEHOLDER}
        customSize={{ width: 260 }}
      />
      <IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh} />
    </div>
  )
}
