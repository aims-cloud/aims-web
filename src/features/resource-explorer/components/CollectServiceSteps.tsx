import type { ReactNode } from 'react'
import { Badge, IconButton, Input, Select, Switch } from '@innogrid/ui'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import type { CollectDraftError, CollectServiceDraft } from '../model/collectServiceDraft'
import { EMPTY_VALUE, displayNumber } from '../model/explorerFormat'
import type { DiscoveredServiceViewModel } from '../types/explorer'
import { WidgetError, WidgetMessage } from './WidgetStateNotice'

/** 입력 필드 라벨 (Figma 입력 필드_타이틀 — 004·010 FieldLabel 선례) */
function FieldLabel({ children, required = false }: { children: string; required?: boolean }) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

function FieldError({ message }: { message: string | undefined }) {
  if (message === undefined) return null
  return (
    <p role="alert" className="text-xs font-medium text-red-500">
      {message}
    </p>
  )
}

const errorOf = (errors: CollectDraftError[], field: CollectDraftError['field']) => errors.find((error) => error.field === field)?.message

/** 수집 가능 유형 칩 — 원문 문자열 그대로(enum 미기재) */
function CapabilityChips({ capabilities }: { capabilities: string[] }) {
  if (capabilities.length === 0) return <span className="text-[12px] text-gray-300">{EMPTY_VALUE}</span>
  return (
    <span className="flex flex-wrap gap-1">
      {capabilities.map((cap) => (
        <Badge key={cap} color={/trace/i.test(cap) ? 'purple' : 'normal'}>
          {cap}
        </Badge>
      ))}
    </span>
  )
}

interface StepSelectProps {
  draft: CollectServiceDraft
  discovered: DiscoveredServiceViewModel[] | undefined
  status: WidgetStatus
  /** 편집 모드 — 서비스 변경 불가(읽기 전용 표시) */
  readOnly: boolean
  onSelect: (service: DiscoveredServiceViewModel) => void
  errors: CollectDraftError[]
}

/**
 * 1단계 "서비스 선택" (Figma 10:51885 — 드롭다운 항목 = 서비스명 + 로그/트레이스 칩).
 * innogrid Select는 항목 커스텀 렌더 prop이 없어 선택 항목의 설명·PID·포트·수집 가능 칩을 Select 아래 요약 박스로 보인다(DESIGN-013).
 * 탐지 0건 → 안내(다음 비활성은 페이지가 처리).
 */
