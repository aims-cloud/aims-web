import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { DateField, IconButton, SearchInput, Select, type DateValue } from '@innogrid/ui'
import { findOptionByValue } from '../api/alarmMapper'
import { alarmErrorMessage, alarmKeys, toOptionSelectState, useAlarmHistories, useAreaOptions, useRoleOptions } from '../api/alarmQueries'
import { useSyncFilterWithOptions } from './useSyncFilterWithOptions'
import {
  initialHistoryQuery,
  isValidRange,
  rangeFromPreset,
  toLocalDateString,
  withHistoryFilter,
  withHistoryPage,
  type AlarmScope,
  type AppliedHistoryQuery,
} from '../model/alarmQuery'
import {
  HISTORY_SEARCH_COLUMN_OPTIONS,
  LEVEL_FILTER_OPTIONS,
  PERIOD_PRESET_OPTIONS,
  type PeriodPreset,
} from '../model/options'
import type { AlarmChannel, AlarmHistoryItemViewModel, AlarmLevel, OptionItem } from '../types/alarm'
import excelIcon from '../assets/excel.svg'
import AlarmAckHistoryModal from './AlarmAckHistoryModal'
import AlarmAckModal from './AlarmAckModal'
import AlarmHistoryTable from './AlarmHistoryTable'
import MessageDetailModal from './MessageDetailModal'

type OpenModal =
  | { kind: 'ack'; item: AlarmHistoryItemViewModel }
  | { kind: 'ackHistory'; alarmId: string }
  | { kind: 'message'; alarmId: string; deliveryId: string; channel: AlarmChannel }
  | null

function toIsoDate(value: DateValue): string | null {
  return value === null ? null : toLocalDateString(value)
}

