import type { PeriodUsageItem, ResourceUsageItem, ResourceUsageKind } from '../types/resourceUsage'

/**
 * 리소스 사용률 데이터 경계 (specs/013 contracts C-1).
 * 동기·읽기 전용 — 가짜 Promise·네트워크 흉내·서버 페이지네이션을 만들지 않는다(FR-021).
 * API 전환 시 이 인터페이스를 async로 바꾸고 TanStack Query를 붙이는 것은 그 시점의 변경.
 */
export interface ResourceUsageRepository {
  listUsages(kind: ResourceUsageKind): ResourceUsageItem[]
  listPeriodUsages(resourceId: string): PeriodUsageItem[]
}
