import { IconButton } from '@innogrid/ui'
import type { ReactNode } from 'react'

/**
 * 분석시간/예측기간 outline pill (Figma 13:121602 — #31ab17 초록·#268eff 파랑 outline).
 * innogrid Badge는 solid 배경 전용이라 outline 시각이 없어 직접 구현한다
 * (specs/018 plan Complexity Tracking). 색은 기존 토큰(status-good·brand)과 일치.
 */
function OutlinePill({ tone, children }: { tone: 'green' | 'blue'; children: string }) {
  const toneClass =
    tone === 'green' ? 'border-status-good text-status-good' : 'border-brand text-brand'
  return (
    <span
      className={`inline-flex h-[22px] shrink-0 items-center rounded-full border px-2.5 text-xs font-semibold ${toneClass}`}
    >
      {children}
    </span>
  )
}

interface OptimizationHeaderProps {
  resourceName: string
  analyzedAt: string
  forecastPeriodText: string
  onClickSettings: () => void
  /** 설정 아이콘 앵커에 붙는 그래프 범위 팝업 — 부모(relative) 슬롯(ThresholdPopup 선례) */
  rangePopup: ReactNode
}

/**
 * 진단 요약 헤더 (Figma 13:121602 — specs/018 US3).
 * 날짜 값은 fixture 권위값을 그대로 표시한다(FR-008 — 계산 없음).
 */
export default function OptimizationHeader({
  resourceName,
  analyzedAt,
  forecastPeriodText,
  onClickSettings,
  rangePopup,
}: OptimizationHeaderProps) {
  return (
    <div className="flex flex-col">
      <div className="border-b border-gray-50 px-6 py-4">
        <h2 className="text-[15px] font-semibold text-gray-900">
          [{resourceName}] 인프라 증설 예측
        </h2>
      </div>
      <div className="flex items-center gap-2.5 px-6 pt-4">
        <OutlinePill tone="green">분석시간</OutlinePill>
        <span className="text-[13px] font-medium text-gray-900">{analyzedAt}</span>
        <OutlinePill tone="blue">예측기간</OutlinePill>
        <span className="text-[13px] font-medium text-gray-900">{forecastPeriodText}</span>
        <div className="relative ml-auto">
          <IconButton icon="setting" tooltip="그래프 범위 설정" onClick={onClickSettings} />
          {rangePopup}
        </div>
      </div>
    </div>
  )
}
