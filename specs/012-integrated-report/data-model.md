# Data Model: 통합 보고서 UI

모든 타입은 `src/features/integrated-report/types/report.ts`에 정의한다. API 미연동 — 화면 ViewModel + fixture 전용이며 request/response 모델을 만들지 않는다.

## Union 타입

```text
ReportKind      = 'openstack' | 'vmware'          // 종류 — 라벨 OpenStack/VMware (research R-5 유추, API 연동 시 서버 enum으로 교체)
ReportFrequency = 'daily' | 'monthly' | 'yearly'  // 주기 — 라벨 일간/월간/연간 (Figma 확정)
ReportResourceType = 'server' | 'virtualServer'   // 유형 — 라벨 서버 보고서/가상서버 보고서 (카드 표본 확정)
```

라벨 맵(`KIND_LABELS`·`FREQUENCY_LABELS`·`RESOURCE_TYPE_LABELS`)과 카드 유형 표시(`formatReportTypeLine` → "[월간] 서버 보고서")는 `model/reportPresentation.ts`.

## IntegratedReport (보고서 1건)

| 필드 | 타입 | 설명 |
|------|------|------|
| id | string | 고유 ID (fixture: `report-01`…, 생성 시 `report-<timestamp>`) |
| title | string | 제목(사용자 입력 자유 텍스트) |
| kind | ReportKind | 종류 |
| frequency | ReportFrequency | 주기 |
| periodStart | string | 조회 기간 시작 `YYYY-MM-DD` |
| periodEnd | string | 조회 기간 종료 `YYYY-MM-DD` |
| resourceType | ReportResourceType | 유형 |
| targetIds | string[] | 대상 자원 leaf id 목록(≥1) |
| includeCharts | boolean | 차트 포함 여부 |
| author | string | 작성자 (fixture 'superadmin', 생성 시 고정값) |
| createdAtText | string | 생성 일시 — 카드 `YYYY-MM-DD`, 문서 `YYYY-MM-DD HH:mm:ss`는 createdAtFullText |
| createdAtFullText | string | 문서 메타용 생성일자 |
| overview | ReportUsageRow[] | 01 개요 표 |
| serverInfo | ReportKeyValue[] | 02 서버정보 — 초기 fixture 전부 [] (R-7, 빈 상태 렌더) |
| resourceStatuses | ReportUsageRow[] | 03 자원 현황 표 |
| dailyUsages | ReportDailyUsageGroup[] | 04 일별 사용 현황(대상별) |
| resourceUsageSeries | ReportChartGroup[] | 05 개별 리소스 차트(대상별) — includeCharts=false면 [] |

## 하위 구조

```text
ReportUsageRow      { label: string; total: string; used: string; usageRate: string }
                    // 컬럼: 구분/전체/사용량/사용률 — 값은 표시 문자열(0대, 0 Core, 0%)

ReportKeyValue      { label: string; value: string }

ReportDailyUsageGroup {
  targetName: string                 // 카드 헤더 (예: 192.168.180.81)
  rows: ReportDailyUsageRow[]        // 날짜 행
  average: ReportDailyUsageRow       // '평균' 요약 행(파란 하이라이트) — label '평균'
}
ReportDailyUsageRow { label: string; cpuAvg: string; cpuMax: string; memAvg: string; memMax: string; diskAvg: string; diskMax: string }
                    // 컬럼: 구분/CPU 평균/CPU 최대/메모리 평균/메모리 최대/디스크 평균/디스크 최대

ReportChartGroup    { targetName: string; charts: ReportChart[] }   // 2열 그리드
ReportChart         { id: string; title: string; points: ReportChartPoint[]; seriesNames: string[] }  // 최대 3계열
ReportChartPoint    { category: string; values: number[] }          // category '01일'…, values는 seriesNames 순서
```

LineChart 배선: points → `{ category, [seriesName]: value }` 형태로 변환, `valueConfig` 색은 `CHART_COLORS.light[i]`.

## ReportDraft (생성/수정 폼 상태)

| 필드 | 타입 | 초기값(create) |
|------|------|-----------------|
| kind | ReportKind \| null | null |
| frequency | ReportFrequency \| null | null |
| startDate | Date \| null | null |
| endDate | Date \| null | null |
| title | string | '' |
| resourceType | ReportResourceType \| null | null |
| targetIds | string[] | [] |
| includeCharts | boolean \| null | null |

- edit 모드: `draftFromReport(report)`로 프리필(010 draftFromPolicy 선례).
- 검증(`validateDraft`): 7필드 필수 + targetIds ≥ 1 + startDate ≤ endDate. 오류는 필드별 문구 맵. Figma에 없는 형식 규칙 금지.
- 저장 변환: `createReport(draft)`는 메타 + 본문 fixture 템플릿 생성(결정적 — R-9), `updateReport(id, draft)`는 메타만 갱신·본문 유지.

## ReportTargetNode (대상 트리 fixture)

```text
ReportTargetNode { id: string; name: string; children?: ReportTargetNode[] }
```

- `mocks/reportTargets.ts`: Figma 표본 5그룹 — Openstack-GPU, Openstack-B팜(cm-nfs, cm-web), Openstack_LB, vcenter-43, vcenter-90 (+ 각 그룹 자식 2~3개 보강, leaf만 대상 선택).
- Tree 배선: `createTreeAdapter({ id: 'id', label: 'name', children: 'children' })`, `checkable`, controlled `checked=draft.targetIds`, `parentNodeCheckable`(부모 체크 시 하위 일괄 — Figma 부분선택 표본과 부합), targetIds에는 leaf id만 저장(onChangeChecked 결과에서 leaf 필터).

## Repository 인터페이스 (contracts C-1)

```text
ReportRepository {
  listReports(): IntegratedReport[]          // 안정 스냅샷(참조 유지)
  getReportById(id: string): IntegratedReport | null
  createReport(draft: ValidReportDraft): IntegratedReport
  updateReport(id: string, draft: ValidReportDraft): IntegratedReport | null
  removeReport(id: string): void
  subscribe(listener: () => void): () => void
}
```

- 구현: `fixtureReportRepository`(module-scope 상태, 동기). 페이지 단일 주입 지점: `const reportRepository: ReportRepository = fixtureReportRepository`.
- 구독: `useSyncExternalStore(subscribe, listReports)` — 세션 내 변경 즉시 반영, 새로고침 시 초기 fixture로 리셋(FR-013 비보장 명시).

## 초기 fixture (mocks/reports.ts)

- 5건(Figma 목록 표본): 제목 "[VMware] 서버 보고서"/"가상서버"/"openstack"×3, 유형·주기·기간·생성일 표본 값. 첫 건은 상세 표본(10:95554)과 정합: 기간 2025-07-01~31, 작성자 superadmin, 생성일자 2025-07-31 05:26:39, 개요·자원현황 4행(0 값), serverInfo [], 일별 11행+평균, 차트 2×2(rate/avg_usage 3계열, 0~100).
- 전체 건수·카드 수는 배열 길이에서 파생(하드코딩 금지).
