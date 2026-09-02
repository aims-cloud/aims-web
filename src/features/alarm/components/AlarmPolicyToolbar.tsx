import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { OptionItem, PolicySearchColumn } from '../types/alarm'
import { POLICY_SEARCH_COLUMN_OPTIONS, ROLE_OPTIONS, ZONE_OPTIONS } from '../model/fixtures'

interface AlarmPolicyToolbarProps {
  /** 정확히 1건 선택 시에만 편집·복제·삭제 활성(contracts C-1b — Figma 무정의 합리 기본) */
  hasSingleSelection: boolean
  onClickCreate: () => void
  onClickEdit: () => void
  onClickClone: () => void
  onClickDelete: () => void
  onChangeRole: (role: string | null) => void
  onChangeZone: (zone: string | null) => void
  onChangeSearchColumn: (column: PolicySearchColumn) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * 정책 목록 툴바 (Figma 10:32618 — 생성 primary + 편집/복제/삭제 secondary,
 * 역할·배포영역 라벨 드롭다운, 검색대상+검색창, 새로고침).
 * 새로고침은 부모가 key 재마운트로 입력 상태를 초기화한다(005 선례).
 */
export default function AlarmPolicyToolbar({
  hasSingleSelection,
  onClickCreate,
  onClickEdit,
  onClickClone,
  onClickDelete,
  onChangeRole,
  onChangeZone,
  onChangeSearchColumn,
  onSearch,
  onClickRefresh,
}: AlarmPolicyToolbarProps) {
  const [roleOption, setRoleOption] = useState<OptionItem | null>(null)
  const [zoneOption, setZoneOption] = useState<OptionItem | null>(null)
  const [columnOption, setColumnOption] = useState<OptionItem | null>(null)
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" onClick={onClickCreate}>
            생성
          </Button>
          <Button color="secondary" disabled={!hasSingleSelection} onClick={onClickEdit}>
            편집
          </Button>
          <Button color="secondary" disabled={!hasSingleSelection} onClick={onClickClone}>
            복제
          </Button>
          <Button color="secondary" disabled={!hasSingleSelection} onClick={onClickDelete}>
            삭제
          </Button>
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <div className="flex items-center gap-1.5">
          <Select
            label="역할"
            options={ROLE_OPTIONS}
            value={roleOption}
            onChange={(next) => {
              setRoleOption(next)
              onChangeRole(next === null || next.value === 'all' ? null : next.value)
            }}
            placeholder="선택해주세요."
            customSize={{ width: 160 }}
          />
          <Select
            label="배포영역"
            options={ZONE_OPTIONS}
            value={zoneOption}
            onChange={(next) => {
              setZoneOption(next)
              onChangeZone(next === null || next.value === 'all' ? null : next.value)
            }}
            placeholder="선택해주세요."
            customSize={{ width: 200 }}
          />
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <div className="flex items-center gap-1.5">
          <Select
            options={POLICY_SEARCH_COLUMN_OPTIONS}
            value={columnOption}
            onChange={(next) => {
              setColumnOption(next)
              onChangeSearchColumn(
                next === null || next.value === 'all'
                  ? null
                  : (next.value as Exclude<PolicySearchColumn, null>),
              )
            }}
            placeholder="선택해주세요."
            customSize={{ width: 150 }}
          />
          <SearchInput
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onSearch={onSearch}
            placeholder="검색어를 입력해주세요."
            customSize={{ width: 240 }}
          />
        </div>
      </div>
      <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
    </div>
  )
}
