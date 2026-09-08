import { useEffect } from 'react'
import { Badge, IconButton } from '@innogrid/ui'
import { topologyErrorMessage } from '../api/topologyQueries'
import { KIND_LABELS } from '../model/graphModel'
import { refStatusText } from '../model/detailPresentation'
import type { ResourceRef, Selection, TopologyDetail } from '../types/topology'
import {
  GatewayDetailContent,
  HypervisorDetailContent,
  NetworkDetailContent,
  ProjectDetailContent,
  RouterDetailContent,
  ServerDetailContent,
  ZoneDetailContent,
  type DetailStatus,
} from './detail/DetailContents'

interface TopologyDetailPanelProps {
  selection: Selection
  /** 메인 응답 원본(즉시 표시용). 재조회 후 사라졌으면 undefined. */
  resource: ResourceRef | undefined
  detail: TopologyDetail | undefined
  detailPending: boolean
  detailError: unknown
  onRetry: () => void
  onClose: () => void
}

/**
 * 우측 상세 패널 — 직접 구현.
 * TOPOLOGY-API-UI-DIFF-015: 설치본 Drawer는 innogrid-ui MCP 문서에 없어 사용하지 않고(헌장 I),
 *   resource-explorer SidePanel 패턴(absolute right-0, 그림자)을 feature 내에 재구성한다.
 * TOPOLOGY-API-UI-DIFF-005: 캡처의 "페이지로 이동" 버튼은 대응 라우트(OpenStack 자원 ID 기반)가 없어 렌더하지 않는다.
 * 닫기: × 버튼, ESC, 오버레이 클릭. 내부 스크롤(FR-021).
 */
export default function TopologyDetailPanel({
  selection,
  resource,
  detail,
  detailPending,
  detailError,
  onRetry,
  onClose,
}: TopologyDetailPanelProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const name = resource === undefined ? selection.resourceId : resourceName(resource)
  const statusText = refStatusText(resource)
  const detailStatus: DetailStatus = detailPending ? 'loading' : detailError !== null && detailError !== undefined ? 'error' : 'idle'
  const query = {
    status: detailStatus,
    errorMessage: detailError === null || detailError === undefined ? undefined : topologyErrorMessage(detailError),
    onRetry,
  }

  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 z-10 bg-black/20" onClick={onClose} />
      <div
        role="dialog"
        aria-label={`${name} 상세`}
        data-testid="topology-detail-panel"
        data-canvas-interactive="true"
        className="absolute right-0 top-0 z-20 flex h-full w-[900px] max-w-[60%] flex-col bg-white shadow-[-4px_0_6px_rgba(0,0,0,0.15)]"
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-75 px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Badge color="neutral">{KIND_LABELS[selection.kind]}</Badge>
            <span className="truncate text-[16px] font-semibold text-gray-900" title={name}>
              {name}
            </span>
            {statusText !== undefined && <span className="shrink-0 text-[12px] text-gray-500">{statusText}</span>}
          </div>
          <IconButton icon="close" tooltip="닫기" onClick={onClose} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
          {resource === undefined && detail === undefined && (
            <p className="text-[13px] text-gray-300">선택한 자원이 현재 토폴로지에 없습니다.</p>
          )}
          {renderContent(selection, resource, detail, query)}
        </div>
      </div>
    </>
  )
}

function resourceName(ref: ResourceRef): string {
  switch (ref.kind) {
    case 'gateway':
      return ref.data.networkName === '' ? ref.data.networkId : ref.data.networkName
    default:
      return ref.data.name === '' ? '-' : ref.data.name
  }
}

function renderContent(
  selection: Selection,
  resource: ResourceRef | undefined,
  detail: TopologyDetail | undefined,
  query: { status: DetailStatus; errorMessage?: string; onRetry: () => void },
) {
  switch (selection.kind) {
    case 'network':
      return (
        <NetworkDetailContent
          main={resource?.kind === 'network' ? resource.data : undefined}
          detail={detail?.kind === 'network' ? detail.data : undefined}
          {...query}
        />
      )
    case 'router':
      return (
        <RouterDetailContent
          main={resource?.kind === 'router' ? resource.data : undefined}
          detail={detail?.kind === 'router' ? detail.data : undefined}
          {...query}
        />
      )
    case 'project':
      return <ProjectDetailContent detail={detail?.kind === 'project' ? detail.data : undefined} {...query} />
    case 'vm':
      return (
        <ServerDetailContent
          main={resource?.kind === 'vm' ? resource.data : undefined}
          detail={detail?.kind === 'vm' ? detail.data : undefined}
          {...query}
        />
      )
    case 'host':
      return (
        <HypervisorDetailContent
          main={resource?.kind === 'host' ? resource.data : undefined}
          detail={detail?.kind === 'host' ? detail.data : undefined}
          {...query}
        />
      )
    case 'gateway':
      return resource?.kind === 'gateway' ? <GatewayDetailContent gateway={resource.data} /> : null
    case 'zone':
      return resource?.kind === 'zone' ? <ZoneDetailContent zone={resource.data} /> : null
    default:
      return null
  }
}
