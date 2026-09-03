import { useState } from 'react'
import { DateField, IconButton, SearchInput, Select, type DateValue } from '@innogrid/ui'
import type { ResourceUsageKind } from '../types/resourceUsage'
import {
  DATE_SETTING_OPTIONS,
  resourceOptionsFor,
  tagOptionsFor,
  zoneOptionsFor,
  type OptionItem,
  type ResourceUsageFilter,
} from '../model/resourceUsageFilters'
import excelIcon from '../assets/excel.svg'

/** DateValue → 'YYYY-MM-DD' (fixture observedDate 비교 — 011 선례) */
function toIsoDate(value: DateValue): string | null {
  if (value === null) return null
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${value.getFullYear()}-${month}-${day}`
}

interface ResourceUsageToolbarProps {
  kind: ResourceUsageKind
  onChangeFilter: (patch: Partial<ResourceUsageFilter>) => void
  onClickRefresh: () => void
}

/** 상단 Excel 내보내기 seam — 실제 XLSX 생성·다운로드는 API 연동 범위(FR-020) */
function handleExportListExcel() {
  // no-op: specs/013 US8
}

/**
 * kind별 필터 툴바 (Figma 10:99826·15:185557·15:187100 — R-1b).
 * 노드: 리소스·배포영역·날짜설정·날짜·검색 / 가상서버: +태그(Figma 6종 — R-1e) /
 * 파드: 배포영역·날짜설정·날짜·검색. 날짜는 단일 YYYY-MM-DD(Clarifications).
 * 새로고침은 부모가 key 재마운트로 입력 상태를 초기화한다(011 선례).
 */
export default function ResourceUsageToolbar({ kind, onChangeFilter, onClickRefresh }: ResourceUsageToolbarProps) {
  const [resourceOption, setResourceOption] = useState<OptionItem | null>(null)
  const [zoneOption, setZoneOption] = useState<OptionItem | null>(null)
  const [tagOption, setTagOption] = useState<OptionItem | null>(null)
  const [dateSettingOption, setDateSettingOption] = useState<OptionItem | null>(null)
  const [date, setDate] = useState<DateValue>(null)
  const [keyword, setKeyword] = useState('')

  const showResource = kind !== 'pod'
  const showTag = kind === 'virtual-server'

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-1.5">
        {showResource && (
          <Select
            label="리소스"
            options={resourceOptionsFor(kind)}
            value={resourceOption}
            onChange={(next) => {
              setResourceOption(next)
              onChangeFilter({ resource: next?.value ?? 'all' })
            }}
            placeholder="선택해주세요."
            customSize={{ width: 200 }}
          />
        )}
        <Select
          label="배포영역"
          options={zoneOptionsFor(kind)}
          value={zoneOption}
          onChange={(next) => {
            setZoneOption(next)
            onChangeFilter({ zone: next?.value ?? 'all' })
          }}
          placeholder="선택해주세요."
          customSize={{ width: 200 }}
        />
        {showTag && (
          <Select
            label="태그"
            options={tagOptionsFor(kind)}
            value={tagOption}
            onChange={(next) => {
              setTagOption(next)
              onChangeFilter({ tag: next?.value ?? 'all' })
            }}
            placeholder="선택해주세요."
            customSize={{ width: 200 }}
          />
        )}
        <Select
          label="날짜 설정"
          options={DATE_SETTING_OPTIONS}
          value={dateSettingOption}
          onChange={(next) => {
            setDateSettingOption(next)
            onChangeFilter({ dateSetting: next?.value ?? 'all' })
          }}
          placeholder="선택해주세요."
          customSize={{ width: 200 }}
        />
        <DateField
          type="date"
          startDate={date}
          onChange={(next: DateValue) => {
            setDate(next)
            onChangeFilter({ date: toIsoDate(next) })
          }}
        />
        <div className="mx-1.5 h-7 w-px bg-gray-75" />
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={(next: string) => onChangeFilter({ keyword: next })}
          placeholder="검색어를 입력해주세요."
          customSize={{ width: 240 }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="목록 Excel 내보내기"
          onClick={handleExportListExcel}
          className="flex size-8 items-center justify-center"
        >
          <img src={excelIcon} alt="" className="size-8" />
        </button>
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
