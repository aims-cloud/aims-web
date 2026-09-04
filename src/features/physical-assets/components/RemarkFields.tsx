import { IconButton, Input } from '@innogrid/ui'
import { emptyRemarkRow } from '../model/physicalAssetFormMapper'
import type { RemarkDraftRow } from '../types/physicalAsset'
import { FieldLabel } from './PhysicalAssetFormSection'

interface RemarkFieldsProps {
  rows: RemarkDraftRow[]
  onChange: (rows: RemarkDraftRow[]) => void
}

/**
 * 비고 동적 행 (Figma 13:168088 — specs/020 FR-015).
 * IP 행과 같은 plus/minus 패턴 — 최소 1행 유지, key는 clientId.
 * 완전히 비어 있는 행은 저장 시 mapper가 제외한다.
 */
export default function RemarkFields({ rows, onChange }: RemarkFieldsProps) {
  const patchRow = (clientId: string, partial: Partial<RemarkDraftRow>) => {
    onChange(rows.map((row) => (row.clientId === clientId ? { ...row, ...partial } : row)))
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-[1fr_1fr_32px] items-end gap-x-2.5">
        <FieldLabel>항목</FieldLabel>
        <FieldLabel>값</FieldLabel>
        <span />
      </div>
      {rows.map((row, index) => (
        <div key={row.clientId} className="grid grid-cols-[1fr_1fr_32px] items-center gap-x-2.5">
          <Input
            value={row.item}
            onChange={(e) => patchRow(row.clientId, { item: e.target.value })}
            placeholder="입력해주세요"
            customSize={{ width: '100%' }}
            aria-label={`비고 항목 ${index + 1}`}
          />
          <Input
            value={row.value}
            onChange={(e) => patchRow(row.clientId, { value: e.target.value })}
            placeholder="입력해주세요"
            customSize={{ width: '100%' }}
            aria-label={`비고 값 ${index + 1}`}
          />
          {index === 0 ? (
            <IconButton
              icon="plus"
              tooltip="비고 행 추가"
              aria-label="비고 행 추가"
              onClick={() => onChange([...rows, emptyRemarkRow()])}
            />
          ) : (
            <IconButton
              icon="minus"
              tooltip="비고 행 제거"
              aria-label={`비고 행 ${index + 1} 제거`}
              onClick={() => onChange(rows.filter((item) => item.clientId !== row.clientId))}
            />
          )}
        </div>
      ))}
    </div>
  )
}
