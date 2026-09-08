import { Checkbox } from '@innogrid/ui'
import type { PolicyDraft } from '../types/alarm'
import RecipientSelector from './RecipientSelector'

interface WizardStepTransferProps {
  draft: PolicyDraft
  onPatch: (patch: Partial<PolicyDraft>) => void
  showErrors: boolean
}

/**
 * 마법사 3단계 — 전송 설정 (Figma 24:74311).
 * 수신자 선택기 + 알림 방식 체크박스(Email/SMS — 최소 1개 필수, FR-022·contracts C-4).
 *
 * ALARM-API-UI-DIFF-039 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: Email/SMS 체크박스 ≥1 필수(Figma)
 * Swagger: Delivery.channels enum[] — 채널별 필수 조건·수신 주소 유효성 미기재
 * 처리: 클라이언트는 ≥1 개만 검증. 주소 유효성은 서버 응답(message)에 따른다
 * 제한: 서버 검증 규칙 미문서화
 */
export default function WizardStepTransfer({ draft, onPatch, showErrors }: WizardStepTransferProps) {
  const channelMissing = !draft.channels.email && !draft.channels.sms

  return (
    <div className="flex flex-col gap-6">
      <RecipientSelector
        recipients={draft.recipients}
        onChange={(recipients) => onPatch({ recipients })}
      />
      <div className="flex flex-col gap-2.5">
        <div className="flex items-start gap-0.5">
          <span className="text-[13px] font-semibold text-gray-900">알림 방식</span>
          <span className="text-[13px] font-semibold text-red-500">*</span>
        </div>
        <div className="flex flex-col gap-2.5">
          <Checkbox
            id="channel-email"
            checked={draft.channels.email}
            onCheckedChange={(checked: boolean | 'indeterminate') =>
              onPatch({ channels: { ...draft.channels, email: checked === true } })
            }
            label="Email"
          />
          <Checkbox
            id="channel-sms"
            checked={draft.channels.sms}
            onCheckedChange={(checked: boolean | 'indeterminate') =>
              onPatch({ channels: { ...draft.channels, sms: checked === true } })
            }
            label="SMS"
          />
        </div>
        {showErrors && channelMissing && (
          <span className="text-xs font-medium text-red-500">알림 방식을 1개 이상 선택해주세요.</span>
        )}
      </div>
    </div>
  )
}
