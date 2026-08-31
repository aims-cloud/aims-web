import { useState } from 'react'
import type { GpuSummaryMetrics, ThresholdSettings } from '../types/dashboard'
import SummaryCard from './SummaryCard'
import ThresholdPopup from './ThresholdPopup'

/**
 * 요약 지표 카드 5장 (Figma 1:18004 행).
 * 활성·유휴·고활용 카드의 보조 설명과 팝업 규칙 문구는 임계값에서 파생한다(FR-006~008).
 * 팝업은 동시에 하나만 열린다(spec Edge Case).
 */
type PopupKey = 'active' | 'idle' | 'highUsage'

interface SummaryCardRowProps {
  summary: GpuSummaryMetrics
  thresholds: ThresholdSettings
  onChangeThresholds: (thresholds: ThresholdSettings) => void
}

export default function SummaryCardRow({
  summary,
  thresholds,
  onChangeThresholds,
}: SummaryCardRowProps) {
  const [openPopup, setOpenPopup] = useState<PopupKey | null>(null)

  const closePopup = () => setOpenPopup(null)

  const activePopup = openPopup === 'active' && (
    <ThresholdPopup
      title="활성 GPU 기준"
      fields={[
        { key: 'gpuUtil', label: 'GPU Utilization 임계값', value: thresholds.active.gpuUtil },
      ]}
      buildRule={(draft) => `규칙: GPU Utilization > ${draft.gpuUtil}%`}
      onApply={(draft) => {
        onChangeThresholds({ ...thresholds, active: { gpuUtil: draft.gpuUtil } })
        closePopup()
      }}
      onClose={closePopup}
    />
  )

  const idlePopup = openPopup === 'idle' && (
    <ThresholdPopup
      title="유휴 GPU 기준"
      fields={[
        { key: 'gpuUtil', label: 'GPU Utilization 임계값', value: thresholds.idle.gpuUtil },
      ]}
      buildRule={(draft) => `규칙: GPU Utilization < ${draft.gpuUtil}%`}
      onApply={(draft) => {
        onChangeThresholds({ ...thresholds, idle: { gpuUtil: draft.gpuUtil } })
        closePopup()
      }}
      onClose={closePopup}
    />
  )

  const highUsagePopup = openPopup === 'highUsage' && (
    <ThresholdPopup
      title="고활용 GPU 기준"
      fields={[
        { key: 'gpuUtil', label: 'GPU Utilization 임계값', value: thresholds.highUsage.gpuUtil },
        { key: 'vramUtil', label: 'VRAM Utilization 임계값', value: thresholds.highUsage.vramUtil },
      ]}
      buildRule={(draft) =>
        `규칙: GPU Utilization > ${draft.gpuUtil}% & VRAM Utilization > ${draft.vramUtil}%`
      }
      onApply={(draft) => {
        onChangeThresholds({
          ...thresholds,
          highUsage: { gpuUtil: draft.gpuUtil, vramUtil: draft.vramUtil },
        })
        closePopup()
      }}
      onClose={closePopup}
    />
  )

  const togglePopup = (key: PopupKey) =>
    setOpenPopup((current) => (current === key ? null : key))

  return (
    <div className="flex gap-3">
      <SummaryCard
        title="활성 GPU 수"
        value={String(summary.activeGpuCount)}
        caption={`GPU Util > ${thresholds.active.gpuUtil}%`}
        onOpenSettings={() => togglePopup('active')}
        popup={activePopup}
      />
      <SummaryCard
        title="유휴 GPU 수"
        value={String(summary.idleGpuCount)}
        caption={`GPU Util < ${thresholds.idle.gpuUtil}%`}
        onOpenSettings={() => togglePopup('idle')}
        popup={idlePopup}
      />
      <SummaryCard
        title="고활용 GPU 수"
        value={String(summary.highUsageGpuCount)}
        caption={`GPU Util > ${thresholds.highUsage.gpuUtil}% & VRAM Util > ${thresholds.highUsage.vramUtil}%`}
        onOpenSettings={() => togglePopup('highUsage')}
        popup={highUsagePopup}
      />
      <SummaryCard
        title="VRAM Utilization"
        value={`${summary.vramUtilization.percent} %`}
        caption={`${summary.vramUtilization.usedGb} / ${summary.vramUtilization.totalGb}GB`}
      />
      <SummaryCard
        title="Peak VRAM"
        value={`${summary.peakVram.valueGb} GB`}
        caption={summary.peakVram.vmName}
      />
    </div>
  )
}
