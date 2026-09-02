import { Button, Tabs } from '@innogrid/ui'
import type { AlarmHistoryItemViewModel, AlarmPolicyViewModel } from '../types/alarm'
import AlarmHistoryPanel from './AlarmHistoryPanel'
import AlarmLevelBadge from './AlarmLevelBadge'
import KeyValueTable from './KeyValueTable'
import PolicyRecipientTable from './PolicyRecipientTable'
import PolicyTargetTable from './PolicyTargetTable'

interface PolicyBottomPanelProps {
  policy: AlarmPolicyViewModel
  /** 해당 정책으로 발생한 알람만 (패널이 policyName으로 사전 필터 — R-01d) */
  histories: AlarmHistoryItemViewModel[]
  onClickDetail: (policy: AlarmPolicyViewModel) => void
}

/**
 * 정책 1건 선택 시 나타나는 하단 패널 (Figma 10:32750 — 탭_small_세트 10:32751).
 * 탭_small = Tabs 기본 type 'primary'(작은 밑줄형 — TAB-LAYOUT-VARIANT).
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기"를 절대 배치로 얹는다(005 R-5 선례).
 */
export default function PolicyBottomPanel({ policy, histories, onClickDetail }: PolicyBottomPanelProps) {
  return (
    <div className="relative">
      <Tabs
        labels={['상세', '대상 자원', '전송 대상', '발생 이력']}
        components={[
          <div key="detail" className="pt-4">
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
          </div>,
          <div key="targets" className="pt-4">
            <PolicyTargetTable targets={policy.targets} />
          </div>,
          <div key="recipients" className="pt-4">
            <PolicyRecipientTable recipients={policy.recipients} />
          </div>,
          <div key="history" className="pt-4">
            <AlarmHistoryPanel items={histories} variant="policy" />
          </div>,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(policy)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
