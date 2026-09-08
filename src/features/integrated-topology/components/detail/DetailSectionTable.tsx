import { Button, Loading, Table, type ColDef } from '@innogrid/ui'

interface DetailSectionTableProps<T> {
  title: string
  columns: ColDef<T>[]
  rows: T[]
  getRowId: (row: T, index: number) => string
  emptyMessage: string
  /** 상세 조회 상태 — 로딩·오류면 표를 렌더하지 않는다(오류를 빈 표로 위장 금지). */
  status: 'idle' | 'loading' | 'error'
  errorMessage?: string
  onRetry?: () => void
}

const HEADER_HEIGHT = 48
const ROW_HEIGHT = 48
const MAX_VISIBLE_ROWS = 8

/** 상세 패널 섹션(h3 + Table). Table은 innogrid-ui, 페이지네이션 없음. */
export default function DetailSectionTable<T>({
  title,
  columns,
  rows,
  getRowId,
  emptyMessage,
  status,
  errorMessage,
  onRetry,
}: DetailSectionTableProps<T>) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[13px] font-semibold text-gray-900">{title}</h3>
      {status === 'loading' && (
        <div data-testid="topology-detail-loading" className="flex items-center gap-2 py-4 text-[13px] text-gray-300">
          <Loading size="small" />
          상세 정보를 불러오는 중입니다.
        </div>
      )}
      {status === 'error' && (
        <div
          data-testid="topology-detail-error"
          role="alert"
          className="flex items-center justify-between gap-3 rounded border border-red-500/40 bg-red-500/5 px-3 py-2 text-[13px] text-red-500"
        >
          <span>{errorMessage ?? '상세 정보를 불러오지 못했습니다.'}</span>
          {onRetry !== undefined && (
            <Button color="secondary" size="small" onClick={onRetry}>
              다시 시도
            </Button>
          )}
        </div>
      )}
      {status === 'idle' && (
        // Table은 가상 스크롤 구조라 높이가 확정된 컨테이너를 요구한다(GroupMemberTable 선례 `grid h-[260px]`).
        // 행 수에 맞춰 높이를 주고 8행 초과는 표 내부 스크롤(캡처의 표 내부 스크롤).
        <div className="grid" style={{ height: HEADER_HEIGHT + Math.max(Math.min(rows.length, MAX_VISIBLE_ROWS), 1) * ROW_HEIGHT }}>
          <Table<T>
            columns={columns}
            data={rows}
            totalCount={rows.length}
            getRowId={getRowId}
            usePagination={false}
            emptyMessage={emptyMessage}
          />
        </div>
      )}
    </section>
  )
}
