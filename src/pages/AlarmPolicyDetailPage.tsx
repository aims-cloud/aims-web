import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { Tabs } from '@innogrid/ui'
import AlarmHistoryPanel from '../features/alarm/components/AlarmHistoryPanel'
import AlarmLevelBadge from '../features/alarm/components/AlarmLevelBadge'
import KeyValueTable from '../features/alarm/components/KeyValueTable'
import PolicyRecipientTable from '../features/alarm/components/PolicyRecipientTable'
import PolicyTargetTable from '../features/alarm/components/PolicyTargetTable'
import { ALARM_HISTORY, ALARM_POLICIES } from '../features/alarm/model/fixtures'

/** 컨텐츠_헤더 카드 (Figma 10:37228 — 44px 헤더 + 본문) */
function ContentCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-md border border-gray-75 bg-white">
      <div className="flex h-11 items-center border-b border-gray-50 px-4 text-sm font-semibold text-gray-900">
        {title}
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

/**
 * 알람 정책 상세 페이지 (Figma 10:35625, 별도 라우트 — Clarifications C).
 * 상세 정보 카드(KV 6행) + 알람 정책 상세 카드(대상 자원/전송 대상/발생 이력 탭).
 * breadcrumb·타이틀은 라우트 handle이 담당한다.
 */
export default function AlarmPolicyDetailPage() {
  const { policyId } = useParams()
  const policy = ALARM_POLICIES.find((item) => item.id === policyId) ?? null

  if (policy === null) {
    return (
      <div className="px-6 pb-6 text-[13px] font-medium text-gray-600">
        존재하지 않는 알람 정책입니다. 알람 페이지의 정책 목록에서 다시 선택해주세요.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 px-6 pb-6">
      <ContentCard title="상세 정보">
        <KeyValueTable
          rows={[
            [
              { label: '정책명', value: policy.name },
              { label: '역할', value: policy.role },
            ],
            [
              { label: '배포영역', value: policy.deployZone },
              { label: '대상 자원 유형', value: policy.resourceType },
            ],
            [
              { label: '기준', value: policy.criterion },
              { label: '알람 레벨', value: <AlarmLevelBadge level={policy.level} /> },
            ],
            [
              { label: '알림 방식', value: policy.notifyMethodsText },
              { label: '생성자', value: policy.creator },
            ],
            [
              { label: '생성 일시', value: policy.createdAtText },
              { label: '수정 일시', value: policy.updatedAtText },
            ],
            [{ label: '설명', value: policy.description }],
          ]}
        />
      </ContentCard>
      <ContentCard title="알람 정책 상세">
        <Tabs
          labels={['대상 자원', '전송 대상', '발생 이력']}
          components={[
            <div key="targets" className="pt-4">
              <PolicyTargetTable targets={policy.targets} paginated />
            </div>,
            <div key="recipients" className="pt-4">
              <PolicyRecipientTable recipients={policy.recipients} />
            </div>,
            <div key="history" className="pt-4">
              <AlarmHistoryPanel
                items={ALARM_HISTORY.filter((item) => item.policyName === policy.name)}
                variant="policy"
              />
            </div>,
          ]}
        />
      </ContentCard>
    </div>
  )
}
