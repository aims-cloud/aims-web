import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'

interface VirtualServerGroupToolbarProps {
  /** 선택이 없으면 편집·삭제 비활성(ui-contract §2) */
  hasSelection: boolean
  onCreate: () => void
  onEdit: () => void
  onDelete: () => void
  /** Enter로 확정된 검색어 */
  onSearch: (keyword: string) => void
  onRefresh: () => void
  isRefreshing?: boolean
}

/**
 * 목록 툴바 (Figma 1:33413 — 생성/편집/삭제/동작 + 구분선 + 검색창 240 + 우측 새로고침).
 * "동작" 드롭다운은 메뉴 항목이 미확정이라 버튼만 비활성으로 둔다(spec Clarification Q3).
 * VSG-API-UI-DIFF-027: API 발견을 이유로 메뉴 항목을 만들지 않는다(그룹 CRUD는 별도 버튼으로 연결됨).
 * 새로고침은 부모가 key 재마운트로 입력 상태를 초기화한다(014 선례).
 */
export default function VirtualServerGroupToolbar({
  hasSelection,
  onCreate,
  onEdit,
  onDelete,
  onSearch,
  onRefresh,
  isRefreshing = false,
}: VirtualServerGroupToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" onClick={onCreate}>
            생성
          </Button>
          <Button color="secondary" disabled={!hasSelection} onClick={onEdit}>
            편집
          </Button>
          <Button color="secondary" disabled={!hasSelection} onClick={onDelete}>
            삭제
          </Button>
          <Button color="secondary" variant="iconNext" disabled title="메뉴 항목 확인 필요">
            동작
          </Button>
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
      <IconButton icon="refresh" tooltip="새로고침" isLoading={isRefreshing} onClick={onRefresh} />
    </div>
  )
}
