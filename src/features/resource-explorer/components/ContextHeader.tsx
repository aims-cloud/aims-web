import { Badge } from '@innogrid/ui'
import { monitoringStatusMark } from '../model/explorerSelection'

/**
 * 우측 컨텍스트 상단 헤더 (Figma 10:44160 컨텐츠_헤더_large).
 * "{선택 대상} · {상위 경로}" — 경로 구분자는 텍스트로 렌더한다(FR-008).
 * RESOURCE-EXPLORER-UI-DESIGN-011: 선택 노드의 `monitoringStatus`(NOT_CONFIGURED·NO_DATA·UNAVAILABLE)는 우측 Badge.
 */
interface ContextHeaderProps {
  title: string
  path: string[]
  monitoringStatus?: string | null
}

export default function ContextHeader({ title, path, monitoringStatus }: ContextHeaderProps) {
  const mark = monitoringStatusMark(monitoringStatus)
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 border-b border-gray-50 bg-white px-4">
      <span className="text-sm font-semibold text-gray-900">{title}</span>
      <div className="flex items-center gap-[3px]">
        {path.map((segment, index) => (
          <span key={`${segment}-${index}`} className="flex items-center gap-[3px]">
            {index > 0 && <span className="text-[13px] font-medium text-gray-300">&gt;</span>}
            <span className="text-[13px] font-medium text-gray-300">{segment}</span>
          </span>
        ))}
      </div>
      {mark !== null && (
        <span className="ml-auto">
          <Badge color={mark.badgeColor}>{mark.label}</Badge>
        </span>
      )}
    </div>
  )
}
