import { Button } from '@innogrid/ui'
import { CONSOLE_API_NOTICE, CONSOLE_NOTICE, DISABLED_TITLE_API } from '../../model/openstackServerPresentation'

/**
 * 콘솔 탭 (Figma 608:194566 — 회색 패널 중앙 문구 + "연결" 버튼, specs/028 US6·FR-051).
 * 실제 콘솔 연결은 API 연동 단계 범위다. 새 창·iframe·가짜 터미널을 열지 않고 버튼은 비활성이다.
 * innogrid-ui에 대응 패널 컴포넌트가 없어 레이아웃만 Tailwind로 구성한다(헌장 I 예외, plan 보고 항목).
 */
export default function ConsoleTab() {
  return (
    <div className="mt-2 flex min-h-[450px] flex-col items-center justify-center gap-4 rounded-md bg-gray-10">
      <p className="text-[14px] font-medium text-gray-900">{CONSOLE_NOTICE}</p>
      <Button color="secondary" disabled title={DISABLED_TITLE_API}>
        연결
      </Button>
      <p className="text-[13px] text-gray-300">{CONSOLE_API_NOTICE}</p>
    </div>
  )
}
