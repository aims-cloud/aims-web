# UI Contract: 자원 탐색기

**Date**: 2026-09-01 | 컴포넌트 간 props 계약. 타입 상세는 [data-model.md](../data-model.md).

## 페이지

### ResourceExplorerPage (`src/pages/ResourceExplorerPage.tsx`)

- 상태: `selectedId: string`(초기값 = 노드 그룹 id — spec Q3), 그 외 없음
- 역할: ExplorerTreePanel + (kind 해석 → 우측 화면 컴포넌트) 조합. `resolveExplorerTarget(selectedId)`(model/explorerTree.ts)로 kind·defined·경로를 얻는다
- kind→화면: role→RoleOverview / resource-group(노드)→NodeGroupOverview / resource(node)→NodeOverview / metric-category·metric-item(정의됨)→각 Overview·Detail / defined=false→ContextHeader+빈 상태(FR-029)

## 트리·공통

| 컴포넌트 | Props | 비고 |
|---|---|---|
| ExplorerTreePanel | `selectedId: string`, `onSelect(id: string)` | Tree(adapter, selectMode 'all', autoCollapseOthers false, treeNodeIcon, title "자원") 래퍼. 데이터는 내부에서 fixture 사용 |
| ContextHeader | `title: string`, `path: string[]` | "노드 · 역할 A > Openstack-GPU" (FR-008) |
| SectionCard | `title: string`, `size?: 'large' \| 'small'`, `headerRight?: ReactNode`, `children` | 컨텐츠_헤더 + 본문 박스 (R-06-3) |
| PillTabs | `options: { label: string; value: string }[]`, `value: string`, `onChange(value)` | 탭_xsmall pill (R-06-2) |
| MetricCard | `icon?: ReactNode`, `label: string`, `value: ReactNode`, `caption?: string`, `alert?: 'warning' \| 'critical'` | 지표·상태 카드 (R-06-1). caption="Free: 120 GB / Total: 500 GB" 등 |
| GaugeCell | `percent: number`, `detail?: string` | "14 / 254" + "5%" + 4px 바 (R-06-5) |
| NodeStatusBadge | `status: NodeStatus` | running=important·stop=neutral·error=error |
| AlarmLevelBadge | `level: AlarmLevel` | critical=error·warning=warning·info=important (R-12b 렌더 확정) |

## US2 — 노드 그룹

| 컴포넌트 | Props | 비고 |
|---|---|---|
| NodeGroupOverview | `nodes: NodeSummaryViewModel[]`, `onSelectNode(id)` | 카드 4(집계)+Top5+NodeListSection. 탭(개요/알람)은 Tabs로 상위에서 구성 |
| NodeTopFive | `nodes`, (내부: metricKey PillTabs 상태) | 지표별 non-null 상위 5 + "미수집" 행 채움(FR-011) |
| NodeListSection | `nodes`, `onSelectNode(id)`, `title: string` | US8 "배포영역" 섹션 재사용(title만 다름). 상태 필터+검색 사전 필터링(R-04), 이름 클릭 → onSelectNode(FR-013) |

## US3~US5

| 컴포넌트 | Props | 비고 |
|---|---|---|
| NodeOverview | `detail: NodeDetailViewModel` | Tabs 5종 — 개요 외 4탭은 EmptyTabContent(FR-024) |
| CpuOverview | `items: CpuItemViewModel[]`, `cards` | Tabs [개요·모니터링] — 모니터링은 MonitoringTab |
| FileSystemOverview | `items`, `cards`, `onSelectItem(id)` | 마운트 경로 링크 → 트리 선택 전환(FR-020) |
| FileSystemDetail / GpuOverview / GpuDetail | 각 ViewModel | GpuHealthSummary 포함(FR-019) |
| MonitoringTab | `series: MetricSeriesViewModel[]` | DateField(datetime range, 표시만)+Switch(조작 가능, 동작 없음)+IconButton(refresh)+LineChart 그리드+카드별 DropdownMenu 2항목(FR-021·022·025) |

## US6~US8

| 컴포넌트 | Props | 비고 |
|---|---|---|
| AlarmHistoryTab | `items: AlarmHistoryViewModel[]` | 레벨 필터+검색 사전 필터링, 기간·날짜는 표시만(FR-026), 확인 버튼 no-op(FR-023) |
| AlarmPolicyTab | `policies: AlarmPolicyViewModel[]` | useMultiSelect 체크, 버튼 4종 표시만(FR-027), 대상 자원 수 클릭 → PolicyTargetModal |
| PolicyTargetModal | `policy: AlarmPolicyViewModel \| null`, `onClose()` | null이면 미마운트(리셋 패턴). 취소·확인·X 모두 onClose(US7-3) |
| RoleOverview | `summary: RoleSummaryViewModel`, `nodes`, `onSelectNode(id)` | 카드 8 + 빈 차트 카드 2(FR-028) + NodeListSection("배포영역") |

## 라우터 (기존 파일 수정 — 유일)

```
src/app/router.tsx
+ pageElements['/observability/resource-explorer'] = <ResourceExplorerPage />
+ pageHandles['/observability/resource-explorer'] = { breadcrumb: ['CMP','관측','자원 탐색기'], title: '자원 탐색기' }
```

## 계약 불변 조건

1. `features/resource-explorer`는 다른 feature를 import하지 않는다.
2. 알람 fixture의 nodeId는 반드시 노드 fixture에 존재한다(컨텍스트 필터 정합).
3. 노드 목록의 모든 이름 링크 대상은 트리에서 선택 가능한 resource 노드다(FR-030).
4. Figma 임시 asset URL은 어떤 파일에도 남지 않는다(R-10).
5. 데이터 변경으로 오인될 표시(성공 토스트·확인 상태 전환)를 만들지 않는다(SC-004).
