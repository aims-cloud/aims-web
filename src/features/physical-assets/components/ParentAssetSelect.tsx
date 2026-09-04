import { useMemo } from 'react'
import { Select } from '@innogrid/ui'
import { descendantIds } from '../model/physicalAssetValidation'
import type { PhysicalAsset } from '../types/physicalAsset'

interface ParentAssetOption {
  value: string
  asset: PhysicalAsset
}

interface ParentAssetSelectProps {
  assets: PhysicalAsset[]
  /** 편집 대상 id — 자기 자신과 하위 자산을 후보에서 제외한다(FR-014 순환 방지) */
  editingAssetId: string | null
  value: string | null
  onChange: (parentId: string | null) => void
}

/**
 * 상위자산 Select (Figma 13:168088 — specs/020 FR-014).
 * 옵션은 2줄 custom label — react-select formatOptionLabel(설치 Select
 * passthrough — repo 첫 사용, research R-3c): 1줄 자산명, 2줄 시스템·업무명·
 * 호스트명·서버명.
 */
export default function ParentAssetSelect({
  assets,
  editingAssetId,
  value,
  onChange,
}: ParentAssetSelectProps) {
  const options = useMemo<ParentAssetOption[]>(() => {
    const excluded =
      editingAssetId === null
        ? new Set<string>()
        : new Set([editingAssetId, ...descendantIds(assets, editingAssetId)])
    return assets
      .filter((asset) => !excluded.has(asset.id))
      .map((asset) => ({ value: asset.id, asset }))
  }, [assets, editingAssetId])

  return (
    <Select<ParentAssetOption>
      options={options}
      value={options.find((option) => option.value === value) ?? null}
      onChange={(next) => onChange(next?.value ?? null)}
      placeholder="선택해주세요."
      customSize={{ width: '100%' }}
      isClearable
      formatOptionLabel={(option) => (
        <div className="flex flex-col gap-0.5 py-0.5">
          <span className="text-[13px] font-semibold text-gray-900">{option.asset.name}</span>
          <span className="text-xs font-medium text-gray-400">
            시스템: {option.asset.business.system} 업무명: {option.asset.business.businessName}{' '}
            호스트명: {option.asset.business.hostName} 서버명: {option.asset.business.serverName}
          </span>
        </div>
      )}
    />
  )
}
