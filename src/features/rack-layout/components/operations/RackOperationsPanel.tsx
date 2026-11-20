import { useMemo } from 'react'
import { Button, IconButton } from '@innogrid/ui'
import { formatHistoryDateTime } from '../../../../shared/api/historyMapper'
import type { RackLayoutsResult } from '../../hooks/useRackLayoutQueries'
import {
  useCachedHealthAggregate,
  useDeviceHealthSection,
  useElapsedNow,
  useRackHealthReadings,
} from '../../hooks/useRackOperations'
import { rackLayoutErrorMessage } from '../../api/rackLayoutQueries'
import { aggregateCapacity, summarizeComposition, summarizeRackCapacity } from '../../model/rackOperationsSummary'
import type { RackDevice, RackLayout, RackSummary } from '../../types/rackLayout'
import type { SelectedTarget } from '../../types/rackOperations'
import RackKeyValueTable, { type RackKeyValuePair } from '../RackKeyValueTable'
import ActiveAlarmList from './ActiveAlarmList'
import { AggregateCapacitySection, RackCapacitySection } from './CapacitySummary'
import CompositionSummary from './CompositionSummary'
import FreshnessLine from './FreshnessLine'
import { CachedHealthSection, RackHealthSection } from './HealthSummary'
import OpsSectionFrame from './OpsSectionFrame'
import { AggregatePowerSection, DevicePowerSection, RackPowerSection } from './PowerSummary'
import SensorReadingList from './SensorReadingList'

export interface RackOperationsPanelProps {
  racks: RackSummary[]
  layouts: RackLayoutsResult
  selected: SelectedTarget
  onStepUp: () => void
  onOpenHardware: (rack: RackSummary, device: RackDevice) => void
  /** 선택 대상의 상태 키만 재조회(FR-066) */
  onRefresh: () => void
}

/**
 * 운영 정보 패널 (specs/019 US10, FR-051~068, ui-contract §12). R3F 트리 밖의 일반 DOM — three 를 import 하지 않는다.
 * 단계 3종(선택 없음/랙/장비)을 `selected` 로 분기하며, 데이터는 2D 와 같은 `layouts` 와 선택 대상 한정 운영 조회뿐이다.
 * RACK-LAYOUT-API-UI-DIFF-036: 선택 없음 단계는 레이아웃 파생값 + 캐시 합산만(선제 조회 0).
 */
export default function RackOperationsPanel({ racks, layouts, selected, onStepUp, onOpenHardware, onRefresh }: RackOperationsPanelProps) {
  const now = useElapsedNow()
  const rack = selected.kind === 'none' ? null : (racks.find((r) => r.id === selected.rackId) ?? null)
  const layout = rack === null ? null : (layouts.layoutByRackId.get(rack.id) ?? null)
  const device = selected.kind === 'device' && layout !== null ? (layout.devices.find((d) => d.unitId === selected.unitId) ?? null) : null

  const title =
    selected.kind === 'none'
      ? `전체 요약 (랙 ${racks.length}개)`
      : selected.kind === 'rack'
        ? (rack?.name ?? '랙')
        : device === null
          ? (rack?.name ?? '장비')
          : `${device.name === '' ? '(이름 없음)' : device.name} · U${device.startUnit}${device.unitSize > 1 ? `~U${device.startUnit + device.unitSize - 1}` : ''}`

  return (
    <aside id="rack-operations-panel" role="complementary" aria-label="운영 정보" className="flex h-full w-[360px] shrink-0 flex-col rounded-md border border-gray-75 bg-white">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-gray-75 px-4 py-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[11px] font-medium text-gray-400">
            {selected.kind === 'none' ? '선택 없음' : selected.kind === 'rack' ? '랙 선택' : '장비 선택'}
          </p>
          <h2 className="truncate text-[14px] font-semibold text-gray-900" title={title}>{title}</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {selected.kind !== 'none' && (
            <Button size="small" color="tertiary" onClick={onStepUp}>뒤로</Button>
          )}
          {selected.kind !== 'none' && <IconButton icon="refresh" tooltip="선택 대상 상태 새로고침" onClick={onRefresh} />}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        {selected.kind === 'none' && <AggregateOverview racks={racks} layouts={layouts} />}
        {selected.kind === 'rack' && rack !== null && (
          <RackOverview rack={rack} layout={layout} layouts={layouts} />
        )}
        {selected.kind === 'device' && rack !== null && (
          <DeviceOverview rack={rack} layout={layout} layouts={layouts} device={device} now={now} onOpenHardware={onOpenHardware} />
        )}
        {selected.kind === 'none' && (
          <p className="py-3 text-[12px] text-gray-400">3D 화면에서 랙 또는 장비를 선택하면 상세 운영 정보를 조회합니다.</p>
        )}
      </div>
    </aside>
  )
}

// ── 단계 뷰 ─────────────────────────────────────────────────────

function AggregateOverview({ racks, layouts }: { racks: RackSummary[]; layouts: RackLayoutsResult }) {
  const loaded = useMemo(
    () => racks.map((r) => layouts.layoutByRackId.get(r.id)).filter((l): l is RackLayout => l !== undefined),
    [racks, layouts.layoutByRackId],
  )
  const aggregate = useMemo(() => aggregateCapacity(loaded.map(summarizeRackCapacity)), [loaded])
  const composition = useMemo(() => summarizeComposition(loaded), [loaded])
  const cached = useCachedHealthAggregate(racks, layouts.layoutByRackId)
  const pendingLayouts = racks.length - loaded.length
  return (
    <>
      {pendingLayouts > 0 && (
        <p role="status" className="py-2 text-[12px] text-gray-500">레이아웃 조회 중인 랙 {pendingLayouts}개는 합계에 포함되지 않았습니다.</p>
      )}
      <AggregateCapacitySection aggregate={aggregate} />
      <CompositionSummary composition={composition} />
      <CachedHealthSection counts={cached.counts} queriedRackCount={cached.queriedRackCount} rackCount={cached.rackCount} />
      <AggregatePowerSection aggregate={aggregate} />
    </>
  )
}

