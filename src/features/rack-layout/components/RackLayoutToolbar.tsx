import { useState } from 'react'
import { IconButton, SearchInput, Select } from '@innogrid/ui'
import type { RackFilter, LocationFilterKey } from '../model/rackLayoutFilters'
import { LOCATION_FILTER_ORDER } from '../model/rackLayoutFilters'

interface OptionItem {
  label: string
  value: string
}

const LOCATION_LABELS: Record<LocationFilterKey, string> = {
  location: '장소',
  floorNo: '층',
  zoneName: '구역',
  rowNo: '열',
  positionNo: '위치',
}

interface RackLayoutToolbarProps {
  classificationOptions: string[]
  /** key별 옵션 — 상위 선택이 반영된 파생값(rackLayoutFilters.locationOptionsFor) */
  locationOptions: Record<LocationFilterKey, string[]>
  filter: RackFilter
  /** 랙 목록 조회 중 — Select 는 조회 중 시각 상태(innogrid Select `isLoading`) */
  optionsLoading: boolean
  /** 랙 목록 조회 실패 — innogrid Select `isError`(비활성 + 실패 placeholder) */
  optionsError: boolean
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
 * 랙실장도 툴바 (Figma 13:128593 — specs/019 US2/US3/US7, ResourceUsageToolbar 선례).
 * Select 6종은 label 인라인 표기 + '선택해주세요.' placeholder.
 *
 * RACK-LAYOUT-API-UI-DIFF-005: 필터 키는 API 쿼리 파라미터명과 1:1이다.
 * RACK-LAYOUT-API-UI-DIFF-006: 옵션은 무필터 랙 목록 응답에서 파생한다(옵션 API 부재).
 * RACK-LAYOUT-API-UI-DIFF-017/018: 편집·PDF 는 쓰기·PDF endpoint 가 없어 이번 연동에서도
 *   구현하지 않는다 — 동작하지 않는 활성 버튼 대신 비활성으로 지원 여부를 드러낸다.
 * RACK-LAYOUT-API-UI-DIFF-019: 새로고침은 입력을 초기화하지 않고 서버 재조회만 한다.
 */
export default function RackLayoutToolbar({
  classificationOptions,
  locationOptions,
  filter,
  optionsLoading,
  optionsError,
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
          value={classificationItems.find((option) => option.value === filter.category) ?? null}
          onChange={(next) => onChangeClassification(next?.value ?? null)}
          placeholder="선택해주세요."
          isLoading={optionsLoading}
          isError={optionsError}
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
              isLoading={optionsLoading}
              isError={optionsError}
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
        <IconButton icon="edit" tooltip="편집은 아직 지원하지 않습니다." disabled />
        <IconButton icon="pdf" tooltip="PDF 내보내기는 아직 지원하지 않습니다." disabled />
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
