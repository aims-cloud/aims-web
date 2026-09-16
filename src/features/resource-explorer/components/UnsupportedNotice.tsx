import { Badge } from '@innogrid/ui'
import type { UnsupportedReason } from '../model/explorerSelection'

export type UnsupportedKind = UnsupportedReason | 'not-implemented'

interface UnsupportedNoticeProps {
  kind: UnsupportedKind
  /** 부가 설명(예: 대상 type) */
  detail?: string
}

const COPY: Record<UnsupportedKind, { badge: string; title: string; description: string }> = {
  // RESOURCE-EXPLORER-UI-DESIGN-019(DESIGN-001 개정): 필드가 없고 **트리 `id` 파싱도 실패**한 경우에만 도달한다.
  //   즉 `id` 형식이 계약 api-contract §12의 실측 문법과 다르다는 신호다 — 요청 0건, 재시도 없음.
  'missing-identifier': {
    badge: '식별자 미제공',
    title: '이 자원의 조회 식별자를 확인할 수 없어 데이터를 표시할 수 없습니다.',
    description: '트리 응답의 식별자 필드(nsId·infraId·nodeGroupId)가 없고, 항목 id 형식도 알려진 형태와 달라 조회 조건을 만들지 못했습니다.',
  },
  // RESOURCE-EXPLORER-API-UI-DIFF-030·044 / A-9 해소(2026-09-16 로그인 세션 실측):
  //   vm GPU 8 operation은 전부 403(빈 본문)이지만 이는 권한 거부가 아니다 — 같은 세션에서
  //   ① 존재하지 않는 경로(`/resource-explorer/this-route-does-not-exist`)도 403 빈 본문,
  //   ② 구현된 라우트에 잘못된 값을 주면 404 + message(`"Namespace 를 찾을 수 없습니다"`)로 응답한다.
  //   즉 이 서버는 **매핑되지 않은 라우트를 403 빈 본문으로 반환**하며, vm GPU의 403은 문서의 "(구현 전 — 501)"과 일치한다.
  //   재시도는 무의미(이 화면은 요청 자체를 보내지 않는다).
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
