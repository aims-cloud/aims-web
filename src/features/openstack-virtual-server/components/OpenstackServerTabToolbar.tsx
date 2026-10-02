import { useState } from 'react'
import { Button, IconButton, SearchInput } from '@innogrid/ui'
import { SEARCH_PLACEHOLDER } from '../model/openstackServerPresentation'

export interface TabToolbarAction {
  label: string
  /** Figma에 결과 화면이 없는 동작은 모두 비활성이다(FR-042). 안내는 title로 전달한다. */
  title: string
}

interface OpenstackServerTabToolbarProps {
  /** 비어 있으면 버튼 영역과 구분선을 그리지 않는다(파티션·액션 로그·행위 이력 탭) */
  actions: readonly TabToolbarAction[]
  onSearch: (keyword: string) => void
  onRefresh: () => void
}

/**
 * 상세 탭 공용 툴바 (Figma 608:182667·608:189601·608:190850 등, specs/028 ui-contract §3.1).
 * 버튼들 → 구분선 → 검색창 240 → 우측 새로고침. 새로고침은 부모가 key 재마운트로 입력값을 초기화한다.
 */
export default function OpenstackServerTabToolbar({ actions, onSearch, onRefresh }: OpenstackServerTabToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {actions.length > 0 && (
          <>
            <div className="flex items-center gap-1.5">
              {actions.map((action) => (
                <Button key={action.label} color="secondary" disabled title={action.title}>
                  {action.label}
                </Button>
              ))}
            </div>
            <div className="h-7 w-px bg-gray-75" />
          </>
        )}
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
          placeholder={SEARCH_PLACEHOLDER}
          customSize={{ width: 240 }}
        />
      </div>
      <IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh} />
    </div>
  )
}
