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
import type { DraftRecipient, OrgTreeNodeViewModel } from '../types/alarm'
import { ORG_MEMBERS, ORG_TREE } from '../model/fixtures'

const TYPE_LABELS = { person: '개인', organization: '조직' } as const

/** 트리에서 팀(leaf) 노드만 평탄화 */
function flattenTeams(nodes: OrgTreeNodeViewModel[]): OrgTreeNodeViewModel[] {
  return nodes.flatMap((node) => (node.children ? flattenTeams(node.children) : [node]))
}

const ALL_TEAMS = flattenTeams(ORG_TREE)

interface RecipientSelectorProps {
  recipients: DraftRecipient[]
  onChange: (recipients: DraftRecipient[]) => void
}

/**
 * 전송 설정 수신자 선택기 (Figma 24:74311 — 조직 트리 + 멤버 목록 + 추가/제거 +
 * 선택된 수신자 표). innogrid Tree는 label string 전용·checkbox 슬롯이 없어
 * 트리·멤버 목록은 직접 구성하고 체크박스는 innogrid Checkbox를 쓴다(plan Complexity).
 */
export default function RecipientSelector({ recipients, onChange }: RecipientSelectorProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['org-inno', 'org-ops']),
  )
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null)
  const [checkedTeamIds, setCheckedTeamIds] = useState<Set<string>>(() => new Set())
  const [checkedMemberIds, setCheckedMemberIds] = useState<Set<string>>(() => new Set())
  const [leftKeyword, setLeftKeyword] = useState('')
  const [appliedLeftKeyword, setAppliedLeftKeyword] = useState('')
  const [rightKeyword, setRightKeyword] = useState('')
  const [appliedRightKeyword, setAppliedRightKeyword] = useState('')
  const { rowSelection, setRowSelection } = useTableSelection()
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const selectedTeam = ALL_TEAMS.find((team) => team.id === selectedTeamId) ?? null
  const members = ORG_MEMBERS.filter((member) => member.teamId === selectedTeamId)

  const toggleSet = (set: Set<string>, id: string): Set<string> => {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  }

  const handleAdd = () => {
    const added: DraftRecipient[] = [
      ...ALL_TEAMS.filter((team) => checkedTeamIds.has(team.id)).map((team) => ({
        id: team.id,
        name: team.name,
        type: 'organization' as const,
      })),
      ...ORG_MEMBERS.filter((member) => checkedMemberIds.has(member.id)).map((member) => ({
        id: member.id,
        name: member.name,
        type: 'person' as const,
      })),
    ]
    const merged = [...recipients]
    for (const recipient of added) {
      if (!merged.some((existing) => existing.id === recipient.id)) merged.push(recipient)
    }
    onChange(merged)
    setCheckedTeamIds(new Set())
    setCheckedMemberIds(new Set())
  }

  const handleRemove = () => {
    const removeIds = Object.keys(rowSelection).filter((id) => rowSelection[id])
    onChange(recipients.filter((recipient) => !removeIds.includes(recipient.id)))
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

  /** 본부/회사 노드 — 펼침 토글 행 + 자식 재귀 */
  const renderNode = (node: OrgTreeNodeViewModel, depth: number) => {
    const keyword = appliedLeftKeyword.trim().toLowerCase()
    if (node.children === undefined) {
      // 팀(leaf) — 체크박스 + 이름(클릭 시 멤버 패널 갱신), 선택 팀 하이라이트
      if (keyword !== '' && !node.name.toLowerCase().includes(keyword)) return null
      return (
        <div
          key={node.id}
          className={`flex h-9 items-center gap-1.5 rounded px-2 ${selectedTeamId === node.id ? 'bg-gray-25' : ''}`}
          style={{ paddingLeft: 8 + depth * 16 }}
        >
          <Checkbox
            id={`team-${node.id}`}
            checked={checkedTeamIds.has(node.id)}
            onCheckedChange={() => setCheckedTeamIds((prev) => toggleSet(prev, node.id))}
          />
          <button
            type="button"
            className="min-w-0 flex-1 cursor-pointer truncate text-left text-[13px] font-medium text-gray-600"
            onClick={() => setSelectedTeamId(node.id)}
          >
            {node.name}
          </button>
        </div>
      )
    }
    const isExpanded = expandedIds.has(node.id)
    return (
      <div key={node.id}>
        <button
          type="button"
          className="flex h-9 w-full cursor-pointer items-center gap-1.5 rounded px-2 text-left"
          style={{ paddingLeft: 8 + depth * 16 }}
          onClick={() => setExpandedIds((prev) => toggleSet(prev, node.id))}
        >
          <span className="w-3 text-[10px] text-gray-500">{isExpanded ? '▾' : '▸'}</span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-gray-600">{node.name}</span>
        </button>
        {isExpanded && node.children.map((child) => renderNode(child, depth + 1))}
      </div>
    )
  }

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
                setCheckedTeamIds(new Set())
                setCheckedMemberIds(new Set())
              }}
            />
          </div>
          <div className="flex gap-2.5">
            <div className="flex h-[320px] min-w-0 flex-1 flex-col overflow-hidden rounded border border-gray-75">
              <div className="flex h-10 shrink-0 items-center bg-gray-10 px-3 text-[13px] font-semibold text-gray-900">
                조직
              </div>
              <div className="flex-1 overflow-y-auto p-1.5">
                {ORG_TREE.map((node) => renderNode(node, 0))}
              </div>
            </div>
            <div className="flex h-[320px] min-w-0 flex-1 flex-col overflow-hidden rounded border border-gray-75">
              <div className="flex h-10 shrink-0 items-center bg-gray-10 px-3 text-[13px] font-semibold text-gray-900">
                {selectedTeam !== null ? `멤버: ${selectedTeam.name}` : '멤버'}
              </div>
              <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-1.5">
                {members.length === 0 ? (
                  <span className="px-2 py-2 text-[13px] font-medium text-gray-300">
                    팀을 선택하면 멤버가 표시됩니다.
                  </span>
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
              getRowId={(row) => row.id}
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