export function CollectServiceStepSelect({ draft, discovered, status, readOnly, onSelect, errors }: StepSelectProps) {
  const options = (discovered ?? []).map((service) => ({ value: service.serviceName, label: service.serviceName }))
  const selected = discovered?.find((service) => service.serviceName === draft.serviceName) ?? null
  const selectedOption = options.find((option) => option.value === draft.serviceName) ?? null

  return (
    <div className="flex w-[360px] flex-col gap-2.5">
      <FieldLabel required>서비스</FieldLabel>
      {readOnly ? (
        <Input value={draft.serviceName ?? ''} readOnly customSize={{ width: '100%' }} />
      ) : status.isError && discovered === undefined ? (
        <WidgetError status={status} />
      ) : (
        <Select
          options={options}
          value={selectedOption}
          onChange={(next) => {
            const service = discovered?.find((entry) => entry.serviceName === next?.value)
            if (service !== undefined) onSelect(service)
          }}
          placeholder={status.isPending ? '탐지 서비스를 불러오는 중…' : '선택해주세요.'}
          isDisabled={status.isPending || (discovered !== undefined && discovered.length === 0)}
          customSize={{ width: '100%' }}
        />
      )}
      {!readOnly && discovered !== undefined && discovered.length === 0 && (
        <WidgetMessage>노드 에이전트가 탐지한 서비스가 없습니다</WidgetMessage>
      )}
      <FieldError message={errorOf(errors, 'serviceName')} />
      {selected !== null && (
        <div className="flex flex-col gap-2 rounded-md border border-gray-75 bg-gray-10 p-3 text-[13px]">
          <div className="flex justify-between gap-3">
            <span className="text-gray-600">설명</span>
            <span className="text-right text-gray-900">{selected.description ?? EMPTY_VALUE}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-gray-600">PID / 포트</span>
            <span className="text-gray-900">
              {displayNumber(selected.pid)} / {displayNumber(selected.port)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-gray-600">수집 가능</span>
            <CapabilityChips capabilities={selected.capabilities} />
          </div>
        </div>
      )}
    </div>
  )
}

interface StepSettingsProps {
  draft: CollectServiceDraft
  onPatch: (patch: Partial<CollectServiceDraft>) => void
  /** 트레이스 포트 후보(탐지 포트 + 현재 값) */
  portOptions: number[]
  errors: CollectDraftError[]
  /** 서버 issues 중 필드 매핑 실패 항목 */
  unmapped: string[]
}

/**
 * 2단계 "수집 설정" (Figma 10:52004·10:52243).
 * 안내 박스 문구는 서버 규칙(계약 설명 "로그 또는 트레이스 수집 중 하나 이상… 다음 클릭 시 유효성 검증") 그대로.
 * 로그 수집 Switch → Syslog Switch + 로그 경로 다중 입력(+) / 트레이스 수집 Switch → 포트 Select + 칩(×).
 */
export function CollectServiceStepSettings({ draft, onPatch, portOptions, errors, unmapped }: StepSettingsProps) {
  const pathError = errorOf(errors, 'logPaths')
  const portError = errorOf(errors, 'tracePorts')
  const collectionError = errorOf(errors, 'collection')
  const addablePorts = portOptions.filter((port) => !draft.tracePorts.includes(port)).map((port) => ({ value: String(port), label: `:${port}` }))

  const setPath = (index: number, value: string) => onPatch({ logPaths: draft.logPaths.map((path, i) => (i === index ? value : path)) })
  const removePath = (index: number) => onPatch({ logPaths: draft.logPaths.length === 1 ? [''] : draft.logPaths.filter((_, i) => i !== index) })

  return (
    <div className="flex w-[360px] flex-col gap-4">
      <div className="rounded-md bg-gray-10 px-4 py-3 text-[12px] font-medium leading-5 text-gray-600">
        로그 또는 트레이스 수집 중 하나 이상을 사용해야 합니다.
        <br />
        다음 클릭 시 설정에 대한 유효성 검증이 수행됩니다.
      </div>
      <FieldError message={collectionError} />
      {unmapped.length > 0 && (
        <ul role="alert" className="flex flex-col gap-1 text-xs font-medium text-red-500">
          {unmapped.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2.5">
        <FieldLabel>로그 수집</FieldLabel>
        <Switch id="collect-log" checked={draft.logEnabled} onCheckedChange={(checked) => onPatch({ logEnabled: checked })} />
        {draft.logEnabled && (
          <div className="flex flex-col gap-3 rounded-md border border-gray-75 p-3">
            <div className="flex flex-col gap-2">
              <FieldLabel>Syslog 수집 활성화</FieldLabel>
              <Switch id="collect-syslog" checked={draft.syslogEnabled} onCheckedChange={(checked) => onPatch({ syslogEnabled: checked })} />
            </div>
            <div className="flex flex-col gap-2">
              <FieldLabel required>로그 경로</FieldLabel>
              {draft.logPaths.map((path, index) => (
                <div key={index} className="flex items-center gap-1.5">
                  <Input
                    value={path}
                    onChange={(e) => setPath(index, e.target.value)}
                    placeholder="예) /var/log/nginx/access.log"
                    customSize={{ width: '100%' }}
                    variant={pathError !== undefined && path.trim() === '' ? 'err' : 'default'}
                  />
                  {index === draft.logPaths.length - 1 ? (
                    <IconButton icon="plus" tooltip="경로 추가" onClick={() => onPatch({ logPaths: [...draft.logPaths, ''] })} />
                  ) : (
                    <IconButton icon="minus" tooltip="경로 삭제" onClick={() => removePath(index)} />
                  )}
                </div>
              ))}
              <FieldError message={pathError} />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        <FieldLabel>트레이스 수집</FieldLabel>
        <Switch id="collect-trace" checked={draft.traceEnabled} onCheckedChange={(checked) => onPatch({ traceEnabled: checked })} />
        {draft.traceEnabled && (
          <div className="flex flex-col gap-2 rounded-md border border-gray-75 p-3">
            <FieldLabel required>트레이스 포트</FieldLabel>
            <div className="flex items-center gap-1.5">
              <Select
                options={addablePorts}
                value={null}
                onChange={(next) => {
                  if (next === null) return
                  onPatch({ tracePorts: [...draft.tracePorts, Number(next.value)] })
                }}
                placeholder={addablePorts.length === 0 ? '추가할 탐지 포트가 없습니다.' : '선택해주세요.'}
                isDisabled={addablePorts.length === 0}
                customSize={{ width: 200 }}
              />
              <PortInput onAdd={(port) => onPatch({ tracePorts: draft.tracePorts.includes(port) ? draft.tracePorts : [...draft.tracePorts, port] })} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {draft.tracePorts.map((port) => (
                <button
                  key={port}
                  type="button"
                  className="flex cursor-pointer items-center gap-1 rounded-full border border-gray-75 px-2 py-0.5 text-[12px] text-gray-700"
                  onClick={() => onPatch({ tracePorts: draft.tracePorts.filter((entry) => entry !== port) })}
                  aria-label={`포트 ${port} 제거`}
                >
                  :{port} <span className="text-gray-300">×</span>
                </button>
              ))}
            </div>
            <FieldError message={portError} />
          </div>
        )}
      </div>
    </div>
  )
}

/** 탐지 포트 외 직접 입력(1~65535) — 탐지 목록에 없는 포트도 계약 body `ports[]`에 허용된다 */
function PortInput({ onAdd }: { onAdd: (port: number) => void }) {
  return (
    <Input
      placeholder="포트 직접 입력 후 Enter"
      customSize={{ width: 150 }}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return
        const target = e.currentTarget
        const port = Number(target.value)
        if (Number.isInteger(port) && port >= 1 && port <= 65535) {
          onAdd(port)
          target.value = ''
        }
      }}
    />
  )
}

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <span className="w-[120px] shrink-0 text-[13px] font-semibold text-gray-900">{label}</span>
      <span className="min-w-0 flex-1 text-[13px] font-medium text-gray-600">{value}</span>
    </div>
  )
}

interface StepSummaryProps {
  draft: CollectServiceDraft
  selected: DiscoveredServiceViewModel | null
}

/** 3단계 "요약" (Figma 10:52184) — 서비스 선택·수집 설정 2블록(010 WizardStepSummary 골격) */
export function CollectServiceStepSummary({ draft, selected }: StepSummaryProps) {
  const paths = draft.logPaths.map((path) => path.trim()).filter((path) => path !== '')
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-[14px] font-semibold text-gray-900">• 서비스 선택</p>
        <div className="flex flex-col gap-3 rounded-md border border-gray-75 p-5">
          <SummaryRow label="서비스" value={draft.serviceName ?? EMPTY_VALUE} />
          <SummaryRow label="설명" value={draft.description.trim() === '' ? EMPTY_VALUE : draft.description} />
          <SummaryRow label="PID" value={displayNumber(selected?.pid ?? null)} />
          <SummaryRow label="수집 가능" value={selected === null ? EMPTY_VALUE : <CapabilityChips capabilities={selected.capabilities} />} />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <p className="text-[14px] font-semibold text-gray-900">• 수집 설정</p>
        <div className="flex flex-col gap-3 rounded-md border border-gray-75 p-5">
          <SummaryRow label="로그 경로" value={draft.logEnabled && paths.length > 0 ? paths.join(', ') : EMPTY_VALUE} />
          <SummaryRow label="Syslog 함께 수집" value={draft.logEnabled ? (draft.syslogEnabled ? '예' : '아니오') : EMPTY_VALUE} />
          <SummaryRow label="트레이스 포트" value={draft.traceEnabled && draft.tracePorts.length > 0 ? draft.tracePorts.map((port) => `:${port}`).join(', ') : EMPTY_VALUE} />
        </div>
      </div>
      <p className="text-[12px] font-medium text-gray-300">
        {/* RESOURCE-EXPLORER-API-UI-DIFF-034 */}
        저장 시 수집 설정만 등록됩니다. 실제 수집 상태는 목록의 상태 컬럼(서버 값)으로 확인해주세요.
      </p>
    </div>
  )
}

