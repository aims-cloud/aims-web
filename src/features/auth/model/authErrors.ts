import { ApiError } from '../../../shared/api'

/**
 * 인증 실패 분류 (specs/023-common-api-auth data-model.md §3, research R-2).
 *
 * 실측(2026-09-08): 인증 endpoint 오류는 401 + {success:false,message}. 보호 API 는 토큰 없음·변조·권한 부족이
 * 모두 403 + 빈 body 라 status 만으로는 만료/권한을 구분할 수 없다 — 그 판정은 httpClient 의 갱신·재시도가 담당하고,
 * 이 함수는 복원(validate 401/0/5xx)과 화면 표시 분류에 쓴다. 403 & 토큰 보유는 "재시도 후에도 403" 인 경우에만 도달한다.
 */
export type AuthFailureKind = 'expired' | 'forbidden' | 'network' | 'server' | 'not-auth'

export function classifyAuthFailure(error: unknown, hadToken: boolean): AuthFailureKind {
  if (!(error instanceof ApiError)) return 'not-auth'
  if (error.status === 401) return 'expired'
  if (error.status === 403) return hadToken ? 'forbidden' : 'expired'
  if (error.status === 0) return 'network'
  return 'server'
}
