import resourceIcon from '../assets/resource-vmware.svg'

interface ResourceTypeCellProps {
  resourceType: string
}

/**
 * 리소스 종류 셀 (Figma 16:189443 — 소프트웨어 아이콘 24px 컨테이너(16px svg) + 텍스트).
 * 아이콘은 Figma 원본 asset(연구 R-1c).
 */
export default function ResourceTypeCell({ resourceType }: ResourceTypeCellProps) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="flex size-6 shrink-0 items-center justify-center">
        <img src={resourceIcon} alt="" className="size-4" />
      </span>
      <span className="truncate text-[13px] font-medium text-gray-600">{resourceType}</span>
    </div>
  )
}
