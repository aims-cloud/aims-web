import type { ClocksEventViewModel, PanelScope } from '../types/explorer'
// Figma 원본 활성 체크 아이콘(10:82856 — tabcloudit primary)
import clocksCheck from '../assets/clocks-check.svg'
import PanelMatrix from './PanelMatrix'
import PanelSection from './PanelSection'
import SidePanel from './SidePanel'

interface ClocksEventPanelProps {
  scope: PanelScope
  data: ClocksEventViewModel
  onClose: () => void
}

/**
 * Clocks Event Reasons 사이드패널 (Figma 10:82512 카테고리·10:82856 단일, FR-016).
 * instance 스코프면 해당 GPU 열·안내만 표시한다.
 */
export default function ClocksEventPanel({ scope, data, onClose }: ClocksEventPanelProps) {
  const perGpu = scope.type === 'instance' ? data.perGpu.filter((entry) => entry.gpuId === scope.gpuId) : data.perGpu
  const guides = scope.type === 'instance' ? data.guides.filter((entry) => entry.gpuId === scope.gpuId) : data.guides
  const guideSectionTitle = scope.type === 'instance' ? '상세 안내' : 'GPU별 상세 안내'

  return (
    <SidePanel title="Clocks Event Reasons" onClose={onClose}>
      <PanelSection title="활성 이벤트 현황">
        <PanelMatrix
          rowHeader="항목"
          rowLabels={data.eventNames}
          columns={perGpu.map((entry) => ({
            label: entry.gpuLabel,
            cells: data.eventNames.map((eventName) =>
              entry.activeEvents.includes(eventName) ? (
                <img key={eventName} src={clocksCheck} alt="활성" className="size-5" />
              ) : null,
            ),
          }))}
        />
      </PanelSection>
      <PanelSection title={guideSectionTitle}>
        <div className="flex flex-col gap-3">
          {guides.map((guide) => (
            <div key={guide.gpuId} className="flex flex-col gap-4 rounded-md border border-gray-75 p-5">
              {scope.type === 'category' && (
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold text-gray-900">{guide.gpuLabel}</span>
                  <span className="h-3 w-px bg-gray-50" />
                  <span className="text-[13px] font-medium text-gray-300">{guide.model}</span>
                </div>
              )}
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-medium text-gray-300">발생 이유</span>
                <div className="flex flex-wrap gap-1.5">
                  {guide.reasons.map((reason) => (
                    <span
                      key={reason}
                      className="flex h-[22px] items-center rounded-[20px] bg-gray-25 px-2.5 text-[12px] font-medium text-gray-600"
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-medium text-gray-300">안내</span>
                <p className="text-[13px] font-medium text-gray-900">{guide.guideText}</p>
              </div>
            </div>
          ))}
        </div>
      </PanelSection>
    </SidePanel>
  )
}
