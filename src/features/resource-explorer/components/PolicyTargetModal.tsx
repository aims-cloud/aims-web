import { useMemo, useState } from 'react'
import {
  Button,
  Modal,
  SearchInput,
  Select,
  Table,
  useTableSort,
  type ColDef,
} from '@innogrid/ui'
import type { AlarmPolicyViewModel, PolicyTargetViewModel } from '../types/explorer'

interface SearchColumnOption {
  value: 'all' | 'name' | 'alias'
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'name', label: '이름' },
  { value: 'alias', label: '별칭' },
]

interface PolicyTargetModalProps {
  policy: AlarmPolicyViewModel
  onClose: () => void
}

/**
 * 알람 정책 대상 자원 모달 (Figma 10:46565).
 * 조회 모달 — 취소·확인·X 모두 닫기만 한다(spec US7-3, 부수 효과 없음).
 */
export default function PolicyTargetModal({ policy, onClose }: PolicyTargetModalProps) {
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const { sorting, setSorting } = useTableSort()

  const searchColumn = columnOption === null || columnOption.value === 'all' ? null : columnOption.value
  const filtered = policy.targets.filter((target) => {
    if (appliedKeyword === '') return true
    const keywordLower = appliedKeyword.toLowerCase()
    if (searchColumn === 'name') return target.name.toLowerCase().includes(keywordLower)
    if (searchColumn === 'alias') return target.alias.toLowerCase().includes(keywordLower)
    return (
      target.name.toLowerCase().includes(keywordLower) ||
      target.alias.toLowerCase().includes(keywordLower)
    )
  })

  const columns = useMemo<ColDef<PolicyTargetViewModel>[]>(
    () => [
      { id: 'name', header: '이름', accessorKey: 'name' },
      { id: 'alias', header: '별칭', accessorKey: 'alias' },
      { id: 'resourceId', header: 'ID', accessorKey: 'resourceId' },
    ],
    [],
  )

  return (
    <Modal
      isOpen
      title="알람 정책 대상 자원"
      size={{ width: 720 }}
      onRequestClose={onClose}
      action={onClose}
      buttonTitle="확인"
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-1.5">
          <Select
            options={SEARCH_COLUMN_OPTIONS}
            value={columnOption}
            onChange={(next) => setColumnOption(next)}
            placeholder="선택해주세요."
            customSize={{ width: 120 }}
          />
          <SearchInput
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onSearch={setAppliedKeyword}
            placeholder="검색어를 입력해주세요."
            customSize={{ width: 240 }}
          />
        </div>
        <div className="grid h-[300px]">
          {/* Figma 모달(10:46565)에는 페이지네이션이 없다 — usePagination={false}.
              (pagination 상태 없이 기본 렌더하면 내부 getCanNextPage가 크래시 — 설치본 확인) */}
          <Table
            columns={columns}
            data={filtered}
            totalCount={filtered.length}
            getRowId={(row) => row.resourceId}
            sorting={sorting}
            setSorting={setSorting}
            usePagination={false}
            emptyMessage={appliedKeyword !== '' ? '검색 결과가 없습니다.' : '대상 자원이 없습니다.'}
          />
        </div>
      </div>
    </Modal>
  )
}
