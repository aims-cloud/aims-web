import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'
import dropdownArrowIcon from '../assets/dropdown-arrow.svg'

interface TopologyToolbarProps {
  onClickCreate: () => void
  /** 검색창에서 Enter로 확정된 검색어(SRH-INTERACTION-SUBMIT). */
  onSearch: (keyword: string) => void
  onRefresh: () => void
}

/**
 * 목록 상단 툴바 (Figma 1:35951).
 * 편집·삭제·동작 버튼은 후속 화면이 Figma에 정의되지 않아 표시 전용이다(FR-020).
 * "동작"은 트리거 외형만 렌더하고 DropdownMenu에 연결하지 않는다 —
 * 빈 메뉴 패널이 열리는 상태 자체가 Figma 미정의다(tasks.md T018).
 */
export default function TopologyToolbar({
  onClickCreate,
  onSearch,
  onRefresh,
}: TopologyToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" onClick={onClickCreate}>
            생성
          </Button>
          <Button color="secondary">편집</Button>
          <Button color="secondary">삭제</Button>
          <Button color="secondary">
            <span className="flex items-center gap-2">
              동작
              <img src={dropdownArrowIcon} alt="" className="size-4" />
            </span>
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
      <IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh} />
    </div>
  )
}
