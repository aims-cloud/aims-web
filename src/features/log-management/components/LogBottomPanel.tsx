import { Button, Tabs } from '@innogrid/ui'
import { classifyDetailError, useAuditLogDetail } from '../api/auditLogQueries'
import { DETAIL_ERROR_MESSAGES } from '../model/logPresentation'
import LogDetailTable from './LogDetailTable'

interface LogBottomPanelProps {
  logId: string
  onClickDetail: (logId: string) => void
}

/**
 * 행 선택 시 나타나는 하단 패널 (Figma 10:38992 — 탭_small '상세' 1개 + 우측 "상세 보기").
 *
 * LOG-API-UI-DIFF-002 (specs/011-log-management/api-ui-differences.md)
 * 화면: 패널에 접속 IP·"이름 (id)" 포함 9항목 표시
 * Swagger: 목록 응답에 userId·clientIp 없음. getAuditLog 가 "하단 상세 패널과 상세 페이지 공용"으로 명시
 * 처리: 선택 행의 logId 로 상세 query 를 호출(상세 페이지와 동일 key → 캐시 공유). 로딩·오류·정상 3상태
 * 제한: 목록 행 값으로 패널을 부분 표시하거나 접속 IP 를 "-" 로 채우지 않는다
 */
export default function LogBottomPanel({ logId, onClickDetail }: LogBottomPanelProps) {
  const detail = useAuditLogDetail(logId)

  let content: React.ReactNode
  if (detail.isPending) {
    content = <p className="text-[13px] font-medium text-gray-600">상세 정보를 불러오는 중입니다.</p>
  } else if (detail.isError) {
    content = (
      <p role="alert" className="text-[13px] font-medium text-gray-600">
        {DETAIL_ERROR_MESSAGES[classifyDetailError(detail.error)]}
      </p>
    )
  } else {
    content = <LogDetailTable entry={detail.data} />
  }

  return (
    <div className="relative">
      <Tabs
        labels={['상세']}
        components={[
          <div key="detail" className="pt-4">
            {content}
          </div>,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(logId)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
