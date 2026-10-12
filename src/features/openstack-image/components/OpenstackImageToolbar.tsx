import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'
import { DISABLED_TITLE_UNDEFINED, SEARCH_PLACEHOLDER } from '../model/openstackImagePresentation'

interface OpenstackImageToolbarProps {
  /** Enter로 확정된 검색어 */
  onSearch: (keyword: string) => void
  onRefresh: () => void
}

/**
 * 이미지 목록 툴바 (Figma 611:18328 — 생성/편집/삭제/액션 + 구분선 + 검색창 240 + 우측 엑셀·새로고침,
 * specs/030 contracts/ui-contract.md §2.1).
 * 생성·편집·삭제·액션·엑셀은 섹션에 결과 화면이 없어 비활성 + title 안내(FR-018, clarify 확정, research R-05).
 * 새로고침은 부모가 key 재마운트로 검색 입력값을 초기화한다(029 선례).
 */
export default function OpenstackImageToolbar({ onSearch, onRefresh }: OpenstackImageToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" disabled title={DISABLED_TITLE_UNDEFINED}>
            생성
          </Button>
          <Button color="secondary" disabled title={DISABLED_TITLE_UNDEFINED}>
            편집
          </Button>
          <Button color="secondary" disabled title={DISABLED_TITLE_UNDEFINED}>
            삭제
          </Button>
          <Button color="secondary" variant="iconNext" disabled title={DISABLED_TITLE_UNDEFINED}>
            액션
          </Button>
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
          placeholder={SEARCH_PLACEHOLDER}
          customSize={{ width: 240 }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <IconButton icon="excel" tooltip="엑셀 내보내기" disabled title={DISABLED_TITLE_UNDEFINED} />
        <IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh} />
      </div>
    </div>
  )
}
