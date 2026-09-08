import { Button, Tabs } from '@innogrid/ui'
import { alarmErrorMessage, useAlarmPolicy, useAlarmPolicyRecipients } from '../api/alarmQueries'
import AlarmHistoryPanel from './AlarmHistoryPanel'
import AlarmLevelBadge from './AlarmLevelBadge'
import KeyValueTable from './KeyValueTable'
import PolicyRecipientTable from './PolicyRecipientTable'
import PolicyTargetTable from './PolicyTargetTable'

interface PolicyBottomPanelProps {
  policyId: string
  onClickDetail: (policyId: string) => void
}

function Notice({ text, alert = false }: { text: string; alert?: boolean }) {
  return (
    <p role={alert ? 'alert' : undefined} className="text-[13px] font-medium text-gray-600">
      {text}
    </p>
  )
}

/** 전송 대상 탭 — 비페이징 배열 조회 (ALARM-API-UI-DIFF-016 은 alarmMapper.mapPolicyRecipient 참조) */
function RecipientsTab({ policyId }: { policyId: string }) {
  const recipients = useAlarmPolicyRecipients(policyId)
  if (recipients.isPending) return <Notice text="전송 대상을 불러오는 중입니다." />
  if (recipients.isError) return <Notice text={alarmErrorMessage(recipients.error)} alert />
  return <PolicyRecipientTable recipients={recipients.data} />
}

/**
 * 정책 1건 선택 시 나타나는 하단 패널 (Figma 10:32750 — 탭_small_세트 10:32751).
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기"를 절대 배치로 얹는다(005 R-5 선례).
 *
 * ALARM-API-UI-DIFF-014 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 선택 행 데이터로 상세 KV·대상·수신자·이력 즉시 표시(Phase 1)
 * Swagger: 상세는 GET /policies/{id}(channels enum[]·durationSeconds 포함), 대상·수신자·이력은 별도 endpoint
 * 처리: 패널이 policyId 로 상세 query(상세 페이지와 동일 key → 캐시 공유). 알림 방식 = channels 조합 문자열. 탭별 지연 조회
 * 제한: 조건 지속 시간(durationSeconds)은 Figma KV 에 없어 표시하지 않음
 */
export default function PolicyBottomPanel({ policyId, onClickDetail }: PolicyBottomPanelProps) {
  const policy = useAlarmPolicy(policyId)

  const detailTab = policy.isPending ? (
    <Notice text="정책 상세를 불러오는 중입니다." />
  ) : policy.isError ? (
    <Notice text={alarmErrorMessage(policy.error)} alert />
  ) : (
    <KeyValueTable
      rows={[
        [
          { label: '정책명', value: policy.data.name },
          { label: '역할', value: policy.data.role },
        ],
        [
          { label: '배포영역', value: policy.data.deployZone },
          { label: '대상 자원 유형', value: policy.data.resourceType },
        ],
        [
          { label: '기준', value: policy.data.criterion },
          { label: '알람 레벨', value: <AlarmLevelBadge level={policy.data.level} /> },
        ],
        [
          { label: '알림 방식', value: policy.data.notifyMethodsText },
          { label: '생성자', value: policy.data.creator },
        ],
        [
          { label: '생성 일시', value: policy.data.createdAtText },
          { label: '수정 일시', value: policy.data.updatedAtText },
        ],
        [{ label: '설명', value: policy.data.description }],
      ]}
    />
  )

  return (
    <div className="relative">
      <Tabs
        labels={['상세', '대상 자원', '전송 대상', '발생 이력']}
        components={[
          <div key="detail" className="pt-4">
            {detailTab}
          </div>,
          <div key="targets" className="pt-4">
            <PolicyTargetTable policyId={policyId} />
          </div>,
          <div key="recipients" className="pt-4">
            <RecipientsTab policyId={policyId} />
          </div>,
          <div key="history" className="pt-4">
            <AlarmHistoryPanel variant="policy" policyId={policyId} />
          </div>,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(policyId)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
