import { Button, Tabs } from '@innogrid/ui'
import type { LogEntry } from '../types/log'
import LogDetailTable from './LogDetailTable'

interface LogBottomPanelProps {
  entry: LogEntry
  onClickDetail: (entry: LogEntry) => void
}

/**
 * 행 선택 시 나타나는 하단 패널 (Figma 10:38992 — 탭_small '상세' 1개 +
 * 우측 "상세 보기"). Tabs에는 탭바 우측 슬롯이 없어 절대 배치(005·010 선례).
 */
export default function LogBottomPanel({ entry, onClickDetail }: LogBottomPanelProps) {
  return (
    <div className="relative">
      <Tabs
        labels={['상세']}
        components={[
          <div key="detail" className="pt-4">
            <LogDetailTable entry={entry} />
          </div>,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(entry)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
