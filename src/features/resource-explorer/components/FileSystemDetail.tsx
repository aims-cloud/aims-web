import { Badge, Tabs } from '@innogrid/ui'
import type { FileSystemDetailViewModel } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import iconFree from '../assets/card-fs-free.svg'
import iconGrowth from '../assets/card-utilization.svg'
import iconInode from '../assets/card-fs-inode.svg'
import iconSize from '../assets/card-fs-size.svg'
import iconPie from '../assets/card-pie.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'

/** 개요 탭 — 카드 6종 + File system 정보 (Figma 10:45849) */
function OverviewTab({ detail }: FileSystemDetailProps) {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconSize} alt="" className="size-5" />} label="Total (GB)" value={`${detail.totalGb} GB`} />
        <MetricCard icon={<img src={iconPie} alt="" className="size-5" />} label="Used (%)" value={`${detail.usedPercent} %`} />
        <MetricCard icon={<img src={iconPie} alt="" className="size-5" />} label="Used (GB)" value={`${detail.usedGb} GB`} />
      </div>
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconFree} alt="" className="size-5" />} label="Free (GB)" value={`${detail.freeGb} GB`} />
        <MetricCard
          icon={<img src={iconGrowth} alt="" className="size-5" />}
          label="Growth (24시간 증감)"
          value={detail.growth24h}
        />
        <MetricCard
          icon={<img src={iconInode} alt="" className="size-5" />}
          label="Inode Usage (%)"
          value={`${detail.inodePercent} %`}
        />
      </div>
      <SectionCard title="File system 정보">
        <div className="p-5">
          <KeyValueTable
            items={[
              { label: '마운트 경로', value: detail.info.mountPath },
              { label: '종류', value: detail.info.fsType },
              // 수집 상태 "정상" 초록 칩 (Figma 10:45849)
              { label: '수집 상태', value: <Badge color="important">{detail.info.collectStatus}</Badge> },
              { label: '마지막 수집', value: detail.info.lastCollectedAt },
            ]}
          />
        </div>
      </SectionCard>
    </div>
  )
}

interface FileSystemDetailProps {
  detail: FileSystemDetailViewModel
}

/** 개별 File system 화면 (Figma 10:45849) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태 */
export default function FileSystemDetail({ detail }: FileSystemDetailProps) {
  return (
    <Tabs
      labels={['개요', '모니터링']}
      components={[<OverviewTab key="overview" detail={detail} />, <EmptyTabContent key="monitoring" />]}
    />
  )
}
