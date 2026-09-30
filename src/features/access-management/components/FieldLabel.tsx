interface FieldLabelProps {
  children: string
  required?: boolean
}

// 입력 필드 라벨 — innogrid-ui Label 은 MCP 에 문서화되지 않아 사용하지 않는다(constitution I).
// 기존 feature 들과 동일한 로컬 복제(13px SemiBold + red 필수 마크).
export default function FieldLabel({ children, required = false }: FieldLabelProps) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}
