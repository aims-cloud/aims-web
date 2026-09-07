import { useMemo, useState } from 'react'
import { Button, IconButton, Modal, NumberField, Select } from '@innogrid/ui'
import {
  draftFromSeed,
  edgeFromDraft,
  emptyEndpointRow,
  validateEdgeDraft,
  type EdgeFormDraft,
  type EndpointRowDraft,
} from '../model/edgeForm'
import {
  ARROW_OPTIONS,
  LINE_TYPE_OPTIONS,
  SHAPE_OPTIONS,
  type LabeledOption,
} from '../model/virtualServerGroupPresentation'
import type { EdgeArrow, EdgeLineType, EdgeShape, NetworkMapEdge } from '../types/virtualServerGroup'
import ColorSwatchPicker from './ColorSwatchPicker'

interface FieldLabelProps {
  children: string
  required?: boolean
}

function FieldLabel({ children, required = false }: FieldLabelProps) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

function SectionTitle({ children }: { children: string }) {
  return <p className="text-sm font-semibold text-gray-900">• {children}</p>
}

interface IpOption {
  value: string
  label: string
}

interface EdgeInfoModalProps {
  edge: NetworkMapEdge
  sourceName: string
  targetName: string
  sourceIps: string[]
  targetIps: string[]
  /** 검증 통과 간선 — 맵 draft에만 반영된다(FR-054) */
  onSubmit: (edge: NetworkMapEdge) => void
  onClose: () => void
}

/**
 * 연결 정보 수정 모달 (Figma 15:183364 — 720px, Edge 정보 5필드 + 가상서버 간 연결 행 반복).
 * 기본 상태와 반복 행 추가 상태를 하나의 컴포넌트로 구현한다(US5). repository·맵 draft를 모른다.
 */
export default function EdgeInfoModal({
  edge,
  sourceName,
  targetName,
  sourceIps,
  targetIps,
  onSubmit,
  onClose,
}: EdgeInfoModalProps) {
  const [draft, setDraft] = useState<EdgeFormDraft>(() => draftFromSeed(edge))
  const validation = useMemo(
    () => validateEdgeDraft(draft, sourceIps, targetIps),
    [draft, sourceIps, targetIps],
  )

  const sourceIpOptions: IpOption[] = sourceIps.map((ip) => ({ value: ip, label: ip }))
  const targetIpOptions: IpOption[] = targetIps.map((ip) => ({ value: ip, label: ip }))

  const findOption = <T extends string>(options: LabeledOption<T>[], value: T | '') =>
    options.find((option) => option.value === value) ?? null

  const updateRow = (index: number, patch: Partial<EndpointRowDraft>) => {
    setDraft((prev) => ({
      ...prev,
      endpoints: prev.endpoints.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }))
  }

  const addRow = () => setDraft((prev) => ({ ...prev, endpoints: [...prev.endpoints, emptyEndpointRow()] }))
  const removeRow = (index: number) =>
    setDraft((prev) => ({ ...prev, endpoints: prev.endpoints.filter((_, i) => i !== index) }))

  return (
    <Modal
      isOpen
      title="연결 정보 수정"
      size={{ width: 720 }}
      onRequestClose={onClose}
      action={() => onSubmit(edgeFromDraft(edge, draft))}
      buttonTitle="저장"
      buttonDisabled={!validation.valid}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-5">
          <SectionTitle>Edge 정보</SectionTitle>
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>선 색상</FieldLabel>
            <ColorSwatchPicker
              value={draft.color}
              onChange={(color) => setDraft((prev) => ({ ...prev, color }))}
              error={validation.colorError}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>선 두께</FieldLabel>
            <NumberField
              id="edge-width"
              value={draft.width}
              min={0}
              max={20}
              onChange={(_, width) => setDraft((prev) => ({ ...prev, width }))}
              variant={validation.widthError === undefined ? 'default' : 'err'}
              errMessage={validation.widthError}
              customSize={{ width: 120 }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>선 종류</FieldLabel>
            <Select
              options={LINE_TYPE_OPTIONS}
              value={findOption(LINE_TYPE_OPTIONS, draft.lineType)}
              onChange={(next) => setDraft((prev) => ({ ...prev, lineType: (next?.value ?? '') as EdgeLineType | '' }))}
              placeholder="선택해주세요."
              customSize={{ width: 304 }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>형태</FieldLabel>
            <Select
              options={SHAPE_OPTIONS}
              value={findOption(SHAPE_OPTIONS, draft.shape)}
              onChange={(next) => setDraft((prev) => ({ ...prev, shape: (next?.value ?? '') as EdgeShape | '' }))}
              placeholder="선택해주세요."
              customSize={{ width: 304 }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>화살표 방향</FieldLabel>
            <Select
              options={ARROW_OPTIONS}
              value={findOption(ARROW_OPTIONS, draft.arrow)}
              onChange={(next) => setDraft((prev) => ({ ...prev, arrow: (next?.value ?? '') as EdgeArrow | '' }))}
              placeholder="선택해주세요."
              customSize={{ width: 304 }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <SectionTitle>가상서버 간 연결 정보</SectionTitle>
          <div className="flex gap-3">
            <div className="flex w-[296px] items-center gap-2 text-[13px]">
              <span className="font-semibold text-gray-900">출발지</span>
              <span className="font-medium text-gray-600">{sourceName}</span>
            </div>
            <div className="flex items-center gap-2 text-[13px]">
              <span className="font-semibold text-gray-900">도착지</span>
              <span className="font-medium text-gray-600">{targetName}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            {draft.endpoints.map((row, index) => {
              const rowError = validation.rowErrors[index]
              const rowVariant = rowError === undefined ? 'default' : 'err'
              return (
                <div key={index} className="flex flex-col gap-1">
                  <div className="flex items-start gap-3">
                    <Select
                      options={sourceIpOptions}
                      value={sourceIpOptions.find((option) => option.value === row.sourceIp) ?? null}
                      onChange={(next) => updateRow(index, { sourceIp: next?.value ?? '' })}
                      placeholder="선택해주세요."
                      variant={rowVariant}
                      customSize={{ width: 188 }}
                      aria-label={`출발지 IP ${index + 1}`}
                    />
                    <NumberField
                      id={`source-port-${index}`}
                      value={row.sourcePort}
                      min={0}
                      max={65535}
                      onChange={(_, sourcePort) => updateRow(index, { sourcePort })}
                      variant={rowVariant}
                      customSize={{ width: 96 }}
                      aria-label={`출발지 포트 ${index + 1}`}
                    />
                    <Select
                      options={targetIpOptions}
                      value={targetIpOptions.find((option) => option.value === row.targetIp) ?? null}
                      onChange={(next) => updateRow(index, { targetIp: next?.value ?? '' })}
                      placeholder="선택해주세요."
                      variant={rowVariant}
                      customSize={{ width: 188 }}
                      aria-label={`도착지 IP ${index + 1}`}
                    />
                    <NumberField
                      id={`target-port-${index}`}
                      value={row.targetPort}
                      min={0}
                      max={65535}
                      onChange={(_, targetPort) => updateRow(index, { targetPort })}
                      variant={rowVariant}
                      customSize={{ width: 96 }}
                      aria-label={`도착지 포트 ${index + 1}`}
                    />
                    {index === 0 ? (
                      <IconButton icon="plus" tooltip="연결 추가" onClick={addRow} />
                    ) : (
                      <IconButton icon="minus" tooltip="연결 제거" onClick={() => removeRow(index)} />
                    )}
                  </div>
                  {rowError !== undefined && <span className="text-xs text-red-500">{rowError}</span>}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </Modal>
  )
}
