import resourceTypeIcon from '../assets/resource-type.svg'

interface ResourceTypeCellProps {
  label: string
}

/**
 * 타입 셀 — 소프트웨어 아이콘 + 라벨 (Figma 10:113885, 013 ResourceTypeCell 구조).
 * 아이콘은 Figma 원본과 glyph 동일 확인된 기존 asset 복사본(research R-1c-4 —
 * 이름만 같은 임의 아이콘 금지).
 */
export default function ResourceTypeCell({ label }: ResourceTypeCellProps) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="flex size-6 shrink-0 items-center justify-center">
        <img src={resourceTypeIcon} alt="" className="size-4" />
      </span>
      <span className="truncate text-[13px] font-medium text-gray-600">{label}</span>
    </div>
  )
}
