import type {
  GpuHealthSummaryViewModel,
  HealthCardKind,
  HealthCardViewModel,
  HealthLevel,
} from '../types/explorer'
import healthCheck from '../assets/health-check.svg'
import healthError from '../assets/health-error.svg'
import healthInfo from '../assets/health-info.svg'
import healthStopped from '../assets/health-stopped.svg'
import healthWarning from '../assets/health-warning.svg'
import SectionCard from './SectionCard'

/**
 * GPU 상태 요약 (Figma 10:45444·10:45695 + 009 확장 10:83962).
 * 카드는 상태 5종(normal·count·warning·critical·stopped)을 표현하고(FR-009),
 * onOpenPanel이 주어지면 hover·클릭으로 대응 사이드패널을 연다(FR-010).
 */
const LEVEL_STYLES: Record<HealthLevel, { title: string; titleClass: string; icon: string }> = {
  normal: { title: '이상 없음', titleClass: 'text-status-good', icon: healthCheck },
  partial: { title: '일부 이상 감지', titleClass: 'text-status-warning', icon: healthWarning },
  critical: { title: '이상 감지', titleClass: 'text-red-500', icon: healthError },
}

/** 카드 상태별 시각 (Figma 10:83962 — 정상/개수/노랑/빨강/중지) */
const CARD_STYLES: Record<HealthCardViewModel['status'], { boxClass: string; icon?: string; valueClass: string }> = {
  normal: { boxClass: 'border-gray-75 bg-white', icon: healthCheck, valueClass: 'text-status-good' },
  count: { boxClass: 'border-gray-75 bg-white', valueClass: 'text-gray-900' },
  warning: { boxClass: 'border-status-warning bg-status-warning/10', icon: healthWarning, valueClass: 'text-gray-900' },
  critical: { boxClass: 'border-red-500 bg-red-500/10', icon: healthError, valueClass: 'text-gray-900' },
  stopped: { boxClass: 'border-gray-75 bg-gray-25', icon: healthStopped, valueClass: 'text-gray-600' },
}

interface GpuHealthSummaryProps {
  health: GpuHealthSummaryViewModel
  /** 카드 클릭 → 사이드패널 열기(kind 'ecc'는 XID 패널 — spec Clarifications Q1) */
  onOpenPanel?: (kind: HealthCardKind) => void
}

export default function GpuHealthSummary({ health, onOpenPanel }: GpuHealthSummaryProps) {
  const style = LEVEL_STYLES[health.level]

  return (
    <SectionCard title="상태 요약">
      <div className="flex items-center gap-4 p-5">
        <div className="flex w-[220px] shrink-0 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <img src={style.icon} alt="" className="size-4" />
            <span className={`text-[14px] font-semibold ${style.titleClass}`}>{style.title}</span>
          </div>
          <p className="text-[13px] font-medium text-gray-600">{health.message}</p>
        </div>
        <div className="flex min-w-0 flex-1 gap-3">
          {health.cards.map((card) => {
            const cardStyle = CARD_STYLES[card.status]
            const clickable = onOpenPanel !== undefined
            return (
              <button
                key={card.kind}
                type="button"
                disabled={!clickable}
                onClick={() => onOpenPanel?.(card.kind)}
                className={`flex min-w-0 flex-1 flex-col justify-between rounded-md border p-3.5 text-left ${cardStyle.boxClass} ${
                  clickable ? 'cursor-pointer hover:brightness-[0.97]' : ''
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[13px] font-medium text-gray-900">{card.label}</span>
                  <img src={healthInfo} alt="" className="size-4" />
                </div>
                <div className="flex items-center justify-end gap-1 pt-3">
                  {cardStyle.icon !== undefined && <img src={cardStyle.icon} alt="" className="size-4" />}
                  <span className={`text-[14px] font-semibold ${cardStyle.valueClass}`}>{card.value}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </SectionCard>
  )
}
