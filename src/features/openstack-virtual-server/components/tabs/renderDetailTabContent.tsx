import type { ReactNode } from 'react'
import type { OsDetailPanelData, OsDetailTabId } from '../../types/openstackServer'
import OpenstackServerDetailSheet from '../OpenstackServerDetailSheet'
import ActionLogTab from './ActionLogTab'
import AlarmTab from './AlarmTab'
import ConsoleTab from './ConsoleTab'
import HistoryTab from './HistoryTab'
import LogTab from './LogTab'
import PartitionTab from './PartitionTab'
import TagTab from './TagTab'
import VolumeTab from './VolumeTab'

/**
 * 탭 ID → 콘텐츠 (목록 하단 패널·상세 페이지 공용, specs/028 ui-contract §3).
 * key={serverId}로 서버 전환 시 탭 내부 상태(검색어·정렬·페이지·체크)를 초기화한다(FR-022, plan D-3).
 * 'detail'은 목록 패널에서만 탭으로 쓰이고 상세 페이지는 카드로 올리므로 DETAIL_PAGE_TABS에 없다.
 */
export function renderDetailTabContent(tabId: OsDetailTabId, data: OsDetailPanelData): ReactNode {
  const key = `${tabId}-${data.server.id}`
  switch (tabId) {
    case 'detail':
      return (
        <div key={key} className="pt-2">
          <OpenstackServerDetailSheet server={data.server} />
        </div>
      )
    case 'volume':
      return <VolumeTab key={key} volumes={data.volumes} />
    case 'partition':
      return <PartitionTab key={key} partitions={data.partitions} />
    case 'log':
      return <LogTab key={key} />
    case 'actionLog':
      return <ActionLogTab key={key} logs={data.actionLogs} />
    case 'alarm':
      return <AlarmTab key={key} policies={data.alarmPolicies} />
    case 'tag':
      return <TagTab key={key} tags={data.tags} />
    case 'history':
      return <HistoryTab key={key} histories={data.histories} />
    case 'console':
      return <ConsoleTab key={key} />
  }
}
