import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'

interface GroupMemberToolbarProps {
  checkedCount: number
  onAdd: () => void
  onDetach: () => void
  onSearch: (keyword: string) => void
  onRefresh: () => void
  isRefreshing?: boolean
}

/**
 * 상세 > 가상서버 탭 툴바 (Figma 1:51354 — 추가·삭제 + 구분선 + 검색창 + 우측 아이콘 2개).
 * 우측 표 아이콘은 기능이 미정이라 비활성으로만 배치한다. "삭제"는 그룹 소속 해제다(FR-034).
 */
export default function GroupMemberToolbar({
  checkedCount,
  onAdd,
  onDetach,
  onSearch,
  onRefresh,
  isRefreshing = false,
}: GroupMemberToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="secondary" onClick={onAdd}>
            추가
          </Button>
          <Button color="secondary" disabled={checkedCount === 0} onClick={onDetach}>
            삭제
          </Button>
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
        <IconButton icon="list" tooltip="확인 필요" disabled />
        <IconButton icon="refresh" tooltip="새로고침" isLoading={isRefreshing} onClick={onRefresh} />
      </div>
    </div>
  )
}
