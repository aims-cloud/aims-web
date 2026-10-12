import { useMemo } from 'react'
import { Button, type ColDef } from '@innogrid/ui'
import { RULE_COLUMN_LABELS } from '../model/detailTabs'
import { DISABLED_TITLE_UNDEFINED, EMPTY_RULES_MESSAGE, EMPTY_SEARCH_MESSAGE } from '../model/openstackSecurityGroupPresentation'
import { ruleSearchFields } from '../model/securityGroupRuleView'
import type { OsSecurityGroupRuleView } from '../types/openstackSecurityGroup'
import SecurityGroupTabTable from './SecurityGroupTabTable'
import SecurityGroupTabToolbar from './SecurityGroupTabToolbar'
import { useTabTableState } from './tabs/useTabTableState'

const [ZONE, DIRECTION, ETHER_TYPE, IP_PROTOCOL, PORT_RANGE, REMOTE_IP_PREFIX, REMOTE_SECURITY_GROUP] = RULE_COLUMN_LABELS

/**
 * 보안 그룹 규칙 탭 (Figma 611:22384 하단 / 611:23962 하단 — 생성·삭제 + 구분선 + 검색 260 + 새로고침, 7컬럼,
 * specs/031 US3·FR-040~046). 하단 패널과 상세 페이지가 같은 컴포넌트를 쓴다(R-10).
 * 데이터는 화면 모델의 표시 행(toRuleView)이라 정렬·검색·셀이 모두 표시 문자열 기준이다(FR-042).
 * 생성·삭제는 결과 화면이 Figma에 없어 비활성 + title — onClick·모달·토스트·쓰기 메서드 없음(R-06, SG-DIFF-007, SC-005).
 * 체크박스 컬럼 없음(SG-DIFF-003).
 */
export default function SecurityGroupRulesTab({ rules }: { rules: readonly OsSecurityGroupRuleView[] }) {
  const state = useTabTableState(rules, ruleSearchFields)

  const columns = useMemo<ColDef<OsSecurityGroupRuleView>[]>(
    () => [
      { id: 'deploymentZone', header: ZONE, accessorKey: 'deploymentZone' },
      { id: 'direction', header: DIRECTION, accessorKey: 'direction' },
      { id: 'etherType', header: ETHER_TYPE, accessorKey: 'etherType' },
      { id: 'ipProtocol', header: IP_PROTOCOL, accessorKey: 'ipProtocol' },
      { id: 'portRange', header: PORT_RANGE, accessorKey: 'portRange' },
      { id: 'remoteIpPrefix', header: REMOTE_IP_PREFIX, accessorKey: 'remoteIpPrefix' },
      { id: 'remoteSecurityGroup', header: REMOTE_SECURITY_GROUP, accessorKey: 'remoteSecurityGroup' },
    ],
    [],
  )

  return (
    <div key={state.refreshKey} className="flex flex-col gap-4 pt-2">
      <SecurityGroupTabToolbar
        leading={
          <>
            <Button color="secondary" disabled title={DISABLED_TITLE_UNDEFINED}>
              생성
            </Button>
            <Button color="secondary" disabled title={DISABLED_TITLE_UNDEFINED}>
              삭제
            </Button>
          </>
        }
        onSearch={state.onSearch}
        onRefresh={state.onRefresh}
      />
      <SecurityGroupTabTable
        columns={columns}
        rows={state.filtered}
        getRowId={(row) => row.id}
        emptyMessage={state.searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_RULES_MESSAGE}
        pageResetKey={state.pageResetKey}
      />
    </div>
  )
}
