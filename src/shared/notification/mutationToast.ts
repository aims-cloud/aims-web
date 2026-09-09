import { MutationCache, type MutationMeta } from '@tanstack/react-query'
import { ApiError, StaleSessionError, isAbortError } from '../api/ApiError'
import { showToast } from './toastOpener'

/**
 * 공통 Mutation 결과 토스트 (specs/025-common-mutation-toast).
 *
 * - `useMutation({ meta: mutationToast({...}) })`로 작업별 문구를 지정한 mutation만 알린다(opt-in).
 *   meta가 없는 mutation(로그인·토큰 갱신·조회 목적 POST 등)은 토스트를 띄우지 않는다.
 * - MutationCache 전역 콜백은 재시도가 모두 끝난 최종 결과에서 1회만 호출되고,
 *   mutation 자체의 onSuccess(캐시 invalidate 등)보다 먼저 실행되므로 재조회 완료를 기다리지 않는다.
 * - 성공 토스트는 mutationFn이 resolve한 뒤에만 표시된다. envelope `success:false`는 공통 Client가 ApiError로 던지므로 실패다.
 * - 취소(AbortError)·이전 세션 응답(StaleSessionError)·미인증 401(공통 인증 계층이 로그인 이동)은 실패 토스트를 생략한다.
 * - 오류 상세·stack·body는 표시하지 않는다. ApiError.message(서버 사용자 문구)만 4xx에서 노출한다.
 */

export type ToastStatus = 'positive' | 'issue' | 'negative' | 'neutral'

export interface ToastOutcome {
  message: string
  /** 생략 시 positive. 부분 성공은 'issue', 비동기 접수는 'neutral' */
  status?: ToastStatus
}

export interface MutationToastMeta<TData = unknown, TVariables = unknown> {
  /**
   * 성공 문구. 문자열이면 그대로, 함수면 결과·인자로 결정한다.
   * null(또는 함수의 null 반환)이면 성공 토스트를 생략한다 — 부분 실패는 함수에서 `{status:'issue'}`로 반환한다.
   */
  success: string | null | ((data: TData, variables: TVariables) => ToastOutcome | string | null)
  /**
   * 실패 기본 문구("{작업}에 실패했습니다. 다시 시도해주세요."). 서버가 사용자 문구를 주면 그것을 우선한다.
   * false면 실패 토스트를 생략한다(화면이 필드·결과 영역에 직접 표시하는 경우).
   */
  failure: string | false
}

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { toast?: MutationToastMeta }
  }
}

/** 타입이 붙은 meta 생성기 — `useMutation({ meta: mutationToast<TData, TVariables>({...}) })` */
export function mutationToast<TData, TVariables>(meta: MutationToastMeta<TData, TVariables>): MutationMeta {
  return { toast: meta as MutationToastMeta }
}

// ── 문구 ──────────────────────────────────────────────────────────

/** 받침 유무로 주격 조사 선택. 한글이 아닌 끝 글자는 '이'로 둔다(최종 문구를 직접 지정해 덮어쓸 수 있다). */
export function withSubjectParticle(noun: string): string {
  const last = noun.charCodeAt(noun.length - 1)
  const isHangul = last >= 0xac00 && last <= 0xd7a3
  const hasFinal = !isHangul || (last - 0xac00) % 28 !== 0
  return `${noun}${hasFinal ? '이' : '가'}`
}

export const toastMessages = {
  created: (target: string) => `${withSubjectParticle(target)} 생성되었습니다.`,
  updated: (target: string) => `${withSubjectParticle(target)} 수정되었습니다.`,
  deleted: (target: string) => `${withSubjectParticle(target)} 삭제되었습니다.`,
  saved: (target: string) => `${withSubjectParticle(target)} 저장되었습니다.`,
  failed: (action: string) => `${action}에 실패했습니다. 다시 시도해주세요.`,
} as const

// ── 오류 → 사용자 문구 ─────────────────────────────────────────────

/** 표시하지 않는 오류: 취소, 이전 세션, 미인증(공통 인증 계층이 처리) */
export function isSilentMutationError(error: unknown): boolean {
  if (isAbortError(error) || error instanceof StaleSessionError) return true
  return error instanceof ApiError && error.status === 401
}

/**
 * 사용자에게 보여도 되는 문구만 고른다.
 * 403 → 권한 문구, 0 → 네트워크, 4xx + 서버 message → 서버 문구, 그 외(5xx·Mapping·예상 밖) → 작업별 기본 문구.
 */
export function toUserErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return '권한이 없어 요청을 처리할 수 없습니다.'
    if (error.status === 0) return '서버에 연결할 수 없습니다. 네트워크 상태를 확인해주세요.'
    if (error.status >= 400 && error.status < 500 && error.message !== '') return error.message
  }
  return fallback
}

// ── MutationCache ─────────────────────────────────────────────────

function resolveSuccess(meta: MutationToastMeta, data: unknown, variables: unknown): ToastOutcome | null {
  const outcome = typeof meta.success === 'function' ? meta.success(data, variables) : meta.success
  if (outcome === null) return null
  return typeof outcome === 'string' ? { message: outcome } : outcome
}

export function createMutationCache(): MutationCache {
  return new MutationCache({
    onSuccess: (data, variables, _onMutateResult, mutation) => {
      const meta = mutation.meta?.toast
      if (meta === undefined) return
      const outcome = resolveSuccess(meta, data, variables)
      if (outcome === null) return
      showToast({ children: outcome.message, status: outcome.status ?? 'positive' })
    },
    onError: (error, _variables, _onMutateResult, mutation) => {
      const meta = mutation.meta?.toast
      if (meta === undefined || meta.failure === false || isSilentMutationError(error)) return
      showToast({ children: toUserErrorMessage(error, meta.failure), status: 'negative' })
    },
  })
}