function fromIsoDate(value: string | null): DateValue {
  if (value === null) return null
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const INVALID_RANGE_MESSAGE = '유효하지 않은 기간입니다. 시작일과 종료일을 확인해주세요.'
const SEARCH_ALL_OPTION = HISTORY_SEARCH_COLUMN_OPTIONS[0]
const PRESET_OPTIONS: OptionItem[] = PERIOD_PRESET_OPTIONS

interface AlarmHistoryPanelProps {
  /** 'policy': 정책 하단 패널·상세 페이지 발생 이력 탭 — 역할·배포영역 필터를 숨기고 policyId 로 조회 */
  variant?: 'full' | 'policy'
  policyId?: string
  /**
   * RESOURCE-EXPLORER-API-UI-DIFF-017: 자원 탐색기 알람 탭 스코프(areaId / resourceType+resourceId).
   * 주어지면 역할·배포영역 Select를 숨기고 모든 조회에 병합한다(query key 포함).
   */
  scope?: AlarmScope
}

/**
 * 알람 발생 이력 패널 (Figma 10:22537 — 필터 행 10:23947 + 테이블).
 * 툴바 입력(draft)과 적용 조건(applied)을 분리하고, applied 전체가 query key 가 된다.
 * Excel 버튼은 시각만(API 부재 — ALARM-API-UI-DIFF-012: 감사 로그와 동일하게 내보내기 endpoint 없음, 시각 표시 유지).
 */
export default function AlarmHistoryPanel({ variant = 'full', policyId, scope }: AlarmHistoryPanelProps) {
  const [applied, setApplied] = useState<AppliedHistoryQuery>(() => initialHistoryQuery(new Date(), policyId ?? null, scope ?? null))
  const [levelOption, setLevelOption] = useState<OptionItem | null>(null)
  const [presetOption, setPresetOption] = useState<OptionItem | null>(PRESET_OPTIONS[0])
  const [rangeStart, setRangeStart] = useState<DateValue>(() => fromIsoDate(applied.from))
  const [rangeEnd, setRangeEnd] = useState<DateValue>(() => fromIsoDate(applied.to))
  const [keyword, setKeyword] = useState('')
  const [openModal, setOpenModal] = useState<OpenModal>(null)

  const rangeValid = isValidRange(applied.from, applied.to)
  const histories = useAlarmHistories(applied, rangeValid)
  const queryClient = useQueryClient()

  const applyFilter = (patch: Parameters<typeof withHistoryFilter>[1]) => setApplied((prev) => withHistoryFilter(prev, patch))

  // 역할·배포영역 옵션 — 스코프·정책 탭에서는 Select 자체를 그리지 않으므로 조회하지 않는다(DIFF-048)
  const showScopeFilters = variant === 'full' && scope === undefined
  const roleOptions = useRoleOptions(showScopeFilters)
  const areaOptions = useAreaOptions(applied.roleName, showScopeFilters)
  useSyncFilterWithOptions(roleOptions, applied.roleName, () => applyFilter({ roleName: null }))
  useSyncFilterWithOptions(areaOptions, applied.areaId, () => applyFilter({ areaId: null }))

  const handlePreset = (option: OptionItem | null) => {
    setPresetOption(option)
    const preset = (option?.value ?? 'custom') as PeriodPreset
    const range = rangeFromPreset(preset, new Date())
    if (range === null) return
    setRangeStart(fromIsoDate(range.from))
    setRangeEnd(fromIsoDate(range.to))
    applyFilter({ from: range.from, to: range.to })
  }

  const handleRangeChange = ([nextStart, nextEnd]: [DateValue, DateValue]) => {
    setRangeStart(nextStart)
    setRangeEnd(nextEnd)
    setPresetOption(PRESET_OPTIONS[3])
    applyFilter({ from: toIsoDate(nextStart), to: toIsoDate(nextEnd) })
  }

  const handleRefresh = () => {
    const initial = initialHistoryQuery(new Date(), policyId ?? null, scope ?? null)
    setApplied(initial)
    setLevelOption(null)
    setPresetOption(PRESET_OPTIONS[0])
    setRangeStart(fromIsoDate(initial.from))
    setRangeEnd(fromIsoDate(initial.to))
    setKeyword('')
    // 옵션 재조회 경로 ① (DIFF-049) — 실패한 옵션도 새로고침으로 다시 시도한다
    void queryClient.invalidateQueries({ queryKey: alarmKeys.options })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="flex items-start gap-1.5">
            <Select
              label="알람 레벨"
              options={LEVEL_FILTER_OPTIONS}
              value={levelOption}
              onChange={(next) => {
                setLevelOption(next)
                applyFilter({ level: next === null || next.value === 'all' ? null : (next.value as AlarmLevel) })
              }}
              placeholder="선택해주세요."
              customSize={{ width: 180 }}
            />
            {showScopeFilters && (
              <>
                {/* 역할·배포영역 옵션은 role-candidates·area-candidates(DIFF-043·044, alarmQueries 참조). '전체' = value null = 파라미터 미전달 */}
                <Select
                  label="역할"
                  options={roleOptions.data ?? []}
                  value={findOptionByValue(roleOptions.data ?? [], applied.roleName)}
                  onChange={(next) => applyFilter({ roleName: next?.value ?? null })}
                  {...toOptionSelectState(roleOptions, 'filter')}
                  customSize={{ width: 160 }}
                />
                <Select
                  label="배포영역"
                  options={areaOptions.data ?? []}
                  value={findOptionByValue(areaOptions.data ?? [], applied.areaId)}
                  onChange={(next) => applyFilter({ areaId: next?.value ?? null })}
                  {...toOptionSelectState(areaOptions, 'filter')}
                  customSize={{ width: 180 }}
                />
              </>
            )}
            <Select
              label="기간"
              options={PRESET_OPTIONS}
              value={presetOption}
              onChange={handlePreset}
              placeholder="선택해주세요."
              customSize={{ width: 160 }}
            />
            <div className="flex flex-col gap-1">
              <DateField
                isRange
                type="date"
                variant={rangeValid ? 'default' : 'err'}
                startDate={rangeStart}
                endDate={rangeEnd}
                onChange={handleRangeChange}
              />
              {!rangeValid && <span className="text-xs font-medium text-red-500">시작일은 종료일보다 늦을 수 없습니다.</span>}
            </div>
          </div>
          <div className="h-7 w-px bg-gray-75" />
          <div className="flex items-center gap-1.5">
            {/*
              ALARM-API-UI-DIFF-004 (specs/010-alarm-management/api-ui-differences.md)
              화면: 검색대상 Select(대상 자원/정책명) + 검색창
              Swagger: getHistories keyword 단일 — 검색 대상 컬럼 지정 불가(대상 필드 미기재)
              처리: Select 를 '전체' 고정·비활성으로 유지(레이아웃 보존), keyword 만 전송
              제한: 서버 검색 범위는 미기재
            */}
            <Select options={HISTORY_SEARCH_COLUMN_OPTIONS} value={SEARCH_ALL_OPTION} isDisabled customSize={{ width: 150 }} />
            <SearchInput
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={(next) => applyFilter({ keyword: next })}
              placeholder="검색어를 입력해주세요."
              customSize={{ width: 240 }}
            />
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="Excel 내보내기" className="flex size-8 items-center justify-center">
            <img src={excelIcon} alt="" className="size-8" />
          </button>
          <IconButton icon="refresh" tooltip="새로고침" onClick={handleRefresh} />
        </div>
      </div>
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 h-[604px] 선례) */}
      <div className="grid h-[560px]">
        <AlarmHistoryTable
          items={histories.data?.items ?? []}
          totalCount={rangeValid ? histories.data?.totalElements ?? 0 : 0}
          pagination={{ pageIndex: applied.page - 1, pageSize: applied.size }}
          onPaginationChange={(pagination) => setApplied((prev) => withHistoryPage(prev, pagination.pageIndex + 1))}
          sort={applied.sort}
          onSortChange={(sort) => applyFilter({ sort })}
          isLoading={rangeValid && histories.isPending}
          isError={!rangeValid || histories.isError}
          errorMessage={rangeValid ? alarmErrorMessage(histories.error) : INVALID_RANGE_MESSAGE}
          onOpenAck={(item) => setOpenModal({ kind: 'ack', item })}
          onOpenAckHistory={(item) => setOpenModal({ kind: 'ackHistory', alarmId: item.id })}
          onOpenMessage={(alarmId, deliveryId, channel) => setOpenModal({ kind: 'message', alarmId, deliveryId, channel })}
        />
      </div>
      {openModal?.kind === 'ack' && <AlarmAckModal item={openModal.item} onClose={() => setOpenModal(null)} />}
      {openModal?.kind === 'ackHistory' && <AlarmAckHistoryModal alarmId={openModal.alarmId} onClose={() => setOpenModal(null)} />}
      {openModal?.kind === 'message' && (
        <MessageDetailModal
          alarmId={openModal.alarmId}
          deliveryId={openModal.deliveryId}
          channel={openModal.channel}
          onClose={() => setOpenModal(null)}
        />
      )}
    </div>
  )
}
