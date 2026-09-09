import { Progress } from '@innogrid/ui'
import { ipUsagePercent } from '../model/ipUsage'

interface IpUsageIndicatorProps {
  used: number | null
  total: number | null
  /** 서버 제공 이용률(소수). 있으면 버림해 사용, 없으면 used/total 계산 */
  usagePercent?: number
  /** 세트 폭(px). 기본 200(Figma 테이블_좌우 세트) — 좁은 테이블 컬럼에서는 줄인다. */
  width?: number
}

/**
 * IP 주소 이용률 표시 (Figma 1:46105 등 — "사용 / 전체"·백분율·진행 막대 조합).
 * 목록 테이블 셀·하단 패널·상세 정보 카드 3곳에서 동일하게 쓰인다.
 * Progress는 막대만 제공하므로 라벨 행은 직접 구성한다(005 R-7).
 */
export default function IpUsageIndicator({ used, total, usagePercent, width = 200 }: IpUsageIndicatorProps) {
  // SUBNET-API-UI-DIFF-019: 서버 미제공(null)은 0으로 위장하지 않고 "-"만 표시(막대 없음)
  if (used === null || total === null) {
    return (
      <div className="flex flex-col gap-1.5" style={{ width }}>
        <span className="text-[13px] font-medium text-gray-300">-</span>
      </div>
    )
  }
  // NETWORK-ZONE-API-UI-DIFF-006: Figma 14/254=5%(버림) ↔ 서버 usagePercent 27.56 → floor·0~100 보정. 서버 값 없으면 used/total(total≤0 → 0).
  //   큰 주소 개수: 안전 정수 범위를 넘으면 라벨은 원문 그대로(Number 문자열화)이며 CIDR로 재계산하지 않는다.
  const percent =
    usagePercent !== undefined && Number.isFinite(usagePercent)
      ? Math.min(100, Math.max(0, Math.floor(usagePercent)))
      : ipUsagePercent(used, total)
  return (
    // 셀 래퍼가 콘텐츠 폭으로 줄어들지 않도록 고정 폭이 필요하다(005 검증).
    // 폭은 배치 컨텍스트에 따라 런타임 값이라 inline style을 쓴다(styling rule 예외).
    <div className="flex flex-col gap-1.5" style={{ width }}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-gray-300">
          {Number.isSafeInteger(used) ? used : String(used)} / {Number.isSafeInteger(total) ? total : String(total)}
        </span>
        <span className="text-[13px] font-medium text-gray-600">{percent}%</span>
      </div>
      <Progress value={percent} color="#0066FF" customSize={{ width: '100%', height: 4 }} />
    </div>
  )
}
