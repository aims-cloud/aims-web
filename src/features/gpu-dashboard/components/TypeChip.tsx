/**
 * GPU 유형 칩 (Figma 1:18093 "카탈로그_소프트웨어_칩").
 *
 * innogrid-ui Badge를 검토했으나 사용하지 않는다 — Badge는 color 7종·형태가
 * 고정(className/style 미지원)이라 Figma의 pill형(bg gray-25, 11px 유형별 글자색)을
 * 재현할 수 없다. 근거: specs/003-gpu-dashboard/research.md R-003, R-005.
 *
 * GPU-DASHBOARD-API-UI-DIFF-015: Figma 유형 3종 열거 ↔ 서버 `allocationType: string`(값 집합 미기재) →
 *   알려진 값은 기존 색, 그 외는 기본색으로 원값 표시. 값을 바꾸거나 숨기지 않는다.
 */
const TYPE_TEXT_CLASS: Record<string, string> = {
  PassThrough: 'text-brand',
  MIG: 'text-chip-mig',
  vGPU: 'text-brand',
}

interface TypeChipProps {
  type: string
}

export default function TypeChip({ type }: TypeChipProps) {
  const textClass = TYPE_TEXT_CLASS[type] ?? 'text-gray-600'
  return (
    <span
      className={`flex h-[18px] items-center justify-center rounded-[20px] bg-gray-25 px-2 pb-px text-[11px] font-medium ${textClass}`}
    >
      {type}
    </span>
  )
}
