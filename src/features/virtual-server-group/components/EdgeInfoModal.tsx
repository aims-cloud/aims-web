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
  DEFAULT_EDGE_STYLE,
  LINE_TYPE_OPTIONS,
  SHAPE_OPTIONS,
} from '../model/virtualServerGroupPresentation'
import type { NetworkMapEdge } from '../types/virtualServerGroup'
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
  /** VSG-API-UI-DIFF-017: 노드 ip는 단일 문자열 → 옵션 0~1개. 빈 값이면 행 저장 불가 */
  sourceIp: string
  targetIp: string
  /** 검증 통과 간선 — 맵 draft에만 반영된다(FR-054, 요청 0건) */
  onSubmit: (edge: NetworkMapEdge) => void
  onClose: () => void
}

/**
 * 연결 정보 수정 모달 (Figma 15:183364 — 720px, Edge 정보 5필드 + 가상서버 간 연결 행 반복).
 *
 * VSG-API-UI-DIFF-009: 선 색상·두께·종류·형태·화살표는 API(EdgeRequest)에 없어 저장되지 않는다.
 *   Figma 레이아웃 유지를 위해 필드는 두되 비활성 + 안내로 표시하고 값은 DEFAULT_EDGE_STYLE 고정(가짜 저장 금지).
 * VSG-API-UI-DIFF-011: 연결 행 = API 간선 1건("{ip}:{port}"). 파싱 실패 행(raw)은 읽기 전용으로 원문을 보이고
 *   편집 시 재입력을 요구하되, 그대로 두면 저장 시 원문이 전송된다(유실 방지).
 */
export default function EdgeInfoModal({
  edge,
  sourceName,
  targetName,
  sourceIp,
  targetIp,
  onSubmit,
  onClose,
}: EdgeInfoModalProps) {
  const [draft, setDraft] = useState<EdgeFormDraft>(() => draftFromSeed(edge))
  const sourceIps = useMemo(() => (sourceIp === '' ? [] : [sourceIp]), [sourceIp])
  const targetIps = useMemo(() => (targetIp === '' ? [] : [targetIp]), [targetIp])
  const validation = useMemo(() => validateEdgeDraft(draft, sourceIps, targetIps), [draft, sourceIps, targetIps])

  const sourceIpOptions: IpOption[] = sourceIps.map((ip) => ({ value: ip, label: ip }))
  const targetIpOptions: IpOption[] = targetIps.map((ip) => ({ value: ip, label: ip }))
  const ipMissing = sourceIps.length === 0 || targetIps.length === 0

  const updateRow = (index: number, patch: Partial<EndpointRowDraft>) => {
    setDraft((prev) => ({
      ...prev,
      endpoints: prev.endpoints.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }))
  }

  /** raw 행을 편집 가능 행으로 전환(재입력 요구) */
  const editRawRow = (index: number) => updateRow(index, { raw: undefined })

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
          <p role="note" className="text-[12px] text-gray-300">
            선 스타일은 서버가 지원하지 않아 저장되지 않습니다. 기본 스타일로 표시됩니다.
          </p>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>선 색상</FieldLabel>
            <ColorSwatchPicker value={DEFAULT_EDGE_STYLE.color} onChange={() => undefined} disabled />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>선 두께</FieldLabel>
            <NumberField
              id="edge-width"
              value={DEFAULT_EDGE_STYLE.width}
              min={1}
              max={20}
              disabled
              onChange={() => undefined}
              customSize={{ width: 120 }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>선 종류</FieldLabel>
            <Select
              options={LINE_TYPE_OPTIONS}
              value={LINE_TYPE_OPTIONS.find((o) => o.value === DEFAULT_EDGE_STYLE.lineType) ?? null}
              isDisabled
              customSize={{ width: 304 }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>형태</FieldLabel>
            <Select
              options={SHAPE_OPTIONS}
              value={SHAPE_OPTIONS.find((o) => o.value === DEFAULT_EDGE_STYLE.shape) ?? null}
              isDisabled
              customSize={{ width: 304 }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>화살표 방향</FieldLabel>
            <Select
              options={ARROW_OPTIONS}
              value={ARROW_OPTIONS.find((o) => o.value === DEFAULT_EDGE_STYLE.arrow) ?? null}
              isDisabled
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
          {ipMissing && (
            <p role="alert" className="text-[12px] text-red-500">
              가상서버 IP 정보가 없어 연결 행을 저장할 수 없습니다.
            </p>
          )}
          <div className="flex flex-col gap-2.5">
            {draft.endpoints.map((row, index) => {
              if (row.raw !== undefined) {
                return (
                  <div key={index} className="flex items-center gap-3 rounded border border-gray-75 bg-gray-10 px-3 py-2 text-[13px]">
                    <span className="text-gray-300">형식 확인 필요</span>
                    <span className="min-w-0 flex-1 truncate text-gray-600" title={`${row.raw.source} → ${row.raw.target}`}>
                      {row.raw.source} → {row.raw.target}
                    </span>
                    <Button size="small" color="secondary" onClick={() => editRawRow(index)}>
                      다시 입력
                    </Button>
                    {index !== 0 && <IconButton icon="minus" tooltip="연결 제거" onClick={() => removeRow(index)} />}
                  </div>
                )
              }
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
