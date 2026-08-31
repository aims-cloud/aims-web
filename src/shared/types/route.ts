/**
 * 라우트 handle로 전달되는 페이지 헤더 정보.
 * AppLayout이 MainContent의 breadcrumb/title 슬롯에 렌더한다
 * (specs/003-gpu-dashboard — 사용자 결정 2026-08-31: AppLayout 최소 확장).
 */
export interface AppRouteHandle {
  /** breadcrumb 라벨 경로. 표시 전용이라 path는 갖지 않는다. */
  breadcrumb: string[]
  title: string
}

export function isAppRouteHandle(handle: unknown): handle is AppRouteHandle {
  if (typeof handle !== 'object' || handle === null) return false
  if (!('breadcrumb' in handle) || !('title' in handle)) return false
  return Array.isArray(handle.breadcrumb) && typeof handle.title === 'string'
}