/** 레이아웃 로딩·오류는 2D 와 같은 상태를 보여 주고(US10 Edge), 이후 섹션 조회를 시작하지 않는다. */
function LayoutStateNotice({ rackId, layouts }: { rackId: number; layouts: RackLayoutsResult }) {
  const state = layouts.stateByRackId.get(rackId) ?? 'idle'
  const error = layouts.errorByRackId.get(rackId)
  return (
    <OpsSectionFrame
      id="ops-layout"
      title="랙 레이아웃"
      status={state === 'error' ? 'error' : 'loading'}
      errorMessage={error === undefined ? null : rackLayoutErrorMessage(error)}
      onRetry={() => layouts.retry(rackId)}
    />
  )
}

function RackOverview({ rack, layout, layouts }: { rack: RackSummary; layout: RackLayout | null; layouts: RackLayoutsResult }) {
  const health = useRackHealthReadings(layout, layout !== null)
  const capacity = useMemo(() => (layout === null ? null : summarizeRackCapacity(layout)), [layout])
  const composition = useMemo(() => (layout === null ? null : summarizeComposition([layout])), [layout])
  const failedCount = health.readings.filter((r) => r.unavailableReason === 'fetch-failed' || r.unavailableReason === 'contract-error').length
  const rows: RackKeyValuePair[][] = [
    [{ label: '분류', value: rack.category === '' ? '-' : rack.category }],
    [{ label: '장소', value: rack.location === '' ? '-' : rack.location }],
    [{ label: '층', value: rack.floorNo === '' ? '-' : rack.floorNo }],
    [{ label: '구역', value: rack.zoneName === '' ? '-' : rack.zoneName }],
    [{ label: '열', value: rack.rowNo === '' ? '-' : rack.rowNo }],
    [{ label: '위치', value: rack.positionNo === '' ? '-' : rack.positionNo }],
  ]
  return (
    <>
      <OpsSectionFrame id="ops-rack" title="랙 정보" status="success">
        <RackKeyValueTable rows={rows} />
      </OpsSectionFrame>
      {layout === null || capacity === null || composition === null ? (
        <LayoutStateNotice rackId={rack.id} layouts={layouts} />
      ) : (
        <>
          <RackCapacitySection capacity={capacity} />
          <CompositionSummary composition={composition} />
          <RackHealthSection counts={health.counts} queried={health.queried} settled={health.settled} failedCount={failedCount} onRetryFailed={health.retryFailed} />
          {health.lastSuccessAt !== null && (
            <p className="text-[11px] text-gray-400">상태 마지막 갱신 {formatHistoryDateTime(health.lastSuccessAt.toISOString())}</p>
          )}
          <RackPowerSection capacity={capacity} />
          <SensorReadingList reason="not-provided" />
          <ActiveAlarmList reason="not-linked" />
        </>
      )}
    </>
  )
}

function DeviceOverview({
  rack, layout, layouts, device, now, onOpenHardware,
}: { rack: RackSummary; layout: RackLayout | null; layouts: RackLayoutsResult; device: RackDevice | null; now: Date; onOpenHardware: (rack: RackSummary, device: RackDevice) => void }) {
  const section = useDeviceHealthSection(rack.id, device)
  if (layout === null) return <LayoutStateNotice rackId={rack.id} layouts={layouts} />
  if (device === null) {
    return (
      <p role="status" className="py-3 text-[12px] text-gray-500">선택한 장비가 현재 레이아웃에 없습니다. 뒤로 가서 다시 선택하세요.</p>
    )
  }
  const reading = section.data
  const rows: RackKeyValuePair[][] = [
    [{ label: '장비명', value: device.name === '' ? '-' : device.name }],
    [{ label: '유형', value: device.type === '' ? '-' : device.type }],
    [{ label: 'U 범위', value: device.unitSize > 1 ? `U${device.startUnit}~U${device.startUnit + device.unitSize - 1}` : `U${device.startUnit}` }],
    [{ label: 'BMC 연동', value: device.bmcEndpointId === null ? '미연동' : '연동' }],
  ]
  return (
    <>
      <OpsSectionFrame id="ops-device" title="장비 정보" status="success" summary={<Button size="small" color="secondary" aria-haspopup="dialog" onClick={() => onOpenHardware(rack, device)}>하드웨어 상세</Button>}>
        <RackKeyValueTable rows={rows} />
      </OpsSectionFrame>

      <OpsSectionFrame
        id="ops-health"
        title="상태"
        status={section.status}
        errorMessage={section.errorMessage}
        unavailableReason={section.status === 'unavailable' ? section.unavailableReason : null}
        hasPreviousData={reading !== null}
        onRetry={section.retry}
      >
        {reading !== null && (
          <div className="flex flex-col gap-1.5">
            {/* <HealthBadge health={reading.health} rawHealth={reading.rawHealth} reason={reading.unavailableReason} /> */}
            {/* <RackKeyValueTable rows={[[{ label: '전원 상태', value: reading.powerState ?? '-' }]]} /> */}
            <FreshnessLine freshness={reading.freshness} collectedAt={reading.collectedAt} now={now} />
          </div>
        )}
      </OpsSectionFrame>

      <DevicePowerSection />
      <SensorReadingList reason="not-linked" />
      <ActiveAlarmList reason="not-linked" />
    </>
  )
}
