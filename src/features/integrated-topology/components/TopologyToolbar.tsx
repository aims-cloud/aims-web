import { IconButton, Select, Switch } from '@innogrid/ui'
import type { DeployZone, LayerVisibility } from '../types/topology'

export interface DeployZoneOption {
  value: string
  label: string
}

interface TopologyToolbarProps {
  zones: DeployZone[]
  selectedZone: string | null
  onZoneChange: (name: string) => void
  zonesLoading: boolean
  zonesError: boolean
  visibility: LayerVisibility
  onVisibilityChange: (next: LayerVisibility) => void
  onRefresh: () => void
  isRefreshing: boolean
}

function toZoneOption(zone: DeployZone): DeployZoneOption {
  // TOPOLOGY-API-UI-DIFF-007: configured=false는 "연동 미설정"으로 해석해 옵션에 표기한다.
  return { value: zone.name, label: zone.configured ? zone.name : `${zone.name} (미설정)` }
}

/**
 * 툴바 (Figma 1:33889). 좌: 배포영역 Select, 우: 컴퓨트/네트워크 Switch + 새로고침.
 *
 * TOPOLOGY-API-UI-DIFF-001: Figma의 검색창(1:34566)은 렌더하지 않는다 — 검색은 백엔드 멀티 OpenStack
 *   확장 시 예정된 기능이며 클라이언트 검색 대체 기능도 만들지 않는다.
 * TOPOLOGY-API-UI-DIFF-002: Figma의 "별칭 표기" 토글(1:34510)은 렌더하지 않는다 — 메인 응답에 별칭 데이터가 없다.
 * TOPOLOGY-API-UI-DIFF-006: 배포영역 값은 name(API에 id 없음). GET /topology?deployZone 은 서버가 현재 무시한다고
 *   Swagger에 명시되어 있어 안내 문구를 함께 표시한다.
 * 토글은 로컬 표시 상태만 바꾸며 API 요청을 유발하지 않는다(FR-017).
 */
export default function TopologyToolbar({
  zones,
  selectedZone,
  onZoneChange,
  zonesLoading,
  zonesError,
  visibility,
  onVisibilityChange,
  onRefresh,
  isRefreshing,
}: TopologyToolbarProps) {
  const options = zones.map(toZoneOption)
  const selected = options.find((o) => o.value === selectedZone) ?? null
  const noZones = !zonesLoading && !zonesError && zones.length === 0

  return (
    <div data-testid="topology-toolbar" className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div data-testid="topology-deploy-zone-select">
          <Select<DeployZoneOption>
            label="배포영역"
            options={options}
            value={selected}
            onChange={(next) => {
              if (next !== null && next !== undefined) onZoneChange(next.value)
            }}
            customSize={{ width: 240 }}
            isLoading={zonesLoading}
            isError={zonesError}
            isDisabled={noZones || zonesError}
            placeholder={noZones ? '배포영역 없음' : '배포영역을 선택하세요.'}
          />
        </div>
        {zones.length > 0 && (
          <span className="text-[13px] text-gray-300">서버가 배포영역 선택을 아직 반영하지 않습니다.</span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2.5 text-[13px] text-gray-300" data-testid="topology-layer-switch-compute">
          컴퓨트
          <Switch
            checked={visibility.compute}
            onCheckedChange={(checked) => onVisibilityChange({ ...visibility, compute: checked })}
            aria-label="컴퓨트 레이어 표시"
          />
        </label>
        <span aria-hidden="true" className="h-7 w-px bg-gray-75" />
        <label className="flex items-center gap-2.5 text-[13px] text-gray-300" data-testid="topology-layer-switch-network">
          네트워크
          <Switch
            checked={visibility.network}
            onCheckedChange={(checked) => onVisibilityChange({ ...visibility, network: checked })}
            aria-label="네트워크 레이어 표시"
          />
        </label>
        <span aria-hidden="true" className="h-7 w-px bg-gray-75" />
        <span data-testid="topology-refresh">
          <IconButton icon="refresh" tooltip="새로고침" isLoading={isRefreshing} onClick={onRefresh} />
        </span>
      </div>
    </div>
  )
}
