import type { GpuDashboardFilterOptions } from '../types/dashboard'
import { MOCK_FILTER_OPTIONS } from './fixtures'

/** 조회 조건 드롭다운 선택지. API 연동 시 이 함수만 adapter로 교체한다. */
export function getFilterOptions(): GpuDashboardFilterOptions {
  return MOCK_FILTER_OPTIONS
}
