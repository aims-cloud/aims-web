import { IconButton, Input } from '@innogrid/ui'
import { emptyIpRow } from '../model/physicalAssetFormMapper'
import { isIpRowInvalid } from '../model/physicalAssetValidation'
import type { IpDraftRow } from '../types/physicalAsset'
import { FieldLabel } from './PhysicalAssetFormSection'

interface IpAddressFieldsProps {
  rows: IpDraftRow[]
  onChange: (rows: IpDraftRow[]) => void
}

/**
 * IP 동적 행 (Figma 13:168088 — specs/020 FR-015).
 * key는 배열 index가 아닌 clientId를 사용한다. 최소 1행 유지 —
 * plus로 추가, minus로 제거(행 1개면 제거 버튼 미표시).
 * 한 필드만 입력된 행은 오류 상태(variant 'err')로 표시한다.
 */
export default function IpAddressFields({ rows, onChange }: IpAddressFieldsProps) {
  const patchRow = (clientId: string, partial: Partial<IpDraftRow>) => {
    onChange(rows.map((row) => (row.clientId === clientId ? { ...row, ...partial } : row)))
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-[1fr_1fr_32px] items-end gap-x-2.5">
        <FieldLabel>IP 유형</FieldLabel>
        <FieldLabel>IP 주소</FieldLabel>
        <span />
      </div>
      {rows.map((row, index) => {
        const invalid = isIpRowInvalid(row)
        return (
          <div key={row.clientId} className="grid grid-cols-[1fr_1fr_32px] items-center gap-x-2.5">
            <Input
              value={row.ipType}
              onChange={(e) => patchRow(row.clientId, { ipType: e.target.value })}
              placeholder="입력해주세요"
              customSize={{ width: '100%' }}
              variant={invalid ? 'err' : 'default'}
              aria-label={`IP 유형 ${index + 1}`}
            />
            <Input
              value={row.ipAddress}
              onChange={(e) => patchRow(row.clientId, { ipAddress: e.target.value })}
              placeholder="입력해주세요"
              customSize={{ width: '100%' }}
              variant={invalid ? 'err' : 'default'}
              aria-label={`IP 주소 ${index + 1}`}
            />
            {index === 0 ? (
              <IconButton
                icon="plus"
                tooltip="IP 행 추가"
                aria-label="IP 행 추가"
                onClick={() => onChange([...rows, emptyIpRow()])}
              />
            ) : (
              <IconButton
                icon="minus"
                tooltip="IP 행 제거"
                aria-label={`IP 행 ${index + 1} 제거`}
                onClick={() => onChange(rows.filter((item) => item.clientId !== row.clientId))}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
