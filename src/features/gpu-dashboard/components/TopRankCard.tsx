import { useState } from 'react'
import { IconButton } from '@innogrid/ui'
import type { TopRankCardData } from '../types/dashboard'
import TopRankChart from './TopRankChart'
import TopRankList from './TopRankList'

/**
 * Top5 카드 골격 + 리스트/차트 보기 전환 (Figma 1:18090 리스트 / 1:19119 차트).
 * 카드 컴포넌트가 디자인 시스템에 없어 골격은 직접 구현하고(research R-005),
 * 전환 아이콘은 IconButton(list/graph)을 사용한다. IconButton은 className을
 * 받지 않으므로 활성 배경은 래퍼 span으로 표현한다.
 */
type ViewMode = 'list' | 'chart'

interface TopRankCardProps {
  data: TopRankCardData
}

export default function TopRankCard({ data }: TopRankCardProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('list')

  return (
    <div className="flex flex-col rounded-md border border-gray-75 bg-white">
      <div className="flex h-[52px] shrink-0 items-center justify-between pl-4 pr-2.5">
        <p className="text-[14px] font-semibold text-gray-900">{data.title}</p>
        <div className="flex items-center rounded-[4px] bg-gray-25">
          <span className={viewMode === 'list' ? 'rounded-[4px] bg-white' : ''}>
            <IconButton icon="list" tooltip="리스트 보기" onClick={() => setViewMode('list')} />
          </span>
          <span className={viewMode === 'chart' ? 'rounded-[4px] bg-white' : ''}>
            <IconButton icon="graph" tooltip="차트 보기" onClick={() => setViewMode('chart')} />
          </span>
        </div>
      </div>
      {viewMode === 'list' ? <TopRankList items={data.items} /> : <TopRankChart data={data} />}
    </div>
  )
}
