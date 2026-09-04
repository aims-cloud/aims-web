import { useState } from 'react'
import { IconButton, SearchInput, Select } from '@innogrid/ui'
import type { RackFilter, LocationFilterKey } from '../model/rackLayoutFilters'
import { LOCATION_FILTER_ORDER } from '../model/rackLayoutFilters'

interface OptionItem {
  label: string
  value: string
}

const LOCATION_LABELS: Record<LocationFilterKey, string> = {
  place: '장소',
  floor: '층',
  zone: '구역',
  row: '열',
  position: '위치',
}

/** 편집 seam — 편집 화면·DnD는 별도 Figma 정의 후 연동 범위(FR-017). */
function handleEditSeam() {
  // no-op: specs/019 우측 편집 아이콘(Figma 13:128594)
}

/** PDF 내보내기 seam — 실제 파일 생성은 API 연동 범위, 라이브러리 금지(FR-017). */
function handleExportPdfSeam() {
  // no-op: specs/019 우측 PDF 아이콘
}

interface RackLayoutToolbarProps {
  classificationOptions: string[]
  /** key별 옵션 — 상위 선택이 반영된 파생값(rackLayoutFilters.locationOptionsFor) */
  locationOptions: Record<LocationFilterKey, string[]>
  filter: RackFilter
  onChangeClassification: (value: string | null) => void
  /** 종속 초기화는 페이지가 applyLocationChange로 처리한다(단일 관리) */
  onChangeLocation: (key: LocationFilterKey, value: string | null) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

function toOptions(values: string[]): OptionItem[] {
  return values.map((value) => ({ label: value, value }))
}

/**
 * 랙실장도 툴바 (Figma 13:128594 — specs/019 US2/US3/US7, ResourceUsageToolbar 선례).
 * Select 6종은 label 인라인 표기 + '선택해주세요.' placeholder(분류 160·나머지 150).
 */
export default function RackLayoutToolbar({
  classificationOptions,
  locationOptions,
  filter,
  onChangeClassification,
  onChangeLocation,
  onSearch,
  onClickRefresh,
}: RackLayoutToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const classificationItems = toOptions(classificationOptions)

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-1.5">
        <Select
          label="분류"
          options={classificationItems}
          value={
            classificationItems.find((option) => option.value === filter.classification) ?? null
          }
          onChange={(next) => onChangeClassification(next?.value ?? null)}
          placeholder="선택해주세요."
          customSize={{ width: 160 }}
        />
        {LOCATION_FILTER_ORDER.map((key) => {
          const items = toOptions(locationOptions[key])
          return (
            <Select
              key={key}
              label={LOCATION_LABELS[key]}
              options={items}
              value={items.find((option) => option.value === filter[key]) ?? null}
              onChange={(next) => onChangeLocation(key, next?.value ?? null)}
              // Figma 근사 150px — 설치 Select의 인라인 label 간격이 넓어 줄바꿈이 생겨 164로 보정
              placeholder="선택해주세요."
              customSize={{ width: 164 }}
            />
          )
        })}
        <div className="mx-1.5 h-7 w-px bg-gray-75" />
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
          placeholder="검색어를 입력해주세요."
          customSize={{ width: 280 }}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <IconButton icon="edit" tooltip="편집" onClick={handleEditSeam} />
        <IconButton icon="pdf" tooltip="PDF 내보내기" onClick={handleExportPdfSeam} />
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
