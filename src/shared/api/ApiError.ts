/**
 * 공통 API 오류 모델 (specs/023-common-api-auth data-model.md §2).
 *
 * - status: HTTP status. 네트워크 실패는 0.
 * - message: 서버 envelope 의 message. 없으면 status 기반 일반 문구.
 * - code: envelope 에 code/errorCode 가 있을 때만 보존.
 * - body: 원 응답(JSON 또는 텍스트). 진단용 — 화면 출력·console 기록 금지.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly body?: unknown

  constructor(status: number, message?: string, options?: { code?: string; body?: unknown }) {
    super(message ?? defaultMessage(status))
    this.name = 'ApiError'
    this.status = status
    this.code = options?.code
    this.body = options?.body
  }

  /** 로그·문자열화에 body 가 섞이지 않도록 status·message 만 노출한다. */
  toString(): string {
    return `${this.name}(${this.status}): ${this.message}`
  }
}

/** 로그아웃 이후 도착한 이전 세션의 응답 — 캐시·화면에 반영하지 않는다(FR-012). */
export class StaleSessionError extends Error {
  constructor() {
    super('이전 세션의 응답입니다.')
    this.name = 'StaleSessionError'
  }
}

/** fetch 취소(AbortSignal). 일반 오류와 구분해 화면 오류로 표시하지 않는다. */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function defaultMessage(status: number): string {
  if (status === 0) return '네트워크 오류가 발생했습니다.'
  return `요청이 실패했습니다. (${status})`
}
