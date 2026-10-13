import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'
import { DISABLED_TITLE_UNDEFINED, SEARCH_PLACEHOLDER } from '../model/openstackFloatingIpPresentation'

interface OpenstackFloatingIpToolbarProps {
  /** Enter로 확정된 검색어 */
  onSearch: (keyword: string) => void
  onRefresh: () => void
}

/**
 * 유동 IP 목록 툴바 (Figma 611:24532 — "프로젝트에 IP 할당"/"액션" + 구분선 + 검색창 240 + 우측 엑셀·새로고침,
 * specs/032 contracts/ui-contract.md §2.1). 생성·편집·삭제 버튼은 없다.
 * "프로젝트에 IP 할당"·"액션"·엑셀은 섹션에 결과 화면·드롭다운 항목이 없어 비활성 + title 안내(FR-016, R-06, FIP-DIFF-010).
 * "액션"은 030과 같은 iconNext 버튼이며 드롭다운 항목을 지어내지 않는다. 쓰기 경로·할당 성공 표현을 만들지 않는다.
 * 새로고침은 부모가 key 재마운트로 검색 입력값을 초기화한다(029~031 선례).
 */
export default function OpenstackFloatingIpToolbar({ onSearch, onRefresh }: OpenstackFloatingIpToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" disabled title={DISABLED_TITLE_UNDEFINED}>
            프로젝트에 IP 할당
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
