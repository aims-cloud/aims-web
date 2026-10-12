import { useState, type ReactNode } from 'react'
import { IconButton, SearchInput } from '@innogrid/ui'
import { SEARCH_PLACEHOLDER } from '../model/openstackSecurityGroupPresentation'

interface SecurityGroupTabToolbarProps {
  /** 좌측 버튼 슬롯(규칙 탭: 생성·삭제). 있으면 뒤에 구분선을 그린다 */
  leading?: ReactNode
  onSearch: (keyword: string) => void
  onRefresh: () => void
}

/**
 * 규칙·행위 이력 탭 공용 툴바 (Figma 611:22384 / 611:23143 — [버튼 + 구분선] + 검색창 260 + 우측 새로고침,
 * specs/031 ui-contract §4·§5, R-12). 새로고침은 부모가 key 재마운트로 입력값을 초기화한다.
 */
export default function SecurityGroupTabToolbar({ leading, onSearch, onRefresh }: SecurityGroupTabToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {leading !== undefined && (
          <>
            <div className="flex items-center gap-1.5">{leading}</div>
            <div className="h-7 w-px bg-gray-75" />
          </>
        )}
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
          placeholder={SEARCH_PLACEHOLDER}
          customSize={{ width: 260 }}
        />
      </div>
      <IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh} />
    </div>
  )
}
