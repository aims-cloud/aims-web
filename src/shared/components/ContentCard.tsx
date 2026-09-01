import type { ReactNode } from 'react'

interface ContentCardProps {
  title: string
  children: ReactNode
}

/**
 * 헤더가 있는 컨텐츠 카드 (Figma 컨텐츠_헤더 1:44271).
 * innogrid-ui에 대응 컴포넌트가 없어 직접 구현한다
 * (research.md R-8 — MCP 46종·설치본 export 전수 대조로 부재 확인).
 */
export default function ContentCard({ title, children }: ContentCardProps) {
  return (
    <div className="w-full overflow-clip rounded-md border border-gray-75 bg-white">
      <div className="flex h-11 items-center border-b border-gray-50 px-4">
        <span className="text-sm font-semibold text-gray-900">{title}</span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}
