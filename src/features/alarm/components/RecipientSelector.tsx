import { useMemo, useState } from 'react'
import {
  Button,
  CellCheckbox,
  Checkbox,
  HeaderCheckbox,
  IconButton,
  SearchInput,
  Table,
  useTablePagination,
  useTableSelection,
  useTableSort,
  type ColDef,
  type HeaderCheckboxProps,
  type TableRow,
} from '@innogrid/ui'
import { alarmErrorMessage, useRecipientCandidates } from '../api/alarmQueries'
import type { DraftRecipient } from '../types/alarm'

const TYPE_LABELS = { person: '개인', organization: '조직' } as const

interface RecipientSelectorProps {
  recipients: DraftRecipient[]
  onChange: (recipients: DraftRecipient[]) => void
}

/**
 * 전송 설정 수신자 선택기 (Figma 24:74311 — 조직 트리 + 멤버 목록 + 추가/제거 + 선택된 수신자 표).
 * innogrid Tree 는 label string 전용·checkbox 슬롯이 없어 트리·멤버 목록은 직접 구성한다(Phase 1 Complexity 유지).
 *
 * ALARM-API-UI-DIFF-023 / ALARM-API-UI-DIFF-038 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 회사>본부>팀 3단 트리 + 팀별 멤버(Phase 1 fixture)
 * Swagger: GET /policies/recipient-candidates?keyword → organizations[{orgId, name, members[{userId,name}]}] — 하위 조직 필드 없음.
 *          Delivery.recipients[{targetType, targetId}]
 * 처리: 1단 트리(조직 → 멤버). 조직 = ORGANIZATION+orgId, 개인 = INDIVIDUAL+userId. 동일 항목 중복 추가 방지(같은 유형+id).
 *       검색은 서버 keyword 파라미터. 조직과 소속 개인 동시 선택은 그대로 전송(서버 정책 미기재)
 * 제한: description 의 "하위 조직"은 스키마 부재로 미구현
 */
