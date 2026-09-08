import { ApiError } from './ApiError'
import type { ApiResponse, ResponseType } from './types'

/**
 * 응답 파싱 (specs/023 research R-7, data-model §2 매핑표).
 *
 * - 204 / Content-Length 0 / 빈 텍스트 → undefined (JSON 파싱 시도 안 함 — 실측: 미인증 403 은 body 0바이트)
 * - 비-2xx → ApiError(status, message?, {code?, body?}) — blob 모드에서도 파일로 취급하지 않는다
 * - 2xx json: Content-Type 에 json 이 있을 때만 파싱. envelope success === false → ApiError
 * - 2xx blob → Blob, void → body 무시
 */
export async function parseResponse<T>(
  response: Response,
  responseType: ResponseType,
): Promise<{ data: T | undefined; raw: ApiResponse<T> | undefined }> {
  if (!response.ok) {
    throw await toApiError(response)
  }

  if (responseType === 'void') {
    return { data: undefined, raw: undefined }
  }

  if (responseType === 'blob') {
    const blob = await response.blob()
    return { data: blob as unknown as T, raw: undefined }
  }

  if (isEmptyBody(response)) {
    return { data: undefined, raw: undefined }
  }

  const text = await response.text()
  if (text.length === 0) {
    return { data: undefined, raw: undefined }
  }

  if (!isJsonContentType(response)) {
    // JSON 이 아닌 2xx 텍스트 — data 없이 원문만 보존한다(throw 하지 않음)
    return { data: undefined, raw: { data: undefined, message: text } }
  }

  const parsed = parseJson(text)
  if (!isEnvelope(parsed)) {
    // envelope 형태가 아닌 JSON 은 그대로 data 로 본다
    return { data: parsed as T, raw: undefined }
  }

  const envelope = parsed as ApiResponse<T>
  if (envelope.success === false) {
    throw new ApiError(response.status, envelope.message, { code: envelope.code, body: parsed })
  }
  return { data: envelope.data, raw: envelope }
}

async function toApiError(response: Response): Promise<ApiError> {
  if (isEmptyBody(response)) {
    return new ApiError(response.status)
  }
  const text = await response.text()
  if (text.length === 0) {
    return new ApiError(response.status)
  }
  const parsed = isJsonContentType(response) ? parseJson(text) : text
  if (isEnvelope(parsed)) {
    const envelope = parsed as ApiResponse<unknown>
    return new ApiError(response.status, envelope.message, { code: envelope.code, body: parsed })
  }
  return new ApiError(response.status, undefined, { body: parsed })
}

function isEmptyBody(response: Response): boolean {
  return response.status === 204 || response.headers.get('content-length') === '0'
}

function isJsonContentType(response: Response): boolean {
  return (response.headers.get('content-type') ?? '').toLowerCase().includes('json')
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    // JSON Content-Type 이지만 본문이 JSON 이 아닌 경우 — 원문을 그대로 보존한다
    return text
  }
}

function isEnvelope(value: unknown): boolean {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && ('success' in value || 'data' in value)
}
