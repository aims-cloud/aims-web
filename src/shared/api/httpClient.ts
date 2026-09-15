import { ApiError, StaleSessionError, isAbortError } from './ApiError'
import { parseResponse } from './parseResponse'
import type { ApiClientDeps, ApiResponse, HttpMethod, QueryParams, RequestOptions } from './types'

/**
 * 전송·인증 헤더 주입·인증 실패 재시도·세션 폐기 (specs/023 plan §2, contracts/api-client-contract.md §2).
 *
 * 이 모듈은 features/* 를 import 하지 않는다. 인증 의존은 configureApiClient 로 app 계층이 주입한다.
 * 토큰·헤더·응답 본문을 console 에 출력하지 않는다.
 */

const NOT_CONFIGURED: ApiClientDeps = {
  baseUrl: '',
  getAccessToken: () => null,
  getSessionId: () => 0,
  refreshAccessToken: () => Promise.reject(new ApiError(0, '인증 갱신이 구성되지 않았습니다.')),
  onAuthFailure: () => undefined,
}

let deps: ApiClientDeps = NOT_CONFIGURED

export function configureApiClient(next: ApiClientDeps): void {
  deps = next
}

interface RequestResult<T> {
  data: T | undefined
  raw: ApiResponse<T> | undefined
}

export async function request<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<RequestResult<T>> {
  const auth = options.auth ?? 'bearer'
  const retryOnAuthFailure = options.retryOnAuthFailure ?? method === 'GET'
  const sessionId = deps.getSessionId()

  const first = await send<T>(method, path, options, auth, sessionId)
  if (first.ok) return first.result

  // 인증 endpoint(auth:'none')는 갱신·재시도 단계에 진입하지 않는다.
  if (auth === 'none' || !isAuthFailureCandidate(first.error)) {
    throw first.error
  }

  if (!first.hadToken) {
    // 토큰 없음 — 미인증 확정. 갱신할 것이 없으니 로그인 이동만 알린다.
    deps.onAuthFailure(first.error)
    throw first.error
  }

  if (!retryOnAuthFailure) {
    // 변경 요청 등 — 갱신·재시도 없이 그대로 전달(FR-024). 만료/권한 판정은 호출자가 다시 시도하며 이뤄진다.
    throw first.error
  }

  // 실측(2026-09-08): 보호 API 는 만료·변조·권한 부족 모두 403 빈 body 라 status 로 구분할 수 없다(research R-2).
  // → 갱신 1회 후 재시도로 판정한다. 갱신 실패 = 세션 종료, 재시도도 403 = 권한 부족(로그아웃 안 함).
  try {
    await deps.refreshAccessToken()
  } catch {
    deps.onAuthFailure(first.error)
    throw first.error
  }

  if (deps.getSessionId() !== sessionId) throw new StaleSessionError()

  const second = await send<T>(method, path, options, auth, sessionId)
  if (second.ok) return second.result
  if (second.error.status === 401) {
    // 갱신 직후에도 401 — 세션 종료로 본다. 재시도는 1회로 제한(무한 반복 방지)
    deps.onAuthFailure(second.error)
  }
  // 403 은 새 토큰으로도 거부 = 권한 부족(FR-023) — 로그아웃하지 않고 호출자에게 전달한다
  throw second.error
}

type SendOutcome<T> =
  | { ok: true; result: RequestResult<T> }
  | { ok: false; error: ApiError; hadToken: boolean }

async function send<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions,
  auth: 'bearer' | 'none',
  sessionId: number,
): Promise<SendOutcome<T>> {
  const token = auth === 'bearer' ? deps.getAccessToken() : null
  const headers = new Headers()
  if (token !== null) headers.set('Authorization', `Bearer ${token}`)

  let body: BodyInit | undefined
  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.body)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, options.params), {
      method,
      headers,
      body,
      signal: options.signal,
    })
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new ApiError(0)
  }

  // 응답 도착 시 세션이 바뀌었으면(로그아웃) 결과를 폐기한다(FR-012)
  if (deps.getSessionId() !== sessionId) throw new StaleSessionError()

  try {
    const result = await parseResponse<T>(response, options.responseType ?? 'json')
    return { ok: true, result }
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error, hadToken: token !== null }
    throw error
  }
}

/**
 * 인증 실패 후보 판정 (specs/023 research R-2, data-model §3).
 * 실측: 보호 API 는 토큰 없음·변조·만료·권한 부족을 모두 403 빈 body 로 응답한다(401 은 인증 endpoint 전용).
 * 따라서 401·403 모두 후보로 보고, 최종 판정은 request() 의 갱신·재시도 결과로 한다.
 */
function isAuthFailureCandidate(error: ApiError): boolean {
  return error.status === 401 || error.status === 403
}

function buildUrl(path: string, params?: QueryParams): string {
  const url = `${deps.baseUrl}${path}`
  if (params === undefined) return url
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue
    // GPU-DASHBOARD-API-UI-DIFF-002: 배열은 원소마다 반복 키로 append, 빈 배열은 생략
    if (Array.isArray(value)) {
      for (const item of value) search.append(key, item)
      continue
    }
    search.set(key, String(value))
  }
  const query = search.toString()
  return query.length === 0 ? url : `${url}?${query}`
}
