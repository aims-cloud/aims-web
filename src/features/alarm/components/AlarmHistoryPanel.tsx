import { useState } from 'react'
import { DateField, IconButton, SearchInput, Select, type DateValue } from '@innogrid/ui'
import type {
  AlarmHistoryItemViewModel,
  HistorySearchColumn,
  MessageDetailViewModel,
  OptionItem,
} from '../types/alarm'
import excelIcon from '../assets/excel.svg'
import {
  getMessageDetail,
  HISTORY_SEARCH_COLUMN_OPTIONS,
  LEVEL_FILTER_OPTIONS,
  PERIOD_OPTIONS,
  ROLE_OPTIONS,
  ZONE_OPTIONS,
} from '../model/fixtures'
import { matchesHistoryFilter, type HistoryFilter } from '../model/listFilters'
import AlarmAckHistoryModal from './AlarmAckHistoryModal'
import AlarmAckModal from './AlarmAckModal'
import AlarmHistoryTable from './AlarmHistoryTable'
import MessageDetailModal from './MessageDetailModal'

type OpenModal =
  | { kind: 'ack'; item: AlarmHistoryItemViewModel }
  | { kind: 'ackHistory'; item: AlarmHistoryItemViewModel }
  | { kind: 'message'; detail: MessageDetailViewModel }
  | null

/** DateValue(Date | null) → 'YYYY-MM-DD' (fixture 비교용) */
function toIsoDate(value: DateValue): string | null {
  if (value === null) return null
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${value.getFullYear()}-${month}-${day}`
}

/** '전체' 옵션은 미적용(null)으로 취급한다 */
function optionValue(option: OptionItem | null): string | null {
  return option === null || option.value === 'all' ? null : option.value
}

interface AlarmHistoryPanelProps {
  items: AlarmHistoryItemViewModel[]
  /** 'policy': 정책 하단 패널 발생 이력 탭 — 역할·배포영역 필터를 숨긴다(R-01d) */
  variant?: 'full' | 'policy'
}

/**
 * 알람 발생 이력 패널 (Figma 10:22537 — 필터 행 10:23947 + 테이블).
 * 필터·검색은 페이지 수준 사전 필터로 모든 조건 AND(R-11b 선례).
 * Excel 버튼은 시각만 재현한다(내보내기 동작은 범위 밖 — contracts C-1a).
 */
export default function AlarmHistoryPanel({ items, variant = 'full' }: AlarmHistoryPanelProps) {
  const [levelOption, setLevelOption] = useState<OptionItem | null>(null)
  const [roleOption, setRoleOption] = useState<OptionItem | null>(null)
  const [zoneOption, setZoneOption] = useState<OptionItem | null>(null)
  const [periodOption, setPeriodOption] = useState<OptionItem | null>(null)
  const [rangeStart, setRangeStart] = useState<DateValue>(null)
  const [rangeEnd, setRangeEnd] = useState<DateValue>(null)
  const [columnOption, setColumnOption] = useState<OptionItem | null>(null)
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [openModal, setOpenModal] = useState<OpenModal>(null)

  const searchColumn: HistorySearchColumn =
    columnOption === null || columnOption.value === 'all'
      ? null
      : (columnOption.value as Exclude<HistorySearchColumn, null>)

  const filter: HistoryFilter = {
    level: optionValue(levelOption),
    role: variant === 'policy' ? null : optionValue(roleOption),
    deployZone: variant === 'policy' ? null : optionValue(zoneOption),
    periodPrefix: optionValue(periodOption),
    rangeStart: toIsoDate(rangeStart),
    rangeEnd: toIsoDate(rangeEnd),
    searchColumn,
    keyword: appliedKeyword,
  }
  const filtered = items.filter((item) => matchesHistoryFilter(item, filter))
  const filterActive =
    filter.level !== null ||
    filter.role !== null ||
    filter.deployZone !== null ||
    filter.periodPrefix !== null ||
    filter.rangeStart !== null ||
    filter.rangeEnd !== null ||
    appliedKeyword.trim() !== ''

  const handleRefresh = () => {
    setLevelOption(null)
    setRoleOption(null)
    setZoneOption(null)
    setPeriodOption(null)
    setRangeStart(null)
    setRangeEnd(null)
    setColumnOption(null)
    setKeyword('')
    setAppliedKeyword('')
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Select
              label="알람 레벨"
              options={LEVEL_FILTER_OPTIONS}
              value={levelOption}
              onChange={setLevelOption}
              placeholder="선택해주세요."
              customSize={{ width: 180 }}
            />
            {variant === 'full' && (
              <>
                <Select
                  label="역할"
                  options={ROLE_OPTIONS}
                  value={roleOption}
                  onChange={setRoleOption}
                  placeholder="선택해주세요."
                  customSize={{ width: 160 }}
                />
                <Select
                  label="배포영역"
                  options={ZONE_OPTIONS}
                  value={zoneOption}
                  onChange={setZoneOption}
                  placeholder="선택해주세요."
                  customSize={{ width: 180 }}
                />
              </>
            )}
            <Select
              label="기간"
              options={PERIOD_OPTIONS}
              value={periodOption}
              onChange={setPeriodOption}
              placeholder="선택해주세요."
              customSize={{ width: 160 }}
            />
            <DateField
              isRange
              type="date"
              startDate={rangeStart}
              endDate={rangeEnd}
              onChange={([nextStart, nextEnd]) => {
                setRangeStart(nextStart)
                setRangeEnd(nextEnd)
              }}
            />
          </div>
          <div className="h-7 w-px bg-gray-75" />
          <div className="flex items-center gap-1.5">
            <Select
              options={HISTORY_SEARCH_COLUMN_OPTIONS}
              value={columnOption}
              onChange={setColumnOption}
              placeholder="선택해주세요."
              customSize={{ width: 150 }}
            />
            <SearchInput
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={setAppliedKeyword}
              placeholder="검색어를 입력해주세요."
              customSize={{ width: 240 }}
            />
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {/* Excel 내보내기 — IconButton icon union에 excel 미존재(R-02d), 원본 asset 버튼(시각만) */}
          <button
            type="button"
            aria-label="Excel 내보내기"
            className="flex size-8 items-center justify-center"
          >
            <img src={excelIcon} alt="" className="size-8" />
          </button>
          <IconButton icon="refresh" tooltip="새로고침" onClick={handleRefresh} />
        </div>
      </div>
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 h-[604px] 선례) */}
      <div className="grid h-[560px]">
        <AlarmHistoryTable
          items={filtered}
          filterActive={filterActive}
          onOpenAck={(item) => setOpenModal({ kind: 'ack', item })}
          onOpenAckHistory={(item) => setOpenModal({ kind: 'ackHistory', item })}
          onOpenMessage={(item, entry, channel) =>
            setOpenModal({ kind: 'message', detail: getMessageDetail(item, entry, channel) })
          }
        />
      </div>
      {openModal?.kind === 'ack' && <AlarmAckModal item={openModal.item} onClose={() => setOpenModal(null)} />}
      {openModal?.kind === 'ackHistory' && (
        <AlarmAckHistoryModal item={openModal.item} onClose={() => setOpenModal(null)} />
      )}
      {openModal?.kind === 'message' && (
        <MessageDetailModal detail={openModal.detail} onClose={() => setOpenModal(null)} />
      )}
    </div>
  )
}
