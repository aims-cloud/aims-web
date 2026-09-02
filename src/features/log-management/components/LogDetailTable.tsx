import KeyValueTable from '../../../shared/components/KeyValueTable'
import type { LogEntry } from '../types/log'
import { displayValue, formatUser } from '../model/logPresentation'
import LogResultBadge from './LogResultBadge'

interface LogDetailTableProps {
  entry: LogEntry
}

/**
 * 로그 상세 KV 9항목 (Figma 10:37545 하단 패널 = 10:40760 상세 정보 — 공용).
 * 마지막 '설명' 단일 행은 전체 폭(테이블_좌우 패턴 — shared KeyValueTable
 * fullWidthLastRow, 011 R-4).
 */
export default function LogDetailTable({ entry }: LogDetailTableProps) {
  return (
    <KeyValueTable
      fullWidthLastRow
      items={[
        { label: '화면', value: displayValue(entry.screen) },
        { label: '사용자', value: formatUser(entry) },
        { label: '접속 IP', value: entry.accessIp },
        { label: '작업', value: entry.action },
        { label: '내용', value: entry.content },
        { label: '결과', value: <LogResultBadge result={entry.result} /> },
        { label: '생성 일시', value: entry.createdAtText },
        { label: '완료 일시', value: displayValue(entry.completedAtText) },
        { label: '설명', value: displayValue(entry.description) },
      ]}
    />
  )
}
