import type { ReactNode } from 'react'

/**
 * 회색 헤더 바 섹션 컨테이너 (Figma 10:44177·10:44191 컨텐츠_헤더_small).
 * shared/ContentCard는 흰 배경 large 헤더(44px·14px)라 표현이 달라
 * 별도 구현한다(research R-06-3 — 대응 innogrid-ui 컴포넌트 부재 기확인).
 * headerRight: 갱신 실패 배지 등 상태 표기 슬롯(Phase 2).
 */
interface SectionCardProps {
  title: string
  headerRight?: ReactNode
  children: ReactNode
}

export default function SectionCard({ title, headerRight, children }: SectionCardProps) {
  return (
    <div className="w-full overflow-clip rounded-md border border-gray-75 bg-white">
      <div className="flex h-[42px] items-center gap-2 border-b border-gray-50 bg-gray-10 px-4">
        <span className="text-[13px] font-semibold text-gray-900">{title}</span>
        {headerRight}
      </div>
      {children}
    </div>
  )
}
