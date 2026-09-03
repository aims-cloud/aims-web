import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'

interface BillingAdjustmentToolbarProps {
  /** 보정 Row 선택 여부 — 없으면 편집·삭제 비활성(FR-028). */
  hasSelection: boolean
  /** 확정된 청구 — 생성·편집·삭제 전체 비활성(FR-025 잠금). */
  mutationDisabled: boolean
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  /** 사유 검색어(Enter 확정 — FR-028). */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * 금액 보정 관리 툴바 (Figma 10:108733 하단 — 생성/편집/삭제 + 검색, 우측 refresh만).
 * 새로고침은 패널이 key 재마운트로 입력 상태를 초기화한다(011 선례).
 */
export default function BillingAdjustmentToolbar({
  hasSelection,
  mutationDisabled,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onSearch,
  onClickRefresh,
}: BillingAdjustmentToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" disabled={mutationDisabled} onClick={onClickCreate}>
            생성
          </Button>
          <Button
            color="secondary"
            disabled={mutationDisabled || !hasSelection}
            onClick={onClickEdit}
          >
            편집
          </Button>
          <Button
            color="secondary"
            disabled={mutationDisabled || !hasSelection}
            onClick={onClickDelete}
          >
            삭제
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
      <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
    </div>
  )
}
