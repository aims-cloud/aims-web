import type { ApiError } from './ApiError'

/** 백엔드 공통 envelope (Swagger ApiResponse*). code 는 현재 문서에 없지만 있으면 보존한다. */
export interface ApiResponse<T> {
  success?: boolean
  data?: T
  message?: string
  code?: string
}

export type ResponseType = 'json' | 'blob' | 'void'

/** 'bearer' = 로그인 토큰 주입 + 인증 실패 시 갱신 재시도 대상. 'none' = 인증 endpoint 전용(재시도 루프 미진입). */
export type AuthMode = 'bearer' | 'none'

/**
 * GPU-DASHBOARD-API-UI-DIFF-002: 다중 선택 필터(vmId·gpuTypes 등) ↔ Swagger 파라미터 `string[]` → 배열 값은
 * 반복 키(`?role=a&role=b`)로 직렬화한다(실측 2026-09-15: 반복 키·콤마 모두 200, Spring 기본 바인딩인 반복 키 채택).
 * 빈 배열·undefined 는 생략. 스칼라 동작은 변경 없음.
 */
export type QueryParams = Record<string, string | number | boolean | readonly string[] | undefined>

export interface RequestOptions {
  params?: QueryParams
  /** JSON 직렬화한다. FormData 는 그대로 전송한다. */
  body?: unknown
  signal?: AbortSignal
  /** 기본 'bearer' */
  auth?: AuthMode
  /** 기본 'json' */
  responseType?: ResponseType
  /** 인증 실패(만료) 시 갱신 후 1회 재시도 여부. 기본: GET 만 true (FR-024 — 변경 요청은 재시도 없음) */
  retryOnAuthFailure?: boolean
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/**
 * app 계층이 주입하는 인증 의존 (specs/023 plan §1 — shared/api 는 features 를 import 하지 않는다).
 */
export interface ApiClientDeps {
  /** '' = 동일 출처. VITE_API_BASE_URL */
  baseUrl: string
  getAccessToken: () => string | null
  /** 로그인·로그아웃마다 바뀌는 세션 식별자 — 요청 시점과 응답 시점을 비교해 이전 세션 응답을 폐기한다 */
  getSessionId: () => number
  /** single-flight 는 제공자(auth) 책임. 실패 시 throw */
  refreshAccessToken: () => Promise<string>
  /** 갱신 불가·미인증 확정 — auth 가 세션 정리·로그인 이동을 담당 */
  onAuthFailure: (error: ApiError) => void
}
