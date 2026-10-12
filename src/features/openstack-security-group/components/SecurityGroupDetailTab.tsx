import KeyValueTable, { type KeyValueItem } from '../../../shared/components/KeyValueTable'

/**
 * 하단 상세 탭 — 2열 정의 리스트 2행 (Figma 611:21873 테이블_좌우, specs/031 ui-contract §2.3).
 * 항목은 화면 모델의 detailItems(4개, 짝수)이므로 fullWidthLastRow가 필요 없다.
 */
export default function SecurityGroupDetailTab({ items }: { items: KeyValueItem[] }) {
  return (
    <div className="pt-2">
      <KeyValueTable items={items} />
    </div>
  )
}
