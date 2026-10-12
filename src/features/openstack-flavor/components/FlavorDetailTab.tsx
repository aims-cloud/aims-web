import KeyValueTable, { type KeyValueItem } from '../../../shared/components/KeyValueTable'

/**
 * 하단 상세 탭 — 2열 정의 리스트 5행 (Figma 609:12426 테이블_좌우, specs/029 ui-contract §2.3).
 * 항목은 화면 모델의 detailItems(10개, 짝수)이므로 fullWidthLastRow가 필요 없다.
 */
export default function FlavorDetailTab({ items }: { items: KeyValueItem[] }) {
  return (
    <div className="pt-2">
      <KeyValueTable items={items} />
    </div>
  )
}
