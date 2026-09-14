import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { IpAddressViewModel, IpSearchColumn } from '../types/ipAddress'

export interface FilterOption {
  value: string
  label: string
}

/** 라벨형 필터의 "전체" 옵션 — Figma 기본 표시값. */
const ALL_OPTION: FilterOption = { value: 'all', label: '전체' }

interface StatusOption {
  value: 'all' | Exclude<IpAddressViewModel['status'], 'unknown'>
  label: string
}

const STATUS_ALL: StatusOption = { value: 'all', label: '전체' }

/** IP-ADDRESS-API-UI-DIFF-005: 서버 status enum RESERVED|ALLOCATED에 대응(unknown은 필터 없음) */
const STATUS_OPTIONS: StatusOption[] = [
  STATUS_ALL,
  { value: 'allocated', label: '할당됨' },
  { value: 'reserved', label: '예약됨' },
]

interface SearchColumnOption {
  value: Exclude<IpSearchColumn, null>
  label: string
}

/** IP-ADDRESS-API-UI-DIFF-006: 서버 searchField IP|RESOURCE|DESCRIPTION 3종. 기본 선택은 "IP 주소"(Figma) */
const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'ip', label: 'IP 주소' },
  { value: 'resource', label: '할당된 자원' },
  { value: 'description', label: '설명' },
]

interface IpAddressToolbarProps {
  /** 체크박스 선택 수 — 편집은 정확히 1건, 삭제는 1건 이상에서 활성(spec Assumptions). */
  selectedCount: number
  /** IP-ADDRESS-API-UI-DIFF-008: 네트워크 구역 옵션 — 페이지가 `GET /network/zones` 결과로 생성해 주입(research R-02). */
  zoneOptions: FilterOption[]
  zonesLoading?: boolean
  zonesError?: boolean
  /** 현재 구역의 서브넷 옵션(`GET /network/subnets?zoneId=`). null이면 구역 미선택 — 서브넷 필터 비활성(FR-008). */
  subnetOptions: FilterOption[] | null
  subnetsLoading?: boolean
  subnetsError?: boolean
  /** 서브넷 필터 현재 값(controlled — 구역 변경 시 페이지가 초기화, analyze U1). */
  subnetFilter: string | null
  onChangeZoneFilter: (zoneId: string | null) => void
  onChangeSubnetFilter: (subnetId: string | null) => void
  onChangeStatusFilter: (status: Exclude<IpAddressViewModel['status'], 'unknown'> | null) => void
  onChangeSearchColumn: (column: Exclude<IpSearchColumn, null>) => void
  onSearch: (keyword: string) => void
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  onClickRefresh: () => void
  /** IP-ADDRESS-API-UI-DIFF-007: 재조회 중 새로고침 비활성 */
  isRefreshing?: boolean
}

/**
 * IP 주소 목록 툴바 (Figma 1:53597).
 * 필터 3종: 구역(200px) → 종속 서브넷(200px — 구역 미선택 시 isDisabled,
 * plan Complexity Tracking에 정당화된 예외) → 상태(160px).
 * IP-ADDRESS-API-UI-DIFF-005·006: 필터·검색은 페이지가 서버 파라미터로 보낸다(이 컴포넌트는 값만 올린다).
 * IP-ADDRESS-API-UI-DIFF-019: 헤더 전체 선택은 현재 페이지 범위(Clarify Q2) — 선택 건수 안내로 범위를 알린다.
 */
export default function IpAddressToolbar({
  selectedCount,
  zoneOptions,
  zonesLoading = false,
  zonesError = false,
  subnetOptions,
  subnetsLoading = false,
  subnetsError = false,
  subnetFilter,
  onChangeZoneFilter,
  onChangeSubnetFilter,
  onChangeStatusFilter,
  onChangeSearchColumn,
  onSearch,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onClickRefresh,
  isRefreshing = false,
}: IpAddressToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const [zoneOption, setZoneOption] = useState<FilterOption>(ALL_OPTION)
  const [statusOption, setStatusOption] = useState<StatusOption>(STATUS_ALL)
  const [columnOption, setColumnOption] = useState<SearchColumnOption>(SEARCH_COLUMN_OPTIONS[0])

  const isSubnetDisabled = subnetOptions === null || subnetsError
  const subnetSelectOptions = [ALL_OPTION, ...(subnetOptions ?? [])]
  const subnetValue =
    subnetFilter === null
      ? ALL_OPTION
      : (subnetSelectOptions.find((option) => option.value === subnetFilter) ?? ALL_OPTION)

  return (
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" onClick={onClickCreate}>
            생성
          </Button>
          <Button color="secondary" disabled={selectedCount !== 1} onClick={onClickEdit}>
            편집
          </Button>
          <Button color="secondary" disabled={selectedCount === 0} onClick={onClickDelete}>
            삭제
          </Button>
          {selectedCount > 0 && (
            <span className="pl-1 text-[13px] text-gray-600">{selectedCount}건 선택 (전체 선택은 현재 페이지 기준)</span>
          )}
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <div className="flex items-center gap-1.5">
          <Select
            label="네트워크 구역"
            options={[ALL_OPTION, ...zoneOptions]}
            value={zoneOption}
            onChange={(next) => {
              const selected = next ?? ALL_OPTION
              setZoneOption(selected)
              onChangeZoneFilter(selected.value === 'all' ? null : selected.value)
            }}
            isLoading={zonesLoading}
            isError={zonesError}
            isDisabled={zonesError}
            description={zonesError ? '네트워크 구역을 불러오지 못했습니다.' : undefined}
            customSize={{ width: 200 }}
          />
          {/* 구역 미선택 시 비활성 — isDisabled는 MCP 미문서화지만 Figma의 비활성
              시각·조작 차단을 재현하는 유일한 수단으로 정당화됨(plan Complexity Tracking). */}
          <Select
            label="서브넷 (CIDR)"
            options={subnetSelectOptions}
            value={subnetValue}
            onChange={(next) => {
              const selected = next ?? ALL_OPTION
              onChangeSubnetFilter(selected.value === 'all' ? null : selected.value)
            }}
            isLoading={subnetsLoading}
            isError={subnetsError}
            isDisabled={isSubnetDisabled}
            description={subnetsError ? '서브넷을 불러오지 못했습니다.' : undefined}
            customSize={{ width: 200 }}
          />
          <Select
            label="상태"
            options={STATUS_OPTIONS}
            value={statusOption}
            onChange={(next) => {
              const selected = next ?? STATUS_ALL
              setStatusOption(selected)
              onChangeStatusFilter(selected.value === 'all' ? null : selected.value)
            }}
            customSize={{ width: 160 }}
          />
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <div className="flex items-center gap-1.5">
          <Select
            options={SEARCH_COLUMN_OPTIONS}
            value={columnOption}
            onChange={(next) => {
              const selected = next ?? SEARCH_COLUMN_OPTIONS[0]
              setColumnOption(selected)
              onChangeSearchColumn(selected.value)
            }}
            customSize={{ width: 140 }}
          />
          <SearchInput
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onSearch={onSearch}
            placeholder="검색어를 입력해주세요."
            customSize={{ width: 260 }}
          />
        </div>
      </div>
      <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} disabled={isRefreshing} />
    </div>
  )
}
