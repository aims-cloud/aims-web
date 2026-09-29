import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { OptionSelectState } from '../api/alarmQueries'
import { POLICY_SEARCH_COLUMN_OPTIONS } from '../model/options'
import type { OptionItem } from '../types/alarm'

/** 역할·배포영역 Select 1개분 — 옵션·상태·현재 선택(OptionItem | null, undefined 금지)은 부모(AlarmPolicyPanel)가 공급 */
export interface ScopeFilterSelect {
  options: OptionItem[]
  state: OptionSelectState
  value: OptionItem | null
  onChange: (next: OptionItem | null) => void
}

interface AlarmPolicyToolbarProps {
  /** RESOURCE-EXPLORER-API-UI-DIFF-017: 자원 탐색기 스코프 사용 시 역할·배포영역 Select 숨김(이때 roleFilter·areaFilter 는 무시) */
  hideScopeFilters?: boolean
  roleFilter?: ScopeFilterSelect
  areaFilter?: ScopeFilterSelect
  /** 정확히 1건 선택 시에만 편집·복제·삭제 활성(contracts C-1b — Figma 무정의 합리 기본, DIFF-027 유지) */
  hasSingleSelection: boolean
  /** 복제 요청 진행 중 — 중복 클릭 방지 */
  isCloning: boolean
  onClickCreate: () => void
  onClickEdit: () => void
  onClickClone: () => void
  onClickDelete: () => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * 정책 목록 툴바 (Figma 10:32618 — 생성 primary + 편집/복제/삭제 secondary,
 * 역할·배포영역 라벨 드롭다운, 검색대상+검색창, 새로고침).
 * 새로고침은 부모가 key 재마운트로 입력 상태를 초기화한다(005 선례).
 * 역할·배포영역 Select 는 role-candidates·area-candidates 옵션(ALARM-API-UI-DIFF-043·044 — alarmQueries 참조). 선택 상태는 AlarmPolicyPanel.applied.
 * 검색대상 Select 는 API 미지원으로 '전체' 고정 비활성(ALARM-API-UI-DIFF-004 — AlarmHistoryPanel 주석 참조).
 */
export default function AlarmPolicyToolbar({
  hideScopeFilters = false,
  roleFilter,
  areaFilter,
  hasSingleSelection,
  isCloning,
  onClickCreate,
  onClickEdit,
  onClickClone,
  onClickDelete,
  onSearch,
  onClickRefresh,
}: AlarmPolicyToolbarProps) {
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
          <Button color="secondary" disabled={!hasSingleSelection || isCloning} isLoading={isCloning} onClick={onClickClone}>
            복제
          </Button>
          <Button color="secondary" disabled={!hasSingleSelection} onClick={onClickDelete}>
            삭제
          </Button>
        </div>
        {!hideScopeFilters && roleFilter !== undefined && areaFilter !== undefined && (
          <>
            <div className="h-7 w-px bg-gray-75" />
            <div className="flex items-center gap-1.5">
              <Select
                label="역할"
                options={roleFilter.options}
                value={roleFilter.value}
                onChange={roleFilter.onChange}
                {...roleFilter.state}
                customSize={{ width: 160 }}
              />
              <Select
                label="배포영역"
                options={areaFilter.options}
                value={areaFilter.value}
                onChange={areaFilter.onChange}
                {...areaFilter.state}
                customSize={{ width: 200 }}
              />
            </div>
          </>
        )}
        <div className="h-7 w-px bg-gray-75" />
        <div className="flex items-center gap-1.5">
          <Select options={POLICY_SEARCH_COLUMN_OPTIONS} value={POLICY_SEARCH_COLUMN_OPTIONS[0]} isDisabled customSize={{ width: 150 }} />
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
