import { Button, Tooltip } from '@innogrid/ui'
import {
  RACK_3D_HELP_BUTTON_TIP,
  RACK_3D_KIND_TIPS,
  RACK_3D_QUALITY_TIP,
} from '../../model/rack3dHelpContent'
import { MODEL_KIND_LABELS } from '../../model/rackPresentation'
import type { DeviceModelKind, QualityTier } from '../../types/rack3d'

interface Rack3dToolbarProps {
  tier: QualityTier
  detected: QualityTier
  manual: QualityTier | null
  onChangeTier: (tier: QualityTier | null) => void
  focused: boolean
  onResetView: () => void
  onClearFocus: () => void
  onBackTo2d: () => void
  onOpenHelp: () => void
  /** 유형 미매핑으로 대체 표현된 장비 수 — 데이터 상태라 도움말로 숨기지 않는다 */
  fallbackCount: number
  /** CC-BY 자산 저작자 표기(FR-041) — CC0 만 쓰면 빈 배열 */
  attributions: string[]
  /** 운영 정보 패널 접기/펼치기(Phase 3, ui-contract §12.1) */
  panelOpen: boolean
  onTogglePanel: () => void
}

const KINDS: DeviceModelKind[] = ['server', 'switch', 'storage', 'blank']

const KIND_SWATCH: Record<DeviceModelKind, string> = {
  server: 'bg-[#1dd1a2]',
  switch: 'bg-[#58bbf8]',
  storage: 'bg-[#d6a8ff]',
  blank: 'bg-gray-200',
}

/**
 * 3D 툴바 (specs/019 FR-034·035·037, 2026-09-22 2차). 한 줄만 차지한다 — 정적 설명(범용 모델·기본값·후면 안내)은
 * 도움말 버튼(Modal)과 칩 툴팁으로 이동했고, 현재 상태 판단에 필요한 정보(대체 표현 수·품질 단계·포커스)만 남긴다.
 * innogrid Button·Tooltip 사용. 도움말 버튼은 이름이 명확한 텍스트 버튼(IconButton 아이콘 union 에 help/info 가 없다).
 */
export default function Rack3dToolbar({
  tier, detected, manual, onChangeTier, focused, onResetView, onClearFocus, onBackTo2d, onOpenHelp, fallbackCount, attributions, panelOpen, onTogglePanel,
}: Rack3dToolbarProps) {
  return (
    <div role="toolbar" aria-label="3D 보기 도구" className="flex flex-wrap items-center gap-2 text-[12px] text-gray-600">
      <Button size="small" color="tertiary" onClick={onResetView}>시점 초기화</Button>
      {focused && <Button size="small" color="tertiary" onClick={onClearFocus}>전체 보기</Button>}
      <Button size="small" color="tertiary" onClick={onBackTo2d}>2D 로 보기</Button>

      <ul className="ml-2 flex items-center gap-3" aria-label="장비 유형 범례">
        {KINDS.map((k) => (
          <li key={k}>
            <Tooltip content={RACK_3D_KIND_TIPS[k]} side="bottom">
              <span className="flex cursor-default items-center gap-1.5" tabIndex={0}>
                <span aria-hidden className={`inline-block size-2.5 rounded-sm ${KIND_SWATCH[k]}`} />
                {MODEL_KIND_LABELS[k].replace('(범용 형상)', '').replace('(유형 미매핑)', '')}
              </span>
            </Tooltip>
          </li>
        ))}
      </ul>

      {fallbackCount > 0 && (
        <Tooltip content={`유형이 매핑되지 않은 장비 ${fallbackCount}개를 대체 패널로 표시하고 있습니다. 위치·크기는 데이터 그대로입니다.`} side="bottom">
          <span role="status" tabIndex={0} className="rounded-[4px] bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
            대체 표현 {fallbackCount}개
          </span>
        </Tooltip>
      )}
      {attributions.length > 0 && (
        <Tooltip content={`자산 출처: ${attributions.join(', ')}`} side="bottom">
          <span tabIndex={0} className="text-[11px] text-gray-400">출처</span>
        </Tooltip>
      )}

      <span className="ml-auto flex items-center gap-1">
        <Tooltip content={RACK_3D_QUALITY_TIP} side="bottom">
          <span className="cursor-default text-gray-500" tabIndex={0}>품질</span>
        </Tooltip>
        <Button size="small" color={tier === 'high' ? 'primary' : 'secondary'} onClick={() => onChangeTier('high')} aria-pressed={tier === 'high'}>High</Button>
        <Button size="small" color={tier === 'standard' ? 'primary' : 'secondary'} onClick={() => onChangeTier('standard')} aria-pressed={tier === 'standard'}>Standard</Button>
        {manual !== null && <Button size="small" color="tertiary" onClick={() => onChangeTier(null)}>자동</Button>}
        <span className="text-[11px] text-gray-400">{manual === null ? `자동: ${detected === 'high' ? 'High' : 'Standard'}` : '수동'}</span>
        <Tooltip content={RACK_3D_HELP_BUTTON_TIP} side="bottom">
          <Button size="small" color="tertiary" onClick={onOpenHelp} aria-haspopup="dialog">도움말</Button>
        </Tooltip>
        <Button size="small" color="tertiary" onClick={onTogglePanel} aria-pressed={panelOpen} aria-controls="rack-operations-panel">
          {panelOpen ? '운영 정보 접기' : '운영 정보 펼치기'}
        </Button>
      </span>
    </div>
  )
}
