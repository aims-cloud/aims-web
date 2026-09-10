import { useParams } from 'react-router-dom'
import { LOG_ID_PATTERN, classifyDetailError, useAuditLogDetail } from '../../features/log-management/api/auditLogQueries'
import LogDetailTable from '../../features/log-management/components/LogDetailTable'
import { DETAIL_ERROR_MESSAGES } from '../../features/log-management/model/logPresentation'

/**
 * 로그 관리 상세 페이지 (Figma 10:40760, `/observability/log/:logId`).
 * URL 직접 접근·새로고침으로 열린다(FR-006·030). 하단 패널과 같은 상세 query 를 쓰므로 패널에서 본 항목은 캐시로 즉시 표시된다.
 * 목록 복귀는 breadcrumb·뒤로가기(별도 버튼 없음 — Clarifications). breadcrumb·타이틀은 라우트 handle 담당.
 */
export default function LogManagementDetailPage() {
  const { logId } = useParams()

  /*
   * LOG-API-UI-DIFF-009 (specs/011-log-management/api-ui-differences.md)
   * 화면: :logId 는 문자열, 미존재 id 는 Not Found 안내(FR-009)
   * Swagger: logId integer(int64) — 비정수 문자열 응답 미기재
   * 처리: 정수 문자열이 아니면 요청 없이 Not Found 표시(query enabled=false)
   * 제한: 서버 응답에 의존하지 않음
   */
  const validId = logId !== undefined && LOG_ID_PATTERN.test(logId)
  const detail = useAuditLogDetail(validId ? logId : null)

  if (!validId) {
    return <Message text={DETAIL_ERROR_MESSAGES['not-found']} />
  }
  if (detail.isPending) {
    // 로딩 중에는 Not Found 를 표시하지 않는다(FR-032)
    return <Message text="로그 상세를 불러오는 중입니다." />
  }
  if (detail.isError) {
    return <Message text={DETAIL_ERROR_MESSAGES[classifyDetailError(detail.error)]} role="alert" />
  }

  return (
    <div className="px-6 pb-6">
      <div className="overflow-hidden rounded-md border border-gray-75 bg-white">
        <div className="flex h-11 items-center border-b border-gray-50 px-4 text-sm font-semibold text-gray-900">
          상세 정보
        </div>
        <div className="p-5">
          <LogDetailTable entry={detail.data} />
        </div>
      </div>
    </div>
  )
}

function Message({ text, role }: { text: string; role?: 'alert' }) {
  return (
    <div role={role} className="px-6 pb-6 text-[13px] font-medium text-gray-600">
      {text}
    </div>
  )
}
