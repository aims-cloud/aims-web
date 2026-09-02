import { createTreeAdapter, Tree } from '@innogrid/ui'
import type { ReportTargetNode } from '../types/report'
import { collectLeafIds, REPORT_TARGETS } from '../mocks/reportTargets'
import ReportEmptyState from './ReportEmptyState'

interface ReportTargetSelectorProps {
  /** 선택된 leaf id — 보고서 대상은 leaf만 저장한다(data-model) */
  targetIds: string[]
  onChange: (targetIds: string[]) => void
}

const adapter = createTreeAdapter<ReportTargetNode>({
  id: 'id',
  label: 'name',
  children: 'children',
})

const LEAF_IDS = collectLeafIds()

/**
 * 대상 자원 선택 트리 (Figma 10:97196 대상 필드 — 체크박스+계층 선택).
 * innogrid Tree checkable 공식 지원(TRE-INTERACTION-CHECK, 설치본 검증 — research R-2).
 * 부모 체크는 하위 일괄 선택, 저장은 leaf id만(onChangeChecked 결과 필터).
 */
export default function ReportTargetSelector({ targetIds, onChange }: ReportTargetSelectorProps) {
  if (REPORT_TARGETS.length === 0) {
    return (
      <div className="flex h-[373px] w-full max-w-[560px] items-center justify-center rounded-md border border-gray-75 bg-white">
        <ReportEmptyState message="대상이 없습니다." />
      </div>
    )
  }

  return (
    <div className="w-full max-w-[560px] rounded-md border border-gray-75 bg-white p-2">
      <Tree
        data={REPORT_TARGETS}
        adapter={adapter}
        checkable
        checked={targetIds}
        onChangeChecked={(checkedIds: string[]) =>
          onChange(checkedIds.filter((id) => LEAF_IDS.has(id)))
        }
        config={{ nodeHeight: 30, searchable: false }}
        customSize={{ width: '100%', height: 355 }}
      />
    </div>
  )
}
