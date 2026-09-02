import { Badge, type BadgeProps } from '@innogrid/ui'
import type {
  CollectOverviewViewModel,
  GpuCollectHealth,
  GpuCollectStatusViewModel,
  PanelScope,
} from '../types/explorer'
import healthCheck from '../assets/health-check.svg'
import metricUncollected from '../assets/metric-uncollected.svg'
import PanelSection from './PanelSection'
import SidePanel from './SidePanel'

/** 단일 변형 수집 상태 칩 색 — health 기반(성공=초록·실패=빨강·NO DATA=회색) */
const CHIP_COLORS: Record<GpuCollectHealth, BadgeProps['color']> = {
  healthy: 'important',
  failed: 'error',
  'no-data': 'neutral',
}

/** 수집 상태 점 3색 (Figma 10:81578 — Failed 빨강·Healthy 초록·NO DATA 회색) */
const HEALTH_STYLES: Record<GpuCollectHealth, { label: string; dotClass: string; textClass: string }> = {
  healthy: { label: 'Healthy', dotClass: 'bg-status-good', textClass: 'text-status-good' },
  failed: { label: 'Failed', dotClass: 'bg-red-500', textClass: 'text-red-500' },
  'no-data': { label: 'NO DATA', dotClass: 'bg-gray-200', textClass: 'text-gray-200' },
}

/** 2열 Key-Value 표 행 (패널 상단 요약·GPU 정보 — Figma 표 구조) */
function InfoGrid({ rows }: { rows: { label: string; value: React.ReactNode }[][] }) {
  return (
    <div className="w-full border-y border-gray-100">
      {rows.map((pair, rowIndex) => (
        <div key={rowIndex} className="flex w-full border-b border-gray-50 last:border-b-0">
          {pair.map((cell) => (
            <div key={cell.label} className="flex min-w-0 flex-1 items-center">
              <div className="flex h-[42px] w-[120px] shrink-0 items-center bg-gray-10 px-3.5 text-[13px] font-semibold text-gray-900">
                {cell.label}
              </div>
              <div className="flex h-[42px] min-w-0 flex-1 items-center px-3.5 text-[13px] font-medium text-gray-600">
                {cell.value}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

interface CollectStatusPanelProps {
  scope: PanelScope
  overview: CollectOverviewViewModel
  statuses: GpuCollectStatusViewModel[]
  onClose: () => void
}

/**
 * 수집 상태 사이드패널 (FR-013·014).
 * category: 요약 표 + GPU별 수집 상태 카드 (Figma 10:81578)
 * instance: 해당 GPU 정보 표 + 수집 지표 상세 체크리스트 (Figma 10:81986)
 */
export default function CollectStatusPanel({ scope, overview, statuses, onClose }: CollectStatusPanelProps) {
  if (scope.type === 'instance') {
    const status = statuses.find((entry) => entry.gpuId === scope.gpuId) ?? statuses[0]
    return (
      <SidePanel title="수집 상태" onClose={onClose}>
        <InfoGrid
          rows={[
            [
              { label: 'GPU 이름', value: status.gpuName },
              { label: 'GPU 모델', value: status.model },
            ],
            [
              { label: '수집 상태', value: <Badge color={CHIP_COLORS[status.health]}>{status.statusChipLabel}</Badge> },
              { label: '최근 수집 시각', value: status.lastCollectedText },
            ],
            [
              { label: '수집 주기', value: overview.intervalText },
              {
                label: '수집 지표 수',
                value: status.collectedCount === null ? '-' : `${status.collectedCount} / ${status.totalCount}`,
              },
            ],
          ]}
        />
        <PanelSection title="수집 지표 상세">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-md border border-gray-75 p-5">
            {status.metrics.map((metric) => (
              <div key={metric.name} className="flex items-center gap-2">
                {/* 미수집은 Figma 원본 빨강 X 원 아이콘(10:81986) */}
                <img src={metric.collected ? healthCheck : metricUncollected} alt="" className="size-4" />
                <span className="text-[13px] font-medium text-gray-600">{metric.name}</span>
              </div>
            ))}
          </div>
        </PanelSection>
      </SidePanel>
    )
  }

  return (
    <SidePanel title="수집 상태" onClose={onClose}>
      <InfoGrid
        rows={[
          [
            { label: '수집 대상 GPU 수', value: overview.targetGpuCount },
            { label: '정상 수집 GPU 수', value: overview.healthyGpuCount },
          ],
          [
            { label: '오류 GPU 수', value: overview.failedGpuCount },
            { label: '최근 수집 시각', value: overview.lastCollectedAt },
          ],
          [
            { label: '수집 주기', value: overview.intervalText },
            { label: '', value: '' },
          ],
        ]}
      />
      <PanelSection title="GPU별 수집 상태">
        <div className="flex flex-col gap-3">
          {statuses.map((status, index) => {
            const style = HEALTH_STYLES[status.health]
            return (
              <div key={`${status.gpuId}-${index}`} className="flex flex-col gap-3 rounded-md border border-gray-75 p-4">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold text-gray-900">{status.gpuName}</span>
                  <span className="h-3 w-px bg-gray-50" />
                  <span className="text-[13px] font-medium text-gray-300">{status.model}</span>
                </div>
                <div className="flex gap-3">
                  <div className="flex min-w-0 flex-1 flex-col justify-between rounded-md border border-gray-75 p-3.5">
                    <span className="text-[13px] font-medium text-gray-600">수집 상태</span>
                    <div className="flex items-center justify-end gap-1.5 pt-3">
                      <span className={`size-2 rounded-full ${style.dotClass}`} />
                      <span className={`text-[14px] font-semibold ${style.textClass}`}>{style.label}</span>
                    </div>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between rounded-md border border-gray-75 p-3.5">
                    <span className="text-[13px] font-medium text-gray-600">마지막 수집</span>
                    <span className="pt-3 text-right text-[14px] font-semibold text-gray-900">
                      {status.lastCollectedText}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between rounded-md border border-gray-75 p-3.5">
                    <span className="text-[13px] font-medium text-gray-600">수집 지표 수</span>
                    <span className="pt-3 text-right text-[14px] font-semibold text-gray-900">
                      {status.collectedCount === null ? '-' : `${status.collectedCount} / ${status.totalCount}`}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </PanelSection>
    </SidePanel>
  )
}
