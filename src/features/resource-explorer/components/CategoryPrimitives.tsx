import type { ReactNode } from 'react'
import { Badge } from '@innogrid/ui'

/**
 * 수집기 미탑재 안내 — RESOURCE-EXPLORER-UI-DESIGN-024·025 (research D-68).
 *
 * `--collector.processes`·`--collector.systemd`가 없는 대상은 계약상 **정상 응답의 `null`**이다.
 * 오류(`WidgetStateNotice`)로 표시하거나 재시도 버튼을 붙이지 않는다 — 요청은 성공했다.
 * 값을 0으로 바꾸지도 않는다(미수집과 값 0은 다른 의미 — FR-066).
 */
export function CollectorMissingNotice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <Badge color="neutral">수집 미탑재</Badge>
      <span className="text-[13px] text-gray-600">{children}</span>
    </div>
  )
}

/** 카드 행 — 기존 개요 화면(`CpuOverview`·`NodeOverview`)과 같은 간격 */
export function CardRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-3">{children}</div>
}
