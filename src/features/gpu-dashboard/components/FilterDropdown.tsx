import { useState, type ReactNode } from 'react'
import { DropdownMenu, type DropdownMenuData } from '@innogrid/ui'
import type { FilterOption } from '../types/dashboard'
import dropdownArrow from '../assets/dropdown-arrow.svg'

/**
 * 조회 조건 드롭다운 (Figma 1:17988~1:17992 트리거 + 1:18100 메뉴).
 *
 * 메뉴는 innogrid-ui DropdownMenu(체크형 항목, DDM-LAYOUT-CHECKBOX)를 쓰고,
 * 트리거만 직접 구현한다 — MCP 명세상 Select의 다중 선택은 칩 방식
 * (SEL-LAYOUT-MULTI-CHIP)이라 Figma의 "라벨 + N 선택됨" 필드 표현이 불가하다
 * (research D-2). 다중 선택 체크 시 메뉴가 닫히지 않도록 onSelect에서
 * preventDefault 한다.
 */
type FilterDropdownProps = {
  label: string
  options: FilterOption[]
  /** 옵션 로딩·실패 중 트리거 비활성(GPU-DASHBOARD-API-UI-DIFF-021) */
  disabled?: boolean
} & (
  | {
      multiple?: false
      value: string | undefined
      onChange: (value: string | undefined) => void
    }
  | {
      multiple: true
      values: string[]
      onChange: (values: string[]) => void
      /** "전체 유형" 같은 전체 선택 행의 라벨 */
      allLabel: string
    }
)

export default function FilterDropdown(props: FilterDropdownProps) {
  const { label, options, disabled = false } = props
  const [open, setOpen] = useState(false)

  const keepMenuOpen = (event: Event) => event.preventDefault()

  let menus: DropdownMenuData[]
  let display: ReactNode

  if (props.multiple === true) {
    const { values, onChange, allLabel } = props
    const allChecked =
      values.length === options.length ? true : values.length === 0 ? false : 'indeterminate'

    menus = [
      {
        label: allLabel,
        checked: allChecked,
        onCheckedChange: (checked) =>
          onChange(checked ? options.map((option) => option.value) : []),
        onSelect: keepMenuOpen,
        hasSeparator: true,
      },
      ...options.map(
        (option): DropdownMenuData => ({
          label: option.label,
          checked: values.includes(option.value),
          onCheckedChange: (checked) =>
            onChange(
              checked
                ? [...values, option.value]
                : values.filter((value) => value !== option.value),
            ),
          onSelect: keepMenuOpen,
        }),
      ),
    ]

    display =
      values.length > 0 ? (
        <>
          <span className="font-semibold text-status-positive">{values.length}</span>
          <span className="text-gray-600"> 선택됨</span>
        </>
      ) : (
        <span className="text-gray-200">선택해주세요.</span>
      )
  } else {
    const { value, onChange } = props
    menus = options.map(
      (option): DropdownMenuData => ({
        label: option.label,
        onSelect: () => onChange(option.value),
      }),
    )

    const selected = options.find((option) => option.value === value)
    display =
      selected !== undefined ? (
        <span className="text-gray-600">{selected.label}</span>
      ) : (
        <span className="text-gray-200">선택해주세요.</span>
      )
  }

  return (
    <DropdownMenu menus={menus} open={open} onOpenChange={setOpen} align="start" modal={false}>
      <button
        type="button"
        disabled={disabled}
        className={`flex h-8 w-[180px] items-center gap-2.5 rounded-[4px] border bg-white pl-3 pr-2.5 disabled:cursor-not-allowed disabled:bg-gray-10 ${
          open ? 'border-gray-600' : 'border-gray-75'
        }`}
      >
        <span className="shrink-0 text-[13px] font-medium text-gray-300">{label}</span>
        <span className="min-w-0 flex-1 truncate text-left text-[13px] font-medium">{display}</span>
        <img src={dropdownArrow} alt="" className="size-4 shrink-0" />
      </button>
    </DropdownMenu>
  )
}
