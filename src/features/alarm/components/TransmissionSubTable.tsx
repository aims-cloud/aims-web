import { Button } from '@innogrid/ui'
import type { AlarmChannel, TransmissionEntryViewModel } from '../types/alarm'
import RecipientTypeChip from './RecipientTypeChip'
import TransmissionResultChip from './TransmissionResultChip'

const CHANNEL_BUTTON_LABELS: Record<AlarmChannel, string> = {
  email: '이메일',
  sms: 'SMS',
}

interface TransmissionSubTableProps {
  entries: TransmissionEntryViewModel[]
  onOpenMessage: (entry: TransmissionEntryViewModel, channel: AlarmChannel) => void
}

/**
 * 발생 이력 확장 행의 알림 전송 내역 중첩 테이블 (Figma 10:24005).
 * 컬럼: 대상(이름+개인/조직 칩) | 전송 결과(채널 칩) | 메시지(채널별 상세 버튼 → Modal).
 * Table 확장 영역 내부의 고정 3열 표라 직접 마크업으로 구성한다(KV 표 선례).
 */
export default function TransmissionSubTable({ entries, onOpenMessage }: TransmissionSubTableProps) {
  return (
    <div className="bg-white p-4">
      <div className="border border-gray-100">
        <div className="flex border-b border-gray-100">
          <div className="flex h-[42px] flex-1 items-center px-3.5 text-[13px] font-semibold text-gray-900">대상</div>
          <div className="flex h-[42px] flex-1 items-center border-l border-gray-50 px-3.5 text-[13px] font-semibold text-gray-900">
            전송 결과
          </div>
          <div className="flex h-[42px] w-[190px] shrink-0 items-center border-l border-gray-50 px-3.5 text-[13px] font-semibold text-gray-900">
            메시지
          </div>
        </div>
        {entries.map((entry) => (
          <div key={entry.id} className="flex border-b border-gray-25 last:border-b-0">
            <div className="flex h-[42px] min-w-0 flex-1 items-center gap-1.5 px-3.5">
              <span className="truncate text-[13px] font-medium text-gray-600">{entry.targetName}</span>
              <RecipientTypeChip type={entry.targetType} />
            </div>
            <div className="flex h-[42px] min-w-0 flex-1 items-center gap-1.5 border-l border-gray-25 px-3">
              {entry.results.map((result) => (
                <TransmissionResultChip key={result.channel} result={result} />
              ))}
            </div>
            <div className="flex h-[42px] w-[190px] shrink-0 items-center gap-1.5 border-l border-gray-25 px-3">
              {entry.messageChannels.map((channel) => (
                <Button key={channel} color="tertiary" size="small" onClick={() => onOpenMessage(entry, channel)}>
                  {CHANNEL_BUTTON_LABELS[channel]}
                </Button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
