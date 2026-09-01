import { Progress } from '@innogrid/ui'
import { ipUsagePercent } from '../model/ipUsage'

interface IpUsageIndicatorProps {
  used: number
  total: number
  /** 세트 폭(px). 기본 200(Figma 테이블_좌우 세트) — 좁은 테이블 컬럼에서는 줄인다. */
  width?: number
}

/**
 * IP 주소 이용률 표시 (Figma 1:46105 등 — "사용 / 전체"·백분율·진행 막대 조합).
 * 목록 테이블 셀·하단 패널·상세 정보 카드 3곳에서 동일하게 쓰인다.
 * Progress는 막대만 제공하므로 라벨 행은 직접 구성한다(005 R-7).
 */
export default function IpUsageIndicator({ used, total, width = 200 }: IpUsageIndicatorProps) {
  const percent = ipUsagePercent(used, total)
  return (
    // 셀 래퍼가 콘텐츠 폭으로 줄어들지 않도록 고정 폭이 필요하다(005 검증).
    // 폭은 배치 컨텍스트에 따라 런타임 값이라 inline style을 쓴다(styling rule 예외).
    <div className="flex flex-col gap-1.5" style={{ width }}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-gray-300">
          {used} / {total}
        </span>
        <span className="text-[13px] font-medium text-gray-600">{percent}%</span>
      </div>
      <Progress value={percent} color="#0066FF" customSize={{ width: '100%', height: 4 }} />
    </div>
  )
}
