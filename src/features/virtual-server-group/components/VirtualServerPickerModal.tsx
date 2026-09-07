import { useEffect, useMemo, useState } from 'react'
import {
  Badge,
  Button,
  CellCheckbox,
  HeaderCheckbox,
  IconButton,
  Modal,
  SearchInput,
  Switch,
  Table,
  useTablePagination,
  useTableSelection,
  useTableSort,
  type ColDef,
  type HeaderCheckboxProps,
  type PaginationState,
  type TableRow,
} from '@innogrid/ui'
import {
  PICKER_MODAL_TITLE,
  statusBadgeColor,
  statusLabel,
} from '../model/virtualServerGroupPresentation'
import { matchesVirtualServerSearch } from '../model/virtualServerGroupSearch'
import type { VirtualServer } from '../types/virtualServerGroup'

interface VirtualServerPickerModalProps {
  /** 같은 배포영역 ∧ 미소속 후보 — 페이지가 selectCandidates로 계산해 넘긴다 */
  candidates: VirtualServer[]
  onConfirm: (virtualServerIds: string[]) => void
  onClose: () => void
}

/**
 * 가상서버 선택 모달 (Figma 10:116771 — 1280px, 검색·"선택한 항목만 보기"·새로고침·체크박스 표).
 * 체크 상태는 getRowId 기반 rowSelection 하나로 유지되어 검색·페이지·토글 전환에도 보존된다
 * (ui-contract §6). 저장 전까지 repository는 변하지 않는다.
 */
export default function VirtualServerPickerModal({
  candidates,
  onConfirm,
  onClose,
}: VirtualServerPickerModalProps) {
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [onlyChecked, setOnlyChecked] = useState(false)
  const [toolbarKey, setToolbarKey] = useState(0)
  const [pageResetKey, setPageResetKey] = useState(0)
  const { rowSelection, setRowSelection } = useTableSelection()
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const checkedIds = useMemo(
    () => Object.keys(rowSelection).filter((id) => rowSelection[id]),
    [rowSelection],
  )

  const visible = useMemo(
    () =>
      candidates
        .filter((server) => matchesVirtualServerSearch(server, keyword))
        .filter((server) => !onlyChecked || rowSelection[server.id] === true),
    [candidates, keyword, onlyChecked, rowSelection],
  )

  const columns = useMemo<ColDef<VirtualServer>[]>(
    () => [
      {
        id: 'select',
        size: 45,
        header: ({ table }: HeaderCheckboxProps<VirtualServer>) => <HeaderCheckbox table={table} />,
        cell: ({ row }: { row: TableRow<VirtualServer> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'deploymentZone', header: '배포영역', accessorKey: 'deploymentZone' },
      { id: 'name', header: '가상서버명', accessorKey: 'name' },
      { id: 'ip', header: 'IP', accessorFn: (row: VirtualServer) => row.ipAddresses.join(', ') },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: VirtualServer) => statusLabel(row.status),
        cell: ({ row }: { row: TableRow<VirtualServer> }) => (
          <Badge color={statusBadgeColor(row.original.status)}>
            {statusLabel(row.original.status)}
          </Badge>
        ),
      },
    ],
    [],
  )

  const handleSearch = (next: string) => {
    setKeyword(next)
    setPageResetKey((key) => key + 1)
  }

  /** 검색어·토글·페이지만 초기화. 체크는 유지한다. */
  const handleRefresh = () => {
    setKeywordInput('')
    setKeyword('')
    setOnlyChecked(false)
    setToolbarKey((key) => key + 1)
    setPageResetKey((key) => key + 1)
  }

  return (
    <Modal
      isOpen
      title={PICKER_MODAL_TITLE}
      size={{ width: 1280 }}
      onRequestClose={onClose}
      action={() => onConfirm(checkedIds)}
      buttonTitle="저장"
      buttonDisabled={checkedIds.length === 0}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <SearchInput
            key={`search-${toolbarKey}`}
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onSearch={handleSearch}
            placeholder="검색어를 입력해주세요."
            customSize={{ width: 260 }}
          />
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2.5 text-[13px] font-medium text-gray-300">
              선택한 항목만 보기
              <Switch checked={onlyChecked} onCheckedChange={setOnlyChecked} />
            </label>
            <div className="h-7 w-px bg-gray-75" />
            <IconButton icon="refresh" tooltip="새로고침" onClick={handleRefresh} />
          </div>
        </div>
        {/* Figma 본문 고정 420px + 페이징 */}
        <div className="grid h-[500px]">
          <Table
            useMultiSelect
            columns={columns}
            data={visible}
            totalCount={visible.length}
            getRowId={(row) => row.id}
            sorting={sorting}
            setSorting={setSorting}
            useClientPagination
            pagination={pagination}
            setPagination={setPagination}
            rowSelection={rowSelection}
            setRowSelection={setRowSelection}
            emptyMessage="데이터가 존재하지 않습니다."
          />
        </div>
      </div>
    </Modal>
  )
}
