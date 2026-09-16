import { Badge, Button } from '@innogrid/ui'
import { isInitialError, isStale, type WidgetStatus } from '../../../shared/model/widgetStatus'
import { formatLastUpdated } from '../model/explorerFormat'

/**
 * 위젯 공통 상태 표기 (query contract §6, FR-035).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-029: Figma에 없는 로딩·오류·갱신 실패·미지원 표현을 디자인 시스템(Badge·Button)으로 구성한다.
 * - 최초 실패: 오류 문구 + "다시 시도"(해당 쿼리만 refetch). **501(구현 전)은 재시도 버튼 없음**(재시도 무의미, DIFF-030).
 * - 갱신 실패(이전 데이터 있음): "마지막 갱신 HH:mm · 갱신 실패" 배지 — 오래된 값임을 명시.
 * 조회 성공·실패 토스트는 없다. 401·403은 공통 client 결과만 문구로 표시한다.
 */
interface WidgetErrorProps {
  status: WidgetStatus
  /** 카드 안 채움(분포·목록·차트) */
  fill?: boolean
  /** true면 "다시 시도" 버튼을 숨긴다(501 등) */
  retryable?: boolean
}

export function WidgetError({ status, fill = false, retryable = true }: WidgetErrorProps) {
  if (!isInitialError(status)) return null
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${fill ? 'flex-1 min-h-[160px]' : 'py-3'}`} role="alert">
      <p className="text-[13px] font-medium text-gray-300">{status.errorMessage}</p>
      {retryable && (
        <Button size="small" color="secondary" onClick={status.retry} isLoading={status.isFetching}>
          다시 시도
        </Button>
      )}
    </div>
  )
}

export function StaleBadge({ status }: { status: WidgetStatus }) {
  if (!isStale(status)) return null
  const at = status.lastUpdatedAt === null ? '-' : formatLastUpdated(status.lastUpdatedAt)
  return <Badge color="neutral">{`마지막 갱신 ${at} · 갱신 실패`}</Badge>
}

/** 카드 안 로딩·빈 결과 문구 */
export function WidgetMessage({ children }: { children: string }) {
  return (
    <div className="flex min-h-[160px] flex-1 items-center justify-center">
      <p className="text-[13px] font-medium text-gray-200">{children}</p>
    </div>
  )
}
