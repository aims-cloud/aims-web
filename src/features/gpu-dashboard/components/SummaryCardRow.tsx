import { useState } from 'react'
import type { UpdateGpuThresholdRequest } from '../api/gpuDashboardApi'
import { EMPTY_VALUE, displayNumber, formatGb, formatPercent, formatUsedTotalGb } from '../model/gpuDashboardFormat'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import type { GpuSummary, ThresholdSettings } from '../types/dashboard'
import SummaryCard from './SummaryCard'
import ThresholdPopup from './ThresholdPopup'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/**
 * 요약 지표 카드 5장 (Figma 1:18004 행).
 * 팝업은 동시에 하나만 열린다(spec Edge Case).
 *
 * GPU-DASHBOARD-API-UI-DIFF-007: 카드1 "활성 GPU 수(GPU Util > 10%)" + 설정 아이콘 ↔ `allocatedGpuCount`(임계치 없음) →
 *   제목 "할당 GPU 수", 보조 문구·설정 아이콘·"활성 GPU 기준" 팝업 제거. 팝업은 유휴·고활용 2종만.
 * GPU-DASHBOARD-API-UI-DIFF-008: 임계값은 서버 공용 정책 — 초기값 = `/thresholds`, 적용 = PUT 3필드 전체(변경하지 않은
 *   필드는 서버 현재값), 성공 시에만 닫힘. 카드 집계는 서버 값이며 클라이언트가 재계산하지 않는다.
 * GPU-DASHBOARD-API-UI-DIFF-009: VRAM MB → GB 표시(formatGb). GPU-DASHBOARD-API-UI-DIFF-010: Peak VRAM 대상 VM 보조 표기 없음.
 * GPU-DASHBOARD-API-UI-DIFF-022: null → '-', 0 → '0'.
 */
type PopupKey = 'idle' | 'highUsage'

const SHARED_POLICY_NOTICE = '이 설정은 모든 사용자에게 공통 적용됩니다.'

interface SummaryCardRowProps {
  summary: GpuSummary | undefined
  status: WidgetStatus
  thresholds: ThresholdSettings | undefined
  thresholdsReady: boolean
  isSubmittingThresholds: boolean
  onSaveThresholds: (body: UpdateGpuThresholdRequest, onSuccess: () => void) => void
}

const thresholdText = (value: number | null) => (value === null ? EMPTY_VALUE : String(value))

export default function SummaryCardRow({
  summary,
  status,
  thresholds,
  thresholdsReady,
  isSubmittingThresholds,
  onSaveThresholds,
}: SummaryCardRowProps) {
  const [openPopup, setOpenPopup] = useState<PopupKey | null>(null)

  const closePopup = () => setOpenPopup(null)
  const togglePopup = (key: PopupKey) => setOpenPopup((current) => (current === key ? null : key))

  // 팝업은 서버 임계치 3종이 모두 있을 때만 열 수 있다(PUT은 3필드 전체 전송이 필요).
  const canEdit =
    thresholdsReady &&
    thresholds !== undefined &&
    thresholds.idleGpuUtil !== null &&
    thresholds.highGpuUtil !== null &&
    thresholds.highVramUtil !== null

  const buildBody = (patch: Partial<UpdateGpuThresholdRequest>): UpdateGpuThresholdRequest | null => {
    if (!canEdit || thresholds === undefined) return null
    return {
      idleGpuUtilization: patch.idleGpuUtilization ?? thresholds.idleGpuUtil ?? 0,
      highGpuUtilization: patch.highGpuUtilization ?? thresholds.highGpuUtil ?? 0,
      highVramUtilization: patch.highVramUtilization ?? thresholds.highVramUtil ?? 0,
    }
  }

  const idlePopup = openPopup === 'idle' && canEdit && thresholds !== undefined && (
    <ThresholdPopup
      title="유휴 GPU 기준"
      fields={[{ key: 'gpuUtil', label: 'GPU Utilization 임계값', value: thresholds.idleGpuUtil ?? 0 }]}
      buildRule={(draft) => `규칙: GPU Utilization < ${draft.gpuUtil}%`}
      notice={SHARED_POLICY_NOTICE}
      isSubmitting={isSubmittingThresholds}
      onApply={(draft) => {
        const body = buildBody({ idleGpuUtilization: draft.gpuUtil })
        if (body !== null) onSaveThresholds(body, closePopup)
      }}
      onClose={closePopup}
    />
  )

  const highUsagePopup = openPopup === 'highUsage' && canEdit && thresholds !== undefined && (
    <ThresholdPopup
      title="고활용 GPU 기준"
      fields={[
        { key: 'gpuUtil', label: 'GPU Utilization 임계값', value: thresholds.highGpuUtil ?? 0 },
        { key: 'vramUtil', label: 'VRAM Utilization 임계값', value: thresholds.highVramUtil ?? 0 },
      ]}
      buildRule={(draft) =>
        `규칙: GPU Utilization > ${draft.gpuUtil}% & VRAM Utilization > ${draft.vramUtil}%`
      }
      notice={SHARED_POLICY_NOTICE}
      isSubmitting={isSubmittingThresholds}
      onApply={(draft) => {
        const body = buildBody({ highGpuUtilization: draft.gpuUtil, highVramUtilization: draft.vramUtil })
        if (body !== null) onSaveThresholds(body, closePopup)
      }}
      onClose={closePopup}
    />
  )

  const isLoading = status.isPending

  return (
    <div className="flex flex-col gap-2">
      {(status.isError || status.hasData) && (
        <div className="flex items-center gap-2">
          <StaleBadge status={status} />
        </div>
      )}
      <WidgetError status={status} />
      <div className="flex gap-3">
        <SummaryCard
          title="할당 GPU 수"
          value={displayNumber(summary?.allocatedGpuCount ?? null)}
          isLoading={isLoading}
        />
        <SummaryCard
          title="유휴 GPU 수"
          value={displayNumber(summary?.idleGpuCount ?? null)}
          caption={`GPU Util < ${thresholdText(thresholds?.idleGpuUtil ?? null)}%`}
          isLoading={isLoading}
          onOpenSettings={() => togglePopup('idle')}
          settingsDisabled={!canEdit}
          popup={idlePopup}
        />
        <SummaryCard
          title="고활용 GPU 수"
          value={displayNumber(summary?.highUsageGpuCount ?? null)}
          caption={`GPU Util > ${thresholdText(thresholds?.highGpuUtil ?? null)}% & VRAM Util > ${thresholdText(thresholds?.highVramUtil ?? null)}%`}
          isLoading={isLoading}
          onOpenSettings={() => togglePopup('highUsage')}
          settingsDisabled={!canEdit}
          popup={highUsagePopup}
        />
        <SummaryCard
          title="VRAM Utilization"
          value={formatPercent(summary?.vramUtilizationPercent ?? null)}
          caption={formatUsedTotalGb(summary?.vramUsedMb ?? null, summary?.vramTotalMb ?? null)}
          isLoading={isLoading}
        />
        <SummaryCard
          title="Peak VRAM"
          value={summary?.peakVramMb === undefined || summary.peakVramMb === null ? EMPTY_VALUE : `${formatGb(summary.peakVramMb)} GB`}
          isLoading={isLoading}
        />
      </div>
    </div>
  )
}
