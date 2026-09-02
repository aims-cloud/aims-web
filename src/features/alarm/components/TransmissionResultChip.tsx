import type { ChannelResultViewModel, TransmissionStatus } from '../types/alarm'
import transmissionFailed from '../assets/transmission-failed.svg'
import transmissionSending from '../assets/transmission-sending.svg'
import transmissionSuccess from '../assets/transmission-success.svg'

/**
 * 채널 전송 결과 칩 (Figma GPU 알람_전송결과_칩, 10:24005).
 * - single: `Email: [아이콘] 성공` — 상태색 텍스트 + 원본 아이콘
 * - counts: `Email: 성공 99 전송중 0 실패 0` — 조직 대상 카운터
 * Badge로는 아이콘·복합 구성이 불가해 직접 구현한다(plan Complexity).
 */
const STATUS_META: Record<TransmissionStatus, { label: string; textClass: string; icon: string }> = {
  success: { label: '성공', textClass: 'text-status-good', icon: transmissionSuccess },
  failed: { label: '실패', textClass: 'text-red-500', icon: transmissionFailed },
  sending: { label: '전송중', textClass: 'text-status-positive', icon: transmissionSending },
}

const CHANNEL_LABELS = { email: 'Email:', sms: 'SMS:' } as const

interface TransmissionResultChipProps {
  result: ChannelResultViewModel
}

export default function TransmissionResultChip({ result }: TransmissionResultChipProps) {
  return (
    <span className="inline-flex h-[26px] shrink-0 items-center gap-1 rounded-full border border-gray-75 px-3 text-xs font-medium">
      <span className="text-gray-600">{CHANNEL_LABELS[result.channel]}</span>
      {result.kind === 'single' ? (
        <span className="flex items-center gap-0.5">
          <img src={STATUS_META[result.status].icon} alt="" className="size-4" />
          <span className={STATUS_META[result.status].textClass}>{STATUS_META[result.status].label}</span>
        </span>
      ) : (
        <span className="flex items-center gap-1.5">
          <span className="flex items-center gap-1">
            <span className="text-gray-300">성공</span>
            <span className="text-status-good">{result.success}</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="text-gray-300">전송중</span>
            <span className="text-status-positive">{result.sending}</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="text-gray-300">실패</span>
            <span className="text-red-500">{result.failed}</span>
          </span>
        </span>
      )}
    </span>
  )
}
