import { useMemo } from 'react'
import { Modal, Table, useTableSort, type ColDef } from '@innogrid/ui'
import { alarmErrorMessage, useAlarmMessage } from '../api/alarmQueries'
import type { AlarmChannel, MessageRecipientViewModel } from '../types/alarm'
import KeyValueTable, { type KeyValuePair } from './KeyValueTable'
import RecipientTypeChip from './RecipientTypeChip'
import SectionTitle from './SectionTitle'

const CHANNEL_LABELS: Record<AlarmChannel, string> = { email: 'Email', sms: 'SMS' }
const TYPE_LABELS = { person: '개인', organization: '조직' } as const

interface MessageDetailModalProps {
  alarmId: string
  deliveryId: string
  channel: AlarmChannel
  onClose: () => void
}

/**
 * 메시지 상세 Modal (Figma 10:24972·10:25046·10:25160·10:25234, 720px).
 *
 * ALARM-API-UI-DIFF-009 / ALARM-API-UI-DIFF-041 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 제목 헤더+본문, 전송 대상 표(이름·ID·수신 주소·전송 결과·실패 사유 ⓘ·전송 일시), 조직 요약 행
 * Swagger: GET .../deliveries/{deliveryId}/message?channel — messageBody 1개, recipients {targetType,targetId} 만,
 *          totalRecipientCount·resultSummary. 발송·재발송 endpoint 부재
 * 처리: 제목 헤더 제거·본문 줄 분할, 조직일 때만 요약 행, 표는 API 제공 열(대상 유형·ID)만 렌더. 재발송 버튼 없음(조회 전용)
 * 제한: 주소·결과·사유·일시 열은 계약 모순(description 만 서술) — 백엔드 확인 후 mapper·컬럼 복원
 */
export default function MessageDetailModal({ alarmId, deliveryId, channel, onClose }: MessageDetailModalProps) {
  const message = useAlarmMessage(alarmId, deliveryId, channel)
  const { sorting, setSorting } = useTableSort()

  const columns = useMemo<ColDef<MessageRecipientViewModel>[]>(
    () => [
      { id: 'targetType', header: '대상 유형', accessorFn: (row: MessageRecipientViewModel) => TYPE_LABELS[row.targetType], size: 140 },
      { id: 'id', header: 'ID', accessorKey: 'id' },
    ],
    [],
  )

  const detail = message.data
  const kvRows: KeyValuePair[][] =
    detail === undefined
      ? []
      : [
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
  if (detail?.orgSummary) {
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

  return (
    <Modal isOpen title="메시지 상세" size={{ width: 720 }} onRequestClose={onClose}>
      {message.isPending && <p className="text-[13px] font-medium text-gray-600">메시지 상세를 불러오는 중입니다.</p>}
      {message.isError && (
        <p role="alert" className="text-[13px] font-medium text-gray-600">
          {alarmErrorMessage(message.error)}
        </p>
      )}
      {detail !== undefined && (
        <div className="flex flex-col gap-5">
          <KeyValueTable labelWidth={120} rows={kvRows} />
          <div className="flex flex-col gap-3">
            <SectionTitle>메시지</SectionTitle>
            <div className="overflow-hidden rounded-md border border-gray-75">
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
                getRowId={(row) => `${row.targetType}:${row.id}`}
                sorting={sorting}
                setSorting={setSorting}
                usePagination={false}
                emptyMessage="전송 대상이 없습니다."
              />
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
