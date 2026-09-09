/**
 * 공용 행위 이력(HistoryRow) mapper — 구역·서브넷·IP 주소가 같은 스키마를 쓴다
 * (Swagger `HistoryRow{id,performedBy,clientIp,target,action,result,detail,startedAt,completedAt}`).
 * 005 features/network-zone에서 승격(NETWORK-ZONE-API-UI-DIFF-004 · SUBNET-API-UI-DIFF-017).
 * enum 미기재 필드(target·action·result)는 서버 원문을 보존한다. 라벨·색 추측 금지.
 */
export interface HistoryResponse {
  id?: number
  performedBy?: string
  clientIp?: string
  target?: string
  action?: string
  result?: string
  detail?: string
  startedAt?: string
  completedAt?: string
}

export interface HistoryViewModel {
  id: string
  performedBy: string
  clientIp: string
  target: string
  action: string
  result: string
  detail: string
  /** YYYY-MM-DD HH:mm:ss, 없음 '' */
  startedAt: string
  completedAt: string
}

export class HistoryMappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`행위 이력 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

function text(value: unknown, field: string): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new HistoryMappingError(field, '문자열 아님')
  return value
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** ISO-8601 → 로컬 `YYYY-MM-DD HH:mm:ss`, 파싱 불가 원문, 빈 값 '' */
export function formatHistoryDateTime(value: string): string {
  if (value === '') return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function mapHistories(raw: HistoryResponse[] | undefined): HistoryViewModel[] {
  if (!Array.isArray(raw)) throw new HistoryMappingError('histories', '배열 아님')
  return raw.map((it, i) => {
    const field = `histories[${i}]`
    if (typeof it !== 'object' || it === null) throw new HistoryMappingError(field, '객체 아님')
    if (typeof it.id !== 'number' || !Number.isFinite(it.id)) throw new HistoryMappingError(`${field}.id`, '정수 아님')
    return {
      id: String(it.id),
      performedBy: text(it.performedBy, `${field}.performedBy`),
      clientIp: text(it.clientIp, `${field}.clientIp`),
      target: text(it.target, `${field}.target`),
      action: text(it.action, `${field}.action`),
      result: text(it.result, `${field}.result`),
      detail: text(it.detail, `${field}.detail`),
      startedAt: formatHistoryDateTime(text(it.startedAt, `${field}.startedAt`)),
      completedAt: formatHistoryDateTime(text(it.completedAt, `${field}.completedAt`)),
    }
  })
}
