import { Badge } from '@innogrid/ui'
import type { UnsupportedReason } from '../model/explorerSelection'

export type UnsupportedKind = UnsupportedReason | 'not-implemented'

interface UnsupportedNoticeProps {
  kind: UnsupportedKind
  /** 부가 설명(예: 대상 type) */
  detail?: string
}

const COPY: Record<UnsupportedKind, { badge: string; title: string; description: string }> = {
  // RESOURCE-EXPLORER-UI-DESIGN-001 / DIFF-031: 트리 응답에 nsId·infraId·nodeGroupId 필드가 없을 때 — 요청 0건, 재시도 없음
  'missing-identifier': {
    badge: '식별자 미제공',
    title: '이 자원의 조회 식별자를 서버가 제공하지 않아 데이터를 표시할 수 없습니다.',
    description: '트리 응답에 조회 식별자(nsId·infraId·nodeGroupId 등)가 포함되면 자동으로 표시됩니다.',
  },
  // RESOURCE-EXPLORER-API-UI-DIFF-030: 501 구현 전 — 재시도 무의미
  'not-implemented': {
    badge: '구현 전 API',
    title: '구현 전 API입니다. 백엔드 제공 후 표시됩니다.',
    description: '화면 골격은 유지되며 데이터는 서버 구현 이후 채워집니다.',
  },
  // RESOURCE-EXPLORER-UI-DESIGN-014: 조회 API 자체가 없는 트리 type
  'no-api': {
    badge: '조회 API 없음',
    title: '이 자원을 조회하는 API가 없습니다.',
    description: '트리에서 상위 자원 또는 다른 항목을 선택해주세요.',
  },
}

/**
 * 미지원 상태 3종 안내(식별자 미제공 / 구현 전 / API 없음) — 문구·배지를 구분해 가짜 데이터 없이 표시한다(FR-042·SC-006).
 * 재시도 버튼 없음(재시도해도 결과가 같음).
 */
export default function UnsupportedNotice({ kind, detail }: UnsupportedNoticeProps) {
  const copy = COPY[kind]
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 p-5" role="status">
      <Badge color={kind === 'no-api' ? 'neutral' : 'warning'}>{copy.badge}</Badge>
      <p className="text-[13px] font-medium text-gray-600">{copy.title}</p>
      <p className="text-[12px] font-medium text-gray-300">{copy.description}</p>
      {detail !== undefined && <p className="text-[12px] font-medium text-gray-300">{detail}</p>}
    </div>
  )
}
