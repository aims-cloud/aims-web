import type { RecipientType } from '../types/alarm'

/**
 * 개인/조직 미니 칩 (Figma 카탈로그_소프트웨어_칩 — 18px, gray-25 배경,
 * 개인 orange(#F5670F)·조직 brand(#268EFF) 11px 텍스트).
 * Badge는 크기·색 대응 불가라 직접 구현한다(plan Complexity, 003 TypeChip 선례).
 */
const TYPE_STYLES: Record<RecipientType, { label: string; textClass: string }> = {
  person: { label: '개인', textClass: 'text-chip-person' },
  organization: { label: '조직', textClass: 'text-brand' },
}

interface RecipientTypeChipProps {
  type: RecipientType
}

export default function RecipientTypeChip({ type }: RecipientTypeChipProps) {
  const style = TYPE_STYLES[type]
  return (
    <span className={`inline-flex h-[18px] shrink-0 items-center rounded-full bg-gray-25 px-2 text-[11px] font-medium ${style.textClass}`}>
      {style.label}
    </span>
  )
}
