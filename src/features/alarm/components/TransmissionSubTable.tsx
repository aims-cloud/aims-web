import { Button } from '@innogrid/ui'
import { alarmErrorMessage, useAlarmDeliveries } from '../api/alarmQueries'
import type { AlarmChannel } from '../types/alarm'
import RecipientTypeChip from './RecipientTypeChip'
import TransmissionResultChip from './TransmissionResultChip'

const CHANNEL_BUTTON_LABELS: Record<AlarmChannel, string> = {
  email: '이메일',
  sms: 'SMS',
}

interface TransmissionSubTableProps {
  alarmId: string
  onOpenMessage: (deliveryId: string, channel: AlarmChannel) => void
}

/**
 * 발생 이력 확장 행의 알림 전송 내역 중첩 테이블 (Figma 10:24005).
 * 컬럼: 대상(이름+개인/조직 칩) | 전송 결과(채널 칩) | 메시지(채널별 상세 버튼 → Modal).
 *
 * ALARM-API-UI-DIFF-007 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 확장 행 내용이 목록 행에 포함(Phase 1 fixture transmissions[])
 * Swagger: GET /histories/{alarmId}/deliveries 별도 endpoint, 페이징 없음
 * 처리: 확장 시 마운트되는 이 컴포넌트가 useAlarmDeliveries 로 지연 조회. 로딩·오류(권한/서버 구분) 문구
 * 제한: 전송 결과는 조회만 — 발송·재발송 API 부재로 호출 없음
 */
export default function TransmissionSubTable({ alarmId, onOpenMessage }: TransmissionSubTableProps) {
  const deliveries = useAlarmDeliveries(alarmId)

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
        {deliveries.isPending && (
          <div className="flex h-[42px] items-center px-3.5 text-[13px] font-medium text-gray-600">전송 이력을 불러오는 중입니다.</div>
        )}
        {deliveries.isError && (
          <div role="alert" className="flex h-[42px] items-center px-3.5 text-[13px] font-medium text-gray-600">
            {alarmErrorMessage(deliveries.error)}
          </div>
        )}
        {deliveries.isSuccess && deliveries.data.length === 0 && (
          <div className="flex h-[42px] items-center px-3.5 text-[13px] font-medium text-gray-600">전송 이력이 없습니다.</div>
        )}
        {deliveries.isSuccess &&
          deliveries.data.map((entry) => (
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
                  <Button key={channel} color="tertiary" size="small" onClick={() => onOpenMessage(entry.id, channel)}>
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
