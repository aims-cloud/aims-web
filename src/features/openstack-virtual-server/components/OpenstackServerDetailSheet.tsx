import KeyValueTable from '../../../shared/components/KeyValueTable'
import type { OsServer } from '../types/openstackServer'
import { buildDetailItems } from './OpenstackServerDetailItems'

/**
 * 2열 정의 리스트 + 전체 폭 설명·태그 (Figma 테이블_좌우 608:181522).
 * KeyValueTable은 2쌍/행이라 설명·태그를 각각 단일 행 전체 폭으로 그리기 위해
 * `fullWidthLastRow`를 가진 테이블을 항목마다 하나씩 이어 붙인다(tasks T026).
 */
export default function OpenstackServerDetailSheet({ server }: { server: OsServer }) {
  const { pairs, fullRows } = buildDetailItems(server)
  return (
    <div className="flex flex-col [&>div+div]:border-t-0">
      <KeyValueTable items={pairs} />
      {fullRows.map((item) => (
        <KeyValueTable key={item.label} items={[item]} fullWidthLastRow />
      ))}
    </div>
  )
}
