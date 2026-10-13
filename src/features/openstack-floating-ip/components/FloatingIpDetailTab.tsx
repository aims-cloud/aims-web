import KeyValueTable, { type KeyValueItem } from '../../../shared/components/KeyValueTable'

/**
 * 하단 상세 탭 — 2열 정의 리스트 4행 7항목 (Figma 611:25251 테이블_좌우, specs/032 ui-contract §2.3, plan D-15).
 * 항목이 홀수(7개)라 마지막 설명 행은 fullWidthLastRow로 전폭 표시한다(Figma 4행째 우열 없음).
 */
export default function FloatingIpDetailTab({ items }: { items: KeyValueItem[] }) {
  return (
    <div className="pt-2">
      <KeyValueTable items={items} fullWidthLastRow />
    </div>
  )
}