export default function RecipientSelector({ recipients, onChange }: RecipientSelectorProps) {
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null)
  const [checkedOrgIds, setCheckedOrgIds] = useState<Set<string>>(() => new Set())
  const [checkedMemberIds, setCheckedMemberIds] = useState<Set<string>>(() => new Set())
  const [leftKeyword, setLeftKeyword] = useState('')
  const [appliedLeftKeyword, setAppliedLeftKeyword] = useState('')
  const [rightKeyword, setRightKeyword] = useState('')
  const [appliedRightKeyword, setAppliedRightKeyword] = useState('')
  const { rowSelection, setRowSelection } = useTableSelection()
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({ initialState: { pageIndex: 0, pageSize: 10 } })

  const candidates = useRecipientCandidates(appliedLeftKeyword)
  const organizations = candidates.data ?? []
  const selectedOrg = organizations.find((org) => org.id === selectedOrgId) ?? null
  const members = selectedOrg?.members ?? []

  const toggleSet = (set: Set<string>, id: string): Set<string> => {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  }

  const handleAdd = () => {
    const added: DraftRecipient[] = [
      ...organizations.filter((org) => checkedOrgIds.has(org.id)).map((org) => ({ id: org.id, name: org.name, type: 'organization' as const })),
      ...organizations
        .flatMap((org) => org.members)
        .filter((member) => checkedMemberIds.has(member.id))
        .map((member) => ({ id: member.id, name: member.name, type: 'person' as const })),
    ]
    const merged = [...recipients]
    for (const recipient of added) {
      if (!merged.some((existing) => existing.id === recipient.id && existing.type === recipient.type)) merged.push(recipient)
    }
    onChange(merged)
    setCheckedOrgIds(new Set())
    setCheckedMemberIds(new Set())
  }

  const rowId = (recipient: DraftRecipient) => `${recipient.type}:${recipient.id}`

  const handleRemove = () => {
    const removeIds = new Set(Object.keys(rowSelection).filter((id) => rowSelection[id]))
    onChange(recipients.filter((recipient) => !removeIds.has(rowId(recipient))))
    setRowSelection({})
  }

  const filteredRecipients = recipients.filter((recipient) =>
    recipient.name.toLowerCase().includes(appliedRightKeyword.trim().toLowerCase()),
  )

  const columns = useMemo<ColDef<DraftRecipient>[]>(
    () => [
      {
        id: 'select',
        size: 80,
        header: ({ table }: HeaderCheckboxProps<DraftRecipient>) => <HeaderCheckbox table={table} />,
        cell: ({ row }: { row: TableRow<DraftRecipient> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'name', header: '이름', accessorKey: 'name' },
      { id: 'type', header: '유형', accessorFn: (row: DraftRecipient) => TYPE_LABELS[row.type] },
    ],
    [],
  )

  return (
    <div className="flex items-stretch gap-4">
      {/* 수신자 선택 카드 */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-gray-75">
        <div className="flex h-11 shrink-0 items-center border-b border-gray-50 px-4 text-sm font-semibold text-gray-900">
          수신자 선택
        </div>
        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-1.5">
            <SearchInput
              value={leftKeyword}
              onChange={(e) => setLeftKeyword(e.target.value)}
              onSearch={setAppliedLeftKeyword}
              placeholder="검색어를 입력해주세요."
              customSize={{ width: '100%' }}
            />
            <IconButton
              icon="refresh"
              tooltip="새로고침"
              onClick={() => {
                setLeftKeyword('')
                setAppliedLeftKeyword('')
                setCheckedOrgIds(new Set())
                setCheckedMemberIds(new Set())
                setSelectedOrgId(null)
              }}
            />
          </div>
          <div className="flex gap-2.5">
            <div className="flex h-[320px] min-w-0 flex-1 flex-col overflow-hidden rounded border border-gray-75">
              <div className="flex h-10 shrink-0 items-center bg-gray-10 px-3 text-[13px] font-semibold text-gray-900">조직</div>
              <div className="flex-1 overflow-y-auto p-1.5">
                {candidates.isPending && (
                  <span className="px-2 py-2 text-[13px] font-medium text-gray-300">수신자 후보를 불러오는 중입니다.</span>
                )}
                {candidates.isError && (
                  <span role="alert" className="px-2 py-2 text-[13px] font-medium text-gray-600">
                    {alarmErrorMessage(candidates.error)}
                  </span>
                )}
                {candidates.isSuccess && organizations.length === 0 && (
                  <span className="px-2 py-2 text-[13px] font-medium text-gray-300">조직이 없습니다.</span>
                )}
                {organizations.map((org) => (
                  <div
                    key={org.id}
                    className={`flex h-9 items-center gap-1.5 rounded px-2 ${selectedOrgId === org.id ? 'bg-gray-25' : ''}`}
                  >
                    <Checkbox
                      id={`org-${org.id}`}
                      checked={checkedOrgIds.has(org.id)}
                      onCheckedChange={() => setCheckedOrgIds((prev) => toggleSet(prev, org.id))}
                    />
                    <button
                      type="button"
                      className="min-w-0 flex-1 cursor-pointer truncate text-left text-[13px] font-medium text-gray-600"
                      onClick={() => setSelectedOrgId(org.id)}
                    >
                      {org.name}
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex h-[320px] min-w-0 flex-1 flex-col overflow-hidden rounded border border-gray-75">
              <div className="flex h-10 shrink-0 items-center bg-gray-10 px-3 text-[13px] font-semibold text-gray-900">
                {selectedOrg !== null ? `멤버: ${selectedOrg.name}` : '멤버'}
              </div>
              <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-1.5">
                {members.length === 0 ? (
                  <span className="px-2 py-2 text-[13px] font-medium text-gray-300">조직을 선택하면 멤버가 표시됩니다.</span>
                ) : (
                  members.map((member) => (
                    <div key={member.id} className="flex h-9 items-center gap-1.5 px-2">
                      <Checkbox
                        id={`member-${member.id}`}
                        checked={checkedMemberIds.has(member.id)}
                        onCheckedChange={() => setCheckedMemberIds((prev) => toggleSet(prev, member.id))}
                        label={member.name}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 추가/제거 */}
      <div className="flex shrink-0 flex-col items-center justify-center gap-1.5">
        <Button color="tertiary" size="small" onClick={handleAdd}>
          추가 ≫
        </Button>
        <Button color="tertiary" size="small" onClick={handleRemove}>
          ≪ 제거
        </Button>
      </div>

      {/* 선택된 수신자 카드 */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-gray-75">
        <div className="flex h-11 shrink-0 items-center border-b border-gray-50 px-4 text-sm font-semibold text-gray-900">
          선택된 수신자
        </div>
        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-1.5">
            <SearchInput
              value={rightKeyword}
              onChange={(e) => setRightKeyword(e.target.value)}
              onSearch={setAppliedRightKeyword}
              placeholder="검색어를 입력해주세요."
              customSize={{ width: '100%' }}
            />
            <IconButton
              icon="refresh"
              tooltip="새로고침"
              onClick={() => {
                setRightKeyword('')
                setAppliedRightKeyword('')
                setRowSelection({})
              }}
            />
          </div>
          <div className="grid h-[380px]">
            <Table
              useMultiSelect
              columns={columns}
              data={filteredRecipients}
              totalCount={filteredRecipients.length}
              getRowId={rowId}
              sorting={sorting}
              setSorting={setSorting}
              useClientPagination
              pagination={pagination}
              setPagination={setPagination}
              rowSelection={rowSelection}
              setRowSelection={setRowSelection}
              emptyMessage="선택된 수신자가 없습니다."
            />
          </div>
        </div>
      </div>
    </div>
  )
}
