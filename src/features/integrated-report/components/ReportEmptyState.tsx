import emptyDocIcon from '../assets/empty-doc.svg'
import emptyInfoBarIcon from '../assets/empty-info-bar.svg'

interface ReportEmptyStateProps {
  message: string
}

/**
 * 필드_상태 빈/오류 상태 (Figma 10:105362 — 문서+ⓘ 아이콘 36px + 문구 13px gray-300).
 * 미리보기 미선택·미존재 reportId·섹션 데이터 없음이 공용한다(FR-007·009·010).
 * 아이콘은 Figma 원본 asset 조합 — design context 구조 그대로(직접 벡터 작성 금지).
 */
export default function ReportEmptyState({ message }: ReportEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="flex size-9 items-center justify-center">
        <div className="relative h-7 w-[26px]">
          <img src={emptyDocIcon} alt="" className="absolute left-0 top-0 h-[25px] w-5" />
          <div className="absolute left-3 top-3.5 flex size-3.5 items-center justify-center rounded-full bg-gray-100">
            <img src={emptyInfoBarIcon} alt="" className="h-2 w-0.5" />
          </div>
        </div>
      </div>
      <p className="text-[13px] font-medium text-gray-300">{message}</p>
    </div>
  )
}
