import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import { useAuditLogList } from '../../features/log-management/api/auditLogQueries'
import LogBottomPanel from '../../features/log-management/components/LogBottomPanel'
import LogTable from '../../features/log-management/components/LogTable'
import LogToolbar from '../../features/log-management/components/LogToolbar'
import { isValidRange } from '../../features/log-management/model/logFilters'
import {
  initialLogQuery,
  withKeyword,
  withPage,
  withRange,
  withSort,
  type AppliedLogQuery,
} from '../../features/log-management/model/logQuery'

const INVALID_RANGE_MESSAGE = '유효하지 않은 기간입니다. 시작일과 종료일을 확인해주세요.'
const LIST_ERROR_MESSAGE = '로그 목록을 불러오지 못했습니다.'

/**
 * 관측 > 로그 관리 목록 (Figma 10:37545, specs/011-log-management Phase 2).
 * breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더한다.
 * 조회 조건(applied)은 이 페이지가 보유하고 서버 query key 가 된다. 툴바 입력(draft)과 분리한다.
 */
export default function LogManagementPage() {
  const navigate = useNavigate()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [applied, setApplied] = useState<AppliedLogQuery>(() => initialLogQuery(new Date()))
  const [toolbarKey, setToolbarKey] = useState(0)

  /*
   * LOG-API-UI-DIFF-013 (specs/011-log-management/api-ui-differences.md)
   * 화면: 시작>종료면 조회하지 않고 오류 상태(FR-011)
   * Swagger: from>to 서버 동작 미기재
   * 처리: isValidRange 로 사전 판정 → query enabled=false, Table isError
   * 제한: 서버 동작에 의존하지 않음
   */
  const rangeValid = isValidRange(applied.from, applied.to)
  const list = useAuditLogList(applied, rangeValid)

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null

  /*
   * LOG-API-UI-DIFF-014 (specs/011-log-management/api-ui-differences.md)
   * 화면: 필터·정렬 변경 시 첫 페이지(FR-014), 새로고침은 조건·정렬·페이지·선택 초기화(FR-015)
   * Swagger: 서버는 요청된 page 만 반환
   * 처리: withRange/withKeyword/withSort 가 page 1 로 되돌리고 query key 가 바뀌어 재요청. 새로고침은 initialLogQuery + 툴바 재마운트
   * 제한: 새로고침 기본 기간은 오늘~오늘(DIFF-004)
   */
  const applyQuery = (next: AppliedLogQuery) => {
    setApplied(next)
    setRowSelection({})
  }

  const handleRefresh = () => {
    applyQuery(initialLogQuery(new Date()))
    setToolbarKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <LogToolbar
        key={`toolbar-${toolbarKey}`}
        initialRange={{ from: applied.from, to: applied.to }}
        invalidRange={!rangeValid}
        onChangeRange={(from, to) => applyQuery(withRange(applied, from, to))}
        onSearch={(keyword) => applyQuery(withKeyword(applied, keyword))}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid h-[520px]">
        <LogTable
          items={list.data?.items ?? []}
          totalCount={rangeValid ? list.data?.totalElements ?? 0 : 0}
          pagination={{ pageIndex: applied.page - 1, pageSize: applied.size }}
          onPaginationChange={(pagination) => applyQuery(withPage(applied, pagination.pageIndex + 1))}
          sort={applied.sort}
          onSortChange={(sort) => applyQuery(withSort(applied, sort))}
          isLoading={rangeValid && list.isPending}
          isError={!rangeValid || list.isError}
          errorMessage={rangeValid ? LIST_ERROR_MESSAGE : INVALID_RANGE_MESSAGE}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
        />
      </div>
      {selectedId !== null && (
        <LogBottomPanel logId={selectedId} onClickDetail={(logId) => navigate(`/observability/log/${logId}`)} />
      )}
    </div>
  )
}
