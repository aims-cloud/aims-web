/**
 * 우측 컨텍스트 상단 헤더 (Figma 10:44160 컨텐츠_헤더_large).
 * "{선택 대상} · {상위 경로}" — 경로 구분자는 텍스트로 렌더한다(FR-008).
 */
interface ContextHeaderProps {
  title: string
  path: string[]
}

export default function ContextHeader({ title, path }: ContextHeaderProps) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 border-b border-gray-50 bg-white px-4">
      <span className="text-sm font-semibold text-gray-900">{title}</span>
      <div className="flex items-center gap-[3px]">
        {path.map((segment, index) => (
          <span key={`${segment}-${index}`} className="flex items-center gap-[3px]">
            {index > 0 && <span className="text-[13px] font-medium text-gray-300">&gt;</span>}
            <span className="text-[13px] font-medium text-gray-300">{segment}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
