import { DEFAULT_EDGE_STYLE } from './virtualServerGroupPresentation'
import type { ConnectionEndpointPair, NetworkMapEdge } from '../types/virtualServerGroup'

/**
 * 연결 정보 모달 draft·검증 (data-model §9, Phase 2 개정).
 * VSG-API-UI-DIFF-009: 스타일 5필드는 API 미지원 → 폼에서 비활성이며 검증 대상이 아니다.
 *   간선 스타일은 항상 DEFAULT_EDGE_STYLE.
 * VSG-API-UI-DIFF-011: endpoint 직렬화 "{ip}:{port}". 파싱 실패 행(raw)은 읽기 전용이며 검증에서 제외,
 *   저장 시 원문 그대로 전송된다.
 */

export interface EndpointRowDraft {
  apiEdgeId?: string
  sourceIp: string
  /** 0 = 미입력 */
  sourcePort: number
  targetIp: string
  targetPort: number
  /** 파싱 실패 원문 — 있으면 행은 읽기 전용 */
  raw?: { source: string; target: string }
}

export interface EdgeFormDraft {
  endpoints: EndpointRowDraft[]
}

export function emptyEndpointRow(): EndpointRowDraft {
  return { sourceIp: '', sourcePort: 0, targetIp: '', targetPort: 0 }
}

export function draftFromEdge(edge: NetworkMapEdge): EdgeFormDraft {
  return { endpoints: edge.endpoints.map((pair) => ({ ...pair, raw: pair.raw === undefined ? undefined : { ...pair.raw } })) }
}

/** 연결 생성 직후의 신규 간선 seed — 기본 스타일, 빈 연결 행(검증 미통과 상태). id = `${source}->${target}` */
export function newEdgeSeed(id: string, sourceId: string, targetId: string): NetworkMapEdge {
  return { id, sourceId, targetId, style: { ...DEFAULT_EDGE_STYLE }, endpoints: [] }
}

/** seed에서 폼 draft를 만들 때 빈 행 1개를 보장한다 */
export function draftFromSeed(edge: NetworkMapEdge): EdgeFormDraft {
  const draft = draftFromEdge(edge)
  if (draft.endpoints.length === 0) draft.endpoints = [emptyEndpointRow()]
  return draft
}

export function isPortValid(port: number): boolean {
  return Number.isInteger(port) && port >= 1 && port <= 65535
}

/** "{ip}:{port}" — 저장 직렬화 */
export function serializeEndpoint(ip: string, port: number): string {
  return `${ip}:${port}`
}

/** 마지막 ':' 기준 분리. IP 비어 있음·포트 범위 밖이면 null(호출부가 raw 보존) */
export function parseEndpoint(text: string): { ip: string; port: number } | null {
  const index = text.lastIndexOf(':')
  if (index <= 0 || index === text.length - 1) return null
  const ip = text.slice(0, index)
  const port = Number(text.slice(index + 1))
  if (!/^\d+$/.test(text.slice(index + 1)) || !isPortValid(port)) return null
  return { ip, port }
}

function rowKey(row: EndpointRowDraft): string {
  return `${row.sourceIp}|${row.sourcePort}|${row.targetIp}|${row.targetPort}`
}

/** 4-tuple 중복 행 인덱스(raw 행 제외) */
export function findDuplicateEndpointRows(rows: EndpointRowDraft[]): Set<number> {
  const firstIndex = new Map<string, number>()
  const duplicates = new Set<number>()
  rows.forEach((row, index) => {
    if (row.raw !== undefined) return
    const key = rowKey(row)
    const seen = firstIndex.get(key)
    if (seen === undefined) {
      firstIndex.set(key, index)
    } else {
      duplicates.add(seen)
      duplicates.add(index)
    }
  })
  return duplicates
}

export interface EdgeDraftValidation {
  valid: boolean
  /** 행 인덱스 → 메시지 */
  rowErrors: Record<number, string>
}

/** 연결 행 규칙(FR-051·053): IP ∈ 옵션, 포트 1~65535, 4-tuple 중복 금지, ≥1행. raw 행은 검증 제외 */
export function validateEdgeDraft(draft: EdgeFormDraft, sourceIps: string[], targetIps: string[]): EdgeDraftValidation {
  const rowErrors: Record<number, string> = {}
  draft.endpoints.forEach((row, index) => {
    if (row.raw !== undefined) return
    if (!sourceIps.includes(row.sourceIp) || !targetIps.includes(row.targetIp)) {
      rowErrors[index] = '출발지와 도착지 IP를 선택해주세요.'
    } else if (!isPortValid(row.sourcePort) || !isPortValid(row.targetPort)) {
      rowErrors[index] = '포트는 1~65535 사이 정수여야 합니다.'
    }
  })
  findDuplicateEndpointRows(draft.endpoints).forEach((index) => {
    if (rowErrors[index] === undefined) rowErrors[index] = '중복된 연결입니다.'
  })
  return { valid: draft.endpoints.length >= 1 && Object.keys(rowErrors).length === 0, rowErrors }
}

/** 검증 통과 draft → 간선. 스타일은 기본값 고정(API 미지원). 호출 전 validateEdgeDraft(...).valid 보장 */
export function edgeFromDraft(base: NetworkMapEdge, draft: EdgeFormDraft): NetworkMapEdge {
  const endpoints: ConnectionEndpointPair[] = draft.endpoints.map((row) => ({
    apiEdgeId: row.apiEdgeId,
    sourceIp: row.sourceIp,
    sourcePort: row.sourcePort,
    targetIp: row.targetIp,
    targetPort: row.targetPort,
    raw: row.raw === undefined ? undefined : { ...row.raw },
  }))
  return { ...base, style: { ...DEFAULT_EDGE_STYLE }, endpoints }
}
