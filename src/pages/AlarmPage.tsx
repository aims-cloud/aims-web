import { useNavigate } from 'react-router-dom'
import { Tabs } from '@innogrid/ui'
import AlarmHistoryPanel from '../features/alarm/components/AlarmHistoryPanel'
import AlarmPolicyPanel from '../features/alarm/components/AlarmPolicyPanel'
import { ALARM_HISTORY } from '../features/alarm/model/fixtures'

/**
 * 관측 > 알람 페이지 (Figma 10:22537·10:31004, specs/010-alarm-management).
 * 발생 이력↔정책 전환은 페이지 내 상태(Clarifications C — URL 불변),
 * breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더한다.
 * Tabs type: 탭_large_세트 = 'secondary'(큰 테두리형 — TAB-LAYOUT-VARIANT).
 */
export default function AlarmPage() {
  const navigate = useNavigate()

  return (
    <div className="flex h-full flex-col px-6 pb-6">
      <Tabs
        type="secondary"
        labels={['발생 이력', '정책']}
        components={[
          <div key="history" className="pt-6">
            <AlarmHistoryPanel items={ALARM_HISTORY} />
          </div>,
          <div key="policy" className="pt-6">
            <AlarmPolicyPanel
              onNavigateCreate={() => navigate('/observability/alarm/policy/create')}
              onNavigateEdit={(policyId) => navigate(`/observability/alarm/policy/${policyId}/edit`)}
              onNavigateClone={(policyId) => navigate(`/observability/alarm/policy/${policyId}/clone`)}
              onNavigateDetail={(policyId) => navigate(`/observability/alarm/policy/${policyId}`)}
            />
          </div>,
        ]}
      />
    </div>
  )
}
