import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { Tabs } from '@innogrid/ui'
import { alarmErrorMessage, classifyAlarmError, useAlarmPolicy, useAlarmPolicyRecipients } from '../../features/alarm/api/alarmQueries'
import AlarmHistoryPanel from '../../features/alarm/components/AlarmHistoryPanel'
import AlarmLevelBadge from '../../features/alarm/components/AlarmLevelBadge'
import KeyValueTable from '../../features/alarm/components/KeyValueTable'
import PolicyRecipientTable from '../../features/alarm/components/PolicyRecipientTable'
import PolicyTargetTable from '../../features/alarm/components/PolicyTargetTable'

/** 컨텐츠_헤더 카드 (Figma 10:37228 — 44px 헤더 + 본문) */
function ContentCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-md border border-gray-75 bg-white">
      <div className="flex h-11 items-center border-b border-gray-50 px-4 text-sm font-semibold text-gray-900">{title}</div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function Message({ text, alert = false }: { text: string; alert?: boolean }) {
  return (
    <div role={alert ? 'alert' : undefined} className="px-6 pb-6 text-[13px] font-medium text-gray-600">
      {text}
    </div>
  )
}

const NOT_FOUND_MESSAGE = '존재하지 않는 알람 정책입니다. 알람 페이지의 정책 목록에서 다시 선택해주세요.'

function RecipientsTab({ policyId }: { policyId: string }) {
  const recipients = useAlarmPolicyRecipients(policyId)
  if (recipients.isPending) return <p className="text-[13px] font-medium text-gray-600">전송 대상을 불러오는 중입니다.</p>
  if (recipients.isError)
    return (
      <p role="alert" className="text-[13px] font-medium text-gray-600">
        {alarmErrorMessage(recipients.error)}
      </p>
    )
  return <PolicyRecipientTable recipients={recipients.data} />
}

/**
 * 알람 정책 상세 페이지 (Figma 10:35625, 별도 라우트 — Clarifications C).
 * URL 직접 접근·새로고침 지원. 하단 패널과 동일 query key 라 패널에서 본 정책은 캐시로 즉시 표시된다.
 * 상태 분기: 비정수 id → Not Found(요청 없음) / 로딩 / 404 → Not Found / 403 → 권한 / 그 외 → 오류 / 정상 (FR-032, DIFF-030 은 alarmQueries 참조).
 */
export default function AlarmPolicyDetailPage() {
  const { policyId } = useParams()
  const validId = policyId !== undefined && /^\d+$/.test(policyId)
  const policy = useAlarmPolicy(validId ? policyId : null)

  if (!validId) return <Message text={NOT_FOUND_MESSAGE} />
  if (policy.isPending) return <Message text="알람 정책을 불러오는 중입니다." />
  if (policy.isError) {
    const kind = classifyAlarmError(policy.error)
    return <Message text={kind === 'not-found' ? NOT_FOUND_MESSAGE : alarmErrorMessage(policy.error)} alert />
  }
  const detail = policy.data

  return (
    <div className="flex flex-col gap-4 px-6 pb-6">
      <ContentCard title="상세 정보">
        <KeyValueTable
          rows={[
            [
              { label: '정책명', value: detail.name },
              { label: '역할', value: detail.role },
            ],
            [
              { label: '배포영역', value: detail.deployZone },
              { label: '대상 자원 유형', value: detail.resourceType },
            ],
            [
              { label: '기준', value: detail.criterion },
              { label: '알람 레벨', value: <AlarmLevelBadge level={detail.level} /> },
            ],
            [
              { label: '알림 방식', value: detail.notifyMethodsText },
              { label: '생성자', value: detail.creator },
            ],
            [
              { label: '생성 일시', value: detail.createdAtText },
              { label: '수정 일시', value: detail.updatedAtText },
            ],
            [{ label: '설명', value: detail.description }],
          ]}
        />
      </ContentCard>
      <ContentCard title="알람 정책 상세">
        <Tabs
          labels={['대상 자원', '전송 대상', '발생 이력']}
          components={[
            <div key="targets" className="pt-4">
              <PolicyTargetTable policyId={detail.id} withSearch />
            </div>,
            <div key="recipients" className="pt-4">
              <RecipientsTab policyId={detail.id} />
            </div>,
            <div key="history" className="pt-4">
              <AlarmHistoryPanel variant="policy" policyId={detail.id} />
            </div>,
          ]}
        />
      </ContentCard>
    </div>
  )
}
