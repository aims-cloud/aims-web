import { useMemo } from 'react'
import { Badge, Modal, Table, TooltipIcon, useTableSort, type BadgeProps, type ColDef, type TableRow } from '@innogrid/ui'
import type { MessageDetailViewModel, MessageRecipientViewModel, TransmissionStatus } from '../types/alarm'
import KeyValueTable, { type KeyValuePair } from './KeyValueTable'
import RecipientTypeChip from './RecipientTypeChip'
import SectionTitle from './SectionTitle'

const STATUS_LABELS: Record<TransmissionStatus, string> = {
  success: '성공',
  failed: '실패',
  sending: '전송중',
}

/**
 * 전송 결과 칩 색 — 성공 초록·실패 빨강은 008에서 렌더 확정.
 * 전송중 파랑(#E5F0FF/#0066FF)은 'normal' 가정(research R-02c — 렌더 대조로 확정).
 */
const STATUS_COLORS: Record<TransmissionStatus, BadgeProps['color']> = {
  success: 'important',
  failed: 'error',
  sending: 'normal',
}

const CHANNEL_LABELS = { email: 'Email', sms: 'SMS' } as const

interface MessageDetailModalProps {
  detail: MessageDetailViewModel
  onClose: () => void
}

/**
 * 메시지 상세 Modal (Figma 10:24972·10:25046·10:25160·10:25234, 720px).
 * 변형은 detail.channel(Email/SMS 본문·수신 주소)과 orgSummary(조직 요약 행)로 분기한다.
 * 실패 수신자는 칩 옆 ⓘ(TooltipIcon)로 실패 사유를 보여준다(10:25046).
 */
export default function MessageDetailModal({ detail, onClose }: MessageDetailModalProps) {
  const { sorting, setSorting } = useTableSort()

  const kvRows: KeyValuePair[][] = [
    [
      { label: '정책명', value: detail.policyName },
      { label: '대상 자원', value: detail.resourceName },
    ],
    [
      { label: '알람 방식', value: CHANNEL_LABELS[detail.channel] },
      {
        label: '전송 대상',
        value: (
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate">{detail.targetName}</span>
            <RecipientTypeChip type={detail.targetType} />
          </span>
        ),
      },
    ],
  ]
  if (detail.orgSummary !== null) {
    kvRows.push([
      { label: '총 대상자 수', value: String(detail.orgSummary.totalRecipients) },
      {
        label: '전송 결과',
        value: (
          <span className="flex items-center gap-2 text-[13px] font-medium">
            <span className="flex items-center gap-1">
              <span className="text-gray-300">성공</span>
              <span className="text-status-good">{detail.orgSummary.successCount}</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="text-gray-300">실패</span>
              <span className="text-red-500">{detail.orgSummary.failedCount}</span>
            </span>
          </span>
        ),
      },
    ])
  }

  const columns = useMemo<ColDef<MessageRecipientViewModel>[]>(
    () => [
      { id: 'name', header: '이름', accessorKey: 'name', size: 100 },
      { id: 'loginId', header: 'ID', accessorKey: 'loginId', size: 140 },
      { id: 'address', header: '수신 주소', accessorKey: 'address' },
      {
        id: 'status',
        header: '전송 결과',
        accessorKey: 'status',
        size: 110,
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<MessageRecipientViewModel> }) => {
          const recipient: MessageRecipientViewModel = row.original
          return (
            <span className="flex items-center gap-1">
              <Badge color={STATUS_COLORS[recipient.status]}>{STATUS_LABELS[recipient.status]}</Badge>
              {/* Modal 위 스택 — TTI-SYS-PORTAL: 모달 내부에서는 zIndex 지정 */}
              {recipient.failReason !== null && <TooltipIcon content={recipient.failReason} zIndex={10000} />}
            </span>
          )
        },
      },
      { id: 'sentAt', header: '전송 일시', accessorKey: 'sentAtText', size: 160 },
    ],
    [],
  )

  return (
    <Modal isOpen title="메시지 상세" size={{ width: 720 }} onRequestClose={onClose}>
      <div className="flex flex-col gap-5">
        <KeyValueTable labelWidth={120} rows={kvRows} />
        <div className="flex flex-col gap-3">
          <SectionTitle>메시지</SectionTitle>
          <div className="overflow-hidden rounded-md border border-gray-75">
            <div className="flex h-11 items-center border-b border-gray-50 px-4 text-sm font-semibold text-gray-900">
              {detail.subject}
            </div>
            <div className="flex flex-col p-5 text-[13px] font-medium leading-[1.4] text-gray-600">
              {detail.bodyLines.map((line, index) => (
                <p key={index} className="min-h-[18px] whitespace-pre-wrap">
                  {line}
                </p>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <SectionTitle>전송 대상 목록</SectionTitle>
          {/* 가상 스크롤 Table 높이 — 행 수 기반 런타임 계산이라 inline height 사용 */}
          <div className="grid" style={{ height: 42 * (detail.recipients.length + 1) + 2 }}>
            <Table
              columns={columns}
              data={detail.recipients}
              totalCount={detail.recipients.length}
              getRowId={(row) => row.id}
              sorting={sorting}
              setSorting={setSorting}
              usePagination={false}
              emptyMessage="전송 대상이 없습니다."
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}
