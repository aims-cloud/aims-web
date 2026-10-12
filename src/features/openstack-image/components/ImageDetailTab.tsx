import KeyValueTable, { type KeyValueItem } from '../../../shared/components/KeyValueTable'

/**
 * 하단 상세 탭 — 2열 정의 리스트 4행 (Figma 611:20295 테이블_좌우, specs/030 ui-contract §2.3).
 * 항목은 화면 모델의 detailItems(8개, 짝수)이므로 fullWidthLastRow가 필요 없다.
 */
export default function ImageDetailTab({ items }: { items: KeyValueItem[] }) {
  return (
    <div className="pt-2">
      <KeyValueTable items={items} />
    </div>
  )
}
