import type { ReactNode } from 'react'

/**
 * 폼 섹션 (Figma 13:168088 — bullet 헤더 + 필드 그리드, specs/020 ui-contract §7).
 * SectionTitle 시각은 알람 선례를 로컬 복제(6px dot + semibold —
 * cross-feature import 금지 규칙).
 */
export default function PhysicalAssetFormSection({
  title,
  columns = 2,
  children,
}: {
  title: string
  /** 자산 정보 섹션만 1열 full width(Figma) */
  columns?: 1 | 2
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-gray-900" />
        <h3 className="text-[15px] font-semibold text-gray-900">{title}</h3>
      </div>
      <div
        className={
          columns === 2 ? 'grid grid-cols-2 gap-x-2.5 gap-y-5' : 'flex flex-col gap-5'
        }
      >
        {children}
      </div>
    </section>
  )
}

/** 필드 라벨 — Figma에 필수 표시가 없어 required 마커를 추가하지 않는다(FR-013). */
export function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className="text-[13px] font-semibold text-gray-900">
      {children}
    </label>
  )
}
