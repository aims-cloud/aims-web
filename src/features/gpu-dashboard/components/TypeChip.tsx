import type { GpuAllocationType } from '../types/dashboard'

/**
 * GPU 유형 칩 (Figma 1:18093 "카탈로그_소프트웨어_칩").
 *
 * innogrid-ui Badge를 검토했으나 사용하지 않는다 — Badge는 color 7종·형태가
 * 고정(className/style 미지원)이라 Figma의 pill형(bg gray-25, 11px 유형별 글자색)을
 * 재현할 수 없다. 근거: specs/003-gpu-dashboard/research.md R-003, R-005.
 */
const TYPE_TEXT_CLASS: Record<GpuAllocationType, string> = {
  PassThrough: 'text-brand',
  MIG: 'text-chip-mig',
  vGPU: 'text-brand',
}

interface TypeChipProps {
  type: GpuAllocationType
}

export default function TypeChip({ type }: TypeChipProps) {
  return (
    <span
      className={`flex h-[18px] items-center justify-center rounded-[20px] bg-gray-25 px-2 pb-px text-[11px] font-medium ${TYPE_TEXT_CLASS[type]}`}
    >
      {type}
    </span>
  )
}
