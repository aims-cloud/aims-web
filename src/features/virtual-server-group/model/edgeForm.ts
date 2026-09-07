import { isHexColor, normalizeHex } from './colorUtils'
import { DEFAULT_EDGE_STYLE } from './virtualServerGroupPresentation'
import type {
  EdgeArrow,
  EdgeLineType,
  EdgeShape,
  NetworkMapEdge,
} from '../types/virtualServerGroup'

export interface EndpointRowDraft {
  sourceIp: string
  /** 0 = 미입력 */
  sourcePort: number
  targetIp: string
  targetPort: number
}

export interface EdgeFormDraft {
  color: string
  /** 0 = 미입력 */
  width: number
  lineType: EdgeLineType | ''
  shape: EdgeShape | ''
  arrow: EdgeArrow | ''
  endpoints: EndpointRowDraft[]
}

export function emptyEndpointRow(): EndpointRowDraft {
  return { sourceIp: '', sourcePort: 0, targetIp: '', targetPort: 0 }
}

export function draftFromEdge(edge: NetworkMapEdge): EdgeFormDraft {
  return {
    color: edge.style.color,
    width: edge.style.width,
    lineType: edge.style.lineType,
    shape: edge.style.shape,
    arrow: edge.style.arrow,
    endpoints: edge.endpoints.map((pair) => ({ ...pair })),
  }
}

/** 연결 생성 직후의 신규 간선 seed — 기본 스타일 + 빈 연결 행 1개 (검증 미통과 상태) */
export function newEdgeSeed(id: string, groupId: string, sourceId: string, targetId: string): NetworkMapEdge {
  return {
    id,
    groupId,
    sourceId,
    targetId,
    style: { ...DEFAULT_EDGE_STYLE },
    endpoints: [],
  }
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

function rowKey(row: EndpointRowDraft): string {
  return `${row.sourceIp}|${row.sourcePort}|${row.targetIp}|${row.targetPort}`
}

/** 4-tuple 중복 행 인덱스(두 번째 이후 등장분 + 첫 등장분 모두) */
export function findDuplicateEndpointRows(rows: EndpointRowDraft[]): Set<number> {
  const firstIndex = new Map<string, number>()
  const duplicates = new Set<number>()
  rows.forEach((row, index) => {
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
  colorError?: string
  widthError?: string
  /** 행 인덱스 → 메시지 */
  rowErrors: Record<number, string>
}

/** data-model §3 EdgeFormDraft 규칙 (FR-051, FR-053) */
export function validateEdgeDraft(
  draft: EdgeFormDraft,
  sourceIps: string[],
  targetIps: string[],
): EdgeDraftValidation {
  const rowErrors: Record<number, string> = {}
  let colorError: string | undefined
  let widthError: string | undefined

  if (!isHexColor(draft.color)) colorError = '올바른 HEX 색상(#RRGGBB)을 입력해주세요.'
  if (!Number.isInteger(draft.width) || draft.width < 1) widthError = '1 이상의 정수를 입력해주세요.'
  const selectsFilled = draft.lineType !== '' && draft.shape !== '' && draft.arrow !== ''

  draft.endpoints.forEach((row, index) => {
    if (!sourceIps.includes(row.sourceIp) || !targetIps.includes(row.targetIp)) {
      rowErrors[index] = '출발지와 도착지 IP를 선택해주세요.'
    } else if (!isPortValid(row.sourcePort) || !isPortValid(row.targetPort)) {
      rowErrors[index] = '포트는 1~65535 사이 정수여야 합니다.'
    }
  })
  findDuplicateEndpointRows(draft.endpoints).forEach((index) => {
    if (rowErrors[index] === undefined) rowErrors[index] = '중복된 연결입니다.'
  })

  const valid =
    colorError === undefined &&
    widthError === undefined &&
    selectsFilled &&
    draft.endpoints.length >= 1 &&
    Object.keys(rowErrors).length === 0

  return { valid, colorError, widthError, rowErrors }
}

/** 검증 통과 draft → 간선. 호출 전 validateEdgeDraft(...).valid 를 보장한다. */
export function edgeFromDraft(base: NetworkMapEdge, draft: EdgeFormDraft): NetworkMapEdge {
  return {
    ...base,
    style: {
      color: normalizeHex(draft.color),
      width: draft.width,
      lineType: draft.lineType === '' ? DEFAULT_EDGE_STYLE.lineType : draft.lineType,
      shape: draft.shape === '' ? DEFAULT_EDGE_STYLE.shape : draft.shape,
      arrow: draft.arrow === '' ? DEFAULT_EDGE_STYLE.arrow : draft.arrow,
    },
    endpoints: draft.endpoints.map((row) => ({ ...row })),
  }
}
