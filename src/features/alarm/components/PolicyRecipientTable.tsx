import { useMemo } from 'react'
import { Table, useTableSort, type ColDef } from '@innogrid/ui'
import type { PolicyRecipientViewModel } from '../types/alarm'

const TYPE_LABELS = { person: '개인', organization: '조직' } as const

interface PolicyRecipientTableProps {
  recipients: PolicyRecipientViewModel[]
}

/** 정책 전송 대상 표 (Figma 24:74463 요약·상세 페이지 — 대상/유형, 정렬) */
export default function PolicyRecipientTable({ recipients }: PolicyRecipientTableProps) {
  const { sorting, setSorting } = useTableSort()

  const columns = useMemo<ColDef<PolicyRecipientViewModel>[]>(
    () => [
      { id: 'name', header: '대상', accessorKey: 'name' },
      {
        id: 'type',
        header: '유형',
        accessorFn: (row: PolicyRecipientViewModel) => TYPE_LABELS[row.type],
      },
    ],
    [],
  )

  return (
    <div className="grid" style={{ height: 42 * (recipients.length + 1) + 2 }}>
      <Table
        columns={columns}
        data={recipients}
        totalCount={recipients.length}
        getRowId={(row) => row.id}
        sorting={sorting}
        setSorting={setSorting}
        usePagination={false}
        emptyMessage="전송 대상이 없습니다."
      />
    </div>
  )
}
