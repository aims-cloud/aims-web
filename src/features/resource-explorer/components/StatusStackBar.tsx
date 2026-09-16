import type { StatusSummaryVM } from '../types/explorer'
import { EMPTY_VALUE } from '../model/explorerFormat'

/**
 * Running/Error/Pending/Stop 비율 스택바 (역할 자원 영역·전체 자원 역할 목록의 상태 컬럼).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-008: Figma 배포영역 섹션(노드 7컬럼) ↔ API `StatusSummary` → 스택바 컬럼.
 * innogrid-ui에 비율 스택바 대응 컴포넌트가 없어 직접 구현한다(research D-44 — 006 IpUsageIndicator 선례).
 * 색은 기존 상태 카드 점 색(초록·빨강·보라·회색)과 동일 계열 토큰. total 0·null → "-".
 */
const SEGMENTS: { key: keyof Omit<StatusSummaryVM, 'total'>; label: string; className: string }[] = [
  { key: 'running', label: 'Running', className: 'bg-status-good' },
  { key: 'error', label: 'Error', className: 'bg-red-500' },
  { key: 'pending', label: 'Pending', className: 'bg-purple-500' },
  { key: 'stop', label: 'Stop', className: 'bg-gray-200' },
]

interface StatusStackBarProps {
  summary: StatusSummaryVM | null
}

export default function StatusStackBar({ summary }: StatusStackBarProps) {
  const total = summary?.total ?? null
  if (summary === null || total === null || total <= 0) {
    return <span className="text-[13px] font-medium text-gray-300">{EMPTY_VALUE}</span>
  }
  const title = SEGMENTS.map((segment) => `${segment.label} ${summary[segment.key] ?? EMPTY_VALUE}`).join(' · ')
  return (
    <div className="flex w-full items-center gap-2" title={title}>
      <div className="flex h-1.5 min-w-[80px] flex-1 overflow-clip rounded-full bg-gray-50">
        {SEGMENTS.map((segment) => {
          const value = summary[segment.key] ?? 0
          if (value <= 0) return null
          return <div key={segment.key} className={`h-full ${segment.className}`} style={{ width: `${(value / total) * 100}%` }} />
        })}
      </div>
      <span className="shrink-0 text-[13px] font-medium text-gray-600">{total}</span>
    </div>
  )
}
