import { IconButton, Switch } from '@innogrid/ui'
import {
  isGpuAllocationType,
  type GpuDashboardFilter,
  type GpuDashboardFilterOptions,
} from '../types/dashboard'
import FilterDropdown from './FilterDropdown'

/**
 * 조회 조건 행 (Figma 1:17985): 드롭다운 5종 + 자동 갱신 토글 + 새로고침.
 * Switch는 라벨을 내장하지 않으므로(SWH-LAYOUT-TRACK) label을 직접 배치한다.
 */
interface DashboardFilterBarProps {
  options: GpuDashboardFilterOptions
  filter: GpuDashboardFilter
  onChangeFilter: (filter: GpuDashboardFilter) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  onRefresh: () => void
}

export default function DashboardFilterBar({
  options,
  filter,
  onChangeFilter,
  autoRefresh,
  onChangeAutoRefresh,
  onRefresh,
}: DashboardFilterBarProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5">
        <FilterDropdown
          label="역할"
          options={options.roles}
          value={filter.role}
          onChange={(role) => onChangeFilter({ ...filter, role })}
        />
        <FilterDropdown
          label="배포영역"
          options={options.deployZones}
          value={filter.deployZone}
          onChange={(deployZone) => onChangeFilter({ ...filter, deployZone })}
        />
        <FilterDropdown
          label="가상머신"
          options={options.vms}
          multiple
          allLabel="전체 가상머신"
          values={filter.vmIds}
          onChange={(vmIds) => onChangeFilter({ ...filter, vmIds })}
        />
        <FilterDropdown
          label="유형"
          options={options.gpuTypes}
          multiple
          allLabel="전체 유형"
          values={filter.gpuTypes}
          onChange={(gpuTypes) =>
            onChangeFilter({ ...filter, gpuTypes: gpuTypes.filter(isGpuAllocationType) })
          }
        />
        <FilterDropdown
          label="기간"
          options={options.periods}
          value={filter.period}
          onChange={(period) => onChangeFilter({ ...filter, period })}
        />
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
        <IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh} />
      </div>
    </div>
  )
}
