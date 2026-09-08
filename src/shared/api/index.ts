import { configureApiClient, request } from './httpClient'
import type { ApiResponse, RequestOptions } from './types'

/**
 * 공통 API Client 공개 API (specs/023-common-api-auth contracts/api-client-contract.md §1).
 *
 * - get/post/put/patch/delete<T>: envelope 의 data 만 반환. success === false 는 ApiError 로 throw.
 * - getRaw<T>: envelope 전체가 필요할 때(success·message 포함).
 *
 * 사용 규칙: features/<domain>/api/*.ts 에서만 호출하고 컴포넌트는 TanStack Query 훅을 통해 소비한다.
 * Authorization 헤더·base URL 은 이 계층이 처리하며 호출자는 다루지 않는다.
 */
export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, options).then((r) => r.data as T),
  post: <T>(path: string, options?: RequestOptions) => request<T>('POST', path, options).then((r) => r.data as T),
  put: <T>(path: string, options?: RequestOptions) => request<T>('PUT', path, options).then((r) => r.data as T),
  patch: <T>(path: string, options?: RequestOptions) => request<T>('PATCH', path, options).then((r) => r.data as T),
  delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, options).then((r) => r.data as T),
  getRaw: <T>(path: string, options?: RequestOptions) =>
    request<T>('GET', path, options).then((r) => (r.raw ?? { data: r.data }) as ApiResponse<T>),
  postRaw: <T>(path: string, options?: RequestOptions) =>
    request<T>('POST', path, options).then((r) => (r.raw ?? { data: r.data }) as ApiResponse<T>),
}

export { configureApiClient }
export { ApiError, StaleSessionError, isAbortError } from './ApiError'
export type { ApiClientDeps, ApiResponse, AuthMode, QueryParams, RequestOptions, ResponseType } from './types'
