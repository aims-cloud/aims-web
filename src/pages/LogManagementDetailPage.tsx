import { useParams } from 'react-router-dom'
import LogDetailTable from '../features/log-management/components/LogDetailTable'
import { fixtureLogRepository } from '../features/log-management/repository/fixtureLogRepository'
import type { LogRepository } from '../features/log-management/repository/logRepository'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-021). */
const logRepository: LogRepository = fixtureLogRepository

/**
 * 로그 관리 상세 페이지 (Figma 10:40760, `/observability/log/:logId`).
 * URL 직접 접근·새로고침으로 열린다(FR-006). 목록 복귀는 breadcrumb·뒤로가기
 * (별도 버튼 없음 — Clarifications). breadcrumb·타이틀은 라우트 handle 담당.
 */
export default function LogManagementDetailPage() {
  const { logId } = useParams()
  const entry = logId !== undefined ? logRepository.getLogById(logId) : null

  if (entry === null) {
    return (
      <div className="px-6 pb-6 text-[13px] font-medium text-gray-600">
        존재하지 않는 로그입니다. 로그 관리 목록에서 다시 선택해주세요.
      </div>
    )
  }

  return (
    <div className="px-6 pb-6">
      <div className="overflow-hidden rounded-md border border-gray-75 bg-white">
        <div className="flex h-11 items-center border-b border-gray-50 px-4 text-sm font-semibold text-gray-900">
          상세 정보
        </div>
        <div className="p-5">
          <LogDetailTable entry={entry} />
        </div>
      </div>
    </div>
  )
}
