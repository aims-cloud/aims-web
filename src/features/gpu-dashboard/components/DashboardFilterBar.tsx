import { IconButton, Switch } from '@innogrid/ui'
import { PERIOD_OPTIONS } from '../model/period'
import type { AppliedFilter, GpuDashboardFilterOptions, PeriodPreset } from '../types/dashboard'
import FilterDropdown from './FilterDropdown'

/**
 * 조회 조건 행 (Figma 1:17985): 드롭다운 5종 + 자동 갱신 토글 + 새로고침.
 * Switch는 라벨을 내장하지 않으므로(SWH-LAYOUT-TRACK) label을 직접 배치한다.
 *
 * GPU-DASHBOARD-API-UI-DIFF-004: 배포영역 옵션 라벨 = ID(서버 표시명 없음).
 * GPU-DASHBOARD-API-UI-DIFF-005: 유형 옵션 = 서버 `gpuTypes` 그대로(열거 필터링 없음).
 * GPU-DASHBOARD-API-UI-DIFF-006: 기간은 항상 선택 상태(기본 최근 1시간).
 * GPU-DASHBOARD-API-UI-DIFF-018: 새로고침은 통합 조회 진행 중 disabled. 자동 갱신 토글은 페이지 타이머(60초)와 연결.
 * GPU-DASHBOARD-API-UI-DIFF-021: 옵션 로딩 중·실패 시 드롭다운 비활성 + 오류 문구. 선택지를 만들어 채우지 않는다.
 */
export interface FilterOptionsStatus {
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
}

interface DashboardFilterBarProps {
  options: GpuDashboardFilterOptions | undefined
  optionsStatus: FilterOptionsStatus
  filter: AppliedFilter
  onChangeFilter: (filter: AppliedFilter) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  onRefresh: () => void
  isRefreshing: boolean
}

const EMPTY_OPTIONS: GpuDashboardFilterOptions = {
  roles: [],
  deployZones: [],
  vms: [],
  gpuTypes: [],
  allocationTypes: [],
  periods: PERIOD_OPTIONS,
}

export default function DashboardFilterBar({
  options,
  optionsStatus,
  filter,
  onChangeFilter,
  autoRefresh,
  onChangeAutoRefresh,
  onRefresh,
  isRefreshing,
}: DashboardFilterBarProps) {
  const resolved = options ?? EMPTY_OPTIONS
  const disabled = optionsStatus.isLoading || optionsStatus.isError

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5">
        <FilterDropdown
          label="역할"
          options={resolved.roles}
          value={filter.role ?? undefined}
          disabled={disabled}
          onChange={(role) => onChangeFilter({ ...filter, role: role ?? null })}
        />
        <FilterDropdown
          label="배포영역"
          options={resolved.deployZones}
          value={filter.deploymentId ?? undefined}
          disabled={disabled}
          onChange={(deploymentId) => onChangeFilter({ ...filter, deploymentId: deploymentId ?? null })}
        />
        <FilterDropdown
          label="가상머신"
          options={resolved.vms}
          multiple
          allLabel="전체 가상머신"
          values={[...filter.vmIds]}
          disabled={disabled}
          onChange={(vmIds) => onChangeFilter({ ...filter, vmIds })}
        />
        <FilterDropdown
          label="유형"
          options={resolved.gpuTypes}
          multiple
          allLabel="전체 유형"
          values={[...filter.gpuTypes]}
          disabled={disabled}
          onChange={(gpuTypes) => onChangeFilter({ ...filter, gpuTypes })}
        />
        <FilterDropdown
          label="기간"
          options={resolved.periods}
          value={filter.period}
          onChange={(period) => {
            if (period !== undefined) onChangeFilter({ ...filter, period: period as PeriodPreset })
          }}
        />
        {optionsStatus.isError && (
          <p className="pl-2 text-[12px] font-medium text-status-negative" role="alert">
            {optionsStatus.errorMessage ?? '조회 조건을 불러오지 못했습니다.'} 새로고침으로 다시 시도하세요.
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <label htmlFor="gpu-dashboard-auto-refresh" className="text-[13px] font-medium text-gray-300">
            자동 갱신
          </label>
          <Switch
            id="gpu-dashboard-auto-refresh"
            checked={autoRefresh}
            onCheckedChange={onChangeAutoRefresh}
          />
        </div>
        <span className="h-7 w-px bg-gray-75" />
        <IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh} disabled={isRefreshing} />
      </div>
    </div>
  )
}
