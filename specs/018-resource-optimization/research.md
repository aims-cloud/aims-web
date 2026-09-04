# Research: 자원 최적화 진단 UI (018-resource-optimization)

**Date**: 2026-09-04 | **Input**: spec.md, Figma 4노드(동일 페이지 상태), @innogrid/ui@0.0.54 설치 d.ts(권위), 기존 003/009/012/013 구현

## R-1. Figma 판독 (fileKey PuiZBVgfA7nUCKunjFessY — 4노드 = 동일 페이지의 상태)

### R-1a. 기본 화면 13:121602

- breadcrumb `CMP > 지능형 예측 진단 > 자원 최적화 진단`, 제목 "자원 최적화 진단". LNB 자원 최적화 진단 활성.
- 좌측 분류 패널(~296px): 아이콘+"분류" 헤더, 검색창(placeholder "플레이스 홀더" — 오기 확정, Clarifications), 트리: `Openstack-GPU(>)`, `openstack-200`(펼침) → `• cm-nfs`(파란 선택)·`• cm-web`, `openstack-50(>)`, `Openstack-B팜(>)`, `Openstack-GPU(>)`, `vcenter-43(>)`, `vcenter-90(>)`. leaf는 dot 마커, 그룹은 chevron.
- 우측 전체가 하나의 카드(border): 상단 헤더 행 `[cm-nfs] 인프라 증설 예측`(border-bottom) → 정보 행: `분석시간` 초록(#31ab17) outline pill + `2026. 02. 19 00:10:14`, `예측기간` 파랑(#268eff) outline pill + `2026. 02. 20 ~ 2026. 03. 21`, 우측 끝 설정(슬라이더 모양) 아이콘 버튼.
- 3개 metric 서브카드(CPU/메모리/디스크 공간) 세로 배치 — 각각: 제목 헤더 행(border-bottom), 본문 2단: 좌(~190px) `인프라 증설 시점 예측 ⓘ` 라벨 + 큰 파란 값(`279일`/`14일`/`365+일`) + 하단 구분선 + `사용률  36.92%`(우측 정렬 bold) 행 / 우 `인프라 자원 사용률 예측 그래프 ⓘ` + 라인 차트.
- 차트: Y 0~100(25 간격 점선 그리드), X `12.12`~`12.30`(2일 간격 라벨), 실제=진회색 실선(분석 시점까지), 분석 시점=회색 수직 점선, 예측=파란 점선, 신뢰구간=반투명 파란 영역, 증설 기준=빨간 수평선(~90).

### R-1b. 증설 예측 시점 툴팁 13:121849

CPU 카드 ⓘ 아래 흰 카드(~210×220, 그림자): 제목 `증설 예측 시점`(bold) → `예측일 : 2026. 03. 07 (21일 후)`(회색) → 작은 추세 그래프: 초록 상승 추세선(끝 화살표)+`추세선` 초록 라벨, 빨간 수평 임계선+`90` 라벨, 회색 수직 점선(예상 교차 지점), X 라벨 `26.02.19`(회색 — 분석일)·`26.11.25`(초록 — 예측일).

### R-1c. 그래프 안내 툴팁 13:122088

그래프 제목 ⓘ 아래 소형 툴팁: `과거 값이 존재하지 않을 경우 X로 표시됩니다.` (흰 배경·border·그림자 1줄).

### R-1d. 그래프 범위 팝업 13:122327

설정 아이콘 아래 우측 정렬 anchored 팝업(~380px): 제목 `그래프 범위` + 우측 X 아이콘 → thumb 위 값 박스 `02. 28`·`03. 10`(작은 border box, MM. DD) → 2-thumb Slider(선택 구간 파랑) → 아래 양끝 min `02. 20` / max `03. 20` 라벨.

### R-1e. Figma 더미/오기 판정

| 항목 | Figma 표시 | 판정 |
|------|-----------|------|
| 트리 검색 placeholder | "플레이스 홀더" | 오기 — '검색어를 입력해주세요.'(Clarifications) |
| X축 12.12~12.30 vs 예측기간 02.20~03.21 | 카드 차트 | 더미 불일치 — fixture는 예측기간과 X축을 일관 구성 |
| 툴팁 "21일 후"·"26.11.25" vs 카드 279일 | 증설 툴팁 | 더미 불일치 — fixture는 카드 값과 툴팁 값을 일치시킴 |
| 범위 max 03.20 vs 예측기간 종료 03.21 | 범위 팝업 | 더미 — fixture 예측기간 경계 = Slider min/max |
| 동일 차트 모양 3회 반복 | 3개 카드 | 더미 — fixture는 metric별 상이한 결정적 시계열 |

## R-2. INNOGRID UI 검증 (설치 d.ts 권위 — Explore 전수 조사)

| 컴포넌트 | 검증 결과 | 018 사용 |
|----------|-----------|----------|
| Tree | `data`+`adapter`+`config`(searchable 기본·searchPlaceholder·**selectMode 'leaf-only'**·defaultExpandDepth·nodeHeight)+`selectedId`/`onChangeSelect`+`expandedIds`/`onChangeExpanded`+`treeNodeIcon`+`title`+`customSize`. disabled 노드 prop 없음 | 분류 트리 — title '분류', selectMode 'leaf-only', 진단 없는 leaf는 onChangeSelect 가드로 무시 |
| createTreeAdapter | `id`/`label`/`parentId`(flat) 또는 `children`(nested)/`metadata` | flat parentId 방식(ExplorerTreePanel 선례) |
| Tooltip | Radix 기반 — `content: ReactNode`(rich 가능), `trigger 'hover'`, side/align/zIndex. focus 접근성 Radix 내장 | 증설 예측 시점 rich content |
| TooltipIcon | `Omit<TooltipProps,'children'>` — ⓘ 아이콘 내장 | 그래프 안내(FR-018) + 증설 예측 아이콘 |
| Slider | **`value: number[]` — 2-thumb range 지원**, `min/max/step`(Radix), `minStepsBetweenThumbs`, `showTooltip`(썸 위 라벨)+`valueFormatter`, aria-* passthrough | 범위 Slider — value [startIndex,endIndex], valueFormatter로 MM. DD |
| Popover | **`iconPath` 트리거 전용** — 임의 트리거 불가 | 사용 불가 → ThresholdPopup 패턴(Clarifications 허용, R-3d) |
| Loading | color/size/label | loading seam |
| **BaseChart** | `@innogrid/ui/charts` export 확인 — echarts-for-react 기반, `option: echarts.EChartsCoreOption`(raw), style/theme/renderer/onEvents. **repo 첫 사용** | 예측 차트 + 툴팁 추세 그래프 |
| LineChart | valueConfig에 lineStyle/dashed **없음**, children/ReferenceLine **없음**(ScatterChart만 children 허용) | **부적합** — 점선·수평/수직선·신뢰구간 불가 → BaseChart 확정 |
| CHART_COLORS 등 | `CHART_COLORS.light[i]`, `STATUS_COLORS`(normal #31AB17·info #0066FF·error #DC4646·inactive #B8B8B8) | 시리즈·임계선 색 |

## R-3. 결정

### R-3a. 차트 = BaseChart raw echarts option (Decision)

- **Rationale**: LineChart는 예측 점선(lineStyle.type)·신뢰구간 band·수평/수직 reference line(markLine)을 표현할 수 없음(R-2 d.ts 확정). 사용자 지시·스펙 FR-015도 BaseChart 우선.
- option 구성(chartOptions.ts 단일 모듈 — 3개 카드 + 툴팁 미니 차트 공유):
  - xAxis category(fixture 날짜 라벨), yAxis 0~100.
  - 실제: `type line`, 회색(#525252 계열) 실선, null 유지(echarts가 자동 단절 — connectNulls false).
  - 예측: 파란(#268EFF) `lineStyle.type 'dashed'`.
  - 신뢰구간: echarts 표준 band 트릭 — `lower`(stack 'band', line 투명) + `upper−lower` delta(stack 'band', areaStyle 파란 반투명, line 투명). lowerBound~upperBound 사이만 채워짐.
  - 분석 시점: 예측 시리즈 `markLine` xAxis(회색 dashed 수직). 증설 기준: `markLine` yAxis(빨강 #DC4646 실선 수평).
  - tooltip formatter: null → 'X'(FR-018).
- **리스크**: BaseChart가 내부 등록하는 echarts 컴포넌트에 MarkLineComponent가 포함되는지 미확인 — 구현 시 dist 확인, 누락 시 `echarts/core`의 `use([MarkLineComponent])` 추가 등록(gpu ScatterChart 선례 — echarts는 기존 의존성이라 신규 패키지 아님).
- **Alternatives**: LineChart+CSS 오버레이(기각 — 직접 SVG/absolute 지양·정확도 낮음), AreaChart stack 트릭만(기각 — 점선·markLine 불가).

### R-3b. 트리 = Tree + createTreeAdapter (flat parentId)

ExplorerTreePanel 선례 그대로: `useMemo` adapter, `title="분류"`, `config={{ selectMode: 'leaf-only', defaultExpandDepth, searchPlaceholder: '검색어를 입력해주세요.' }}`, `customSize={{ width: 296, height: '100%' }}`(Figma 폭), `selectedId`/`onChangeSelect`(진단 없는 leaf·null 가드), leaf dot·그룹 아이콘은 treeNodeIcon 또는 기본(구현 시 기본 렌더 확인 후 결정). 검색·empty UX는 Tree 내장(FR-005).

### R-3c. 범위 Slider = value [startIndex, endIndex]

- 예측기간 날짜 배열(`rangeDates: string[]` — fixture)에 대한 index로 관리. `min=0, max=rangeDates.length-1, step=1, minStepsBetweenThumbs=0(같은 날 허용 여부는 start≤end만 보장 — Radix가 교차 방지)`.
- `showTooltip + valueFormatter={(i) => toMonthDay(rangeDates[i])}`로 thumb 위 MM. DD 표시(Figma 값 박스). 팝업 하단 양끝 min/max 라벨은 직접 렌더.
- 차트 적용: graphRange로 ForecastPoint 배열 slice(예측 구간만 — 실제 구간은 항상 표시? → Figma 범위 02.28~03.10은 예측기간 내 부분. **범위는 예측기간(X축의 예측 구간)을 제한**하고 과거(실제) 구간 표시는 유지한다고 해석하면 복잡 — 단순·일관 해석: **X축 전체를 fixture 날짜 배열로 두되, 예측 구간 점들만 범위 밖을 null 처리**보다 더 단순한 **예측 구간 slice**를 채택. data-model에서 확정: 차트 X축 = 실제 구간 전체 + 예측 구간 중 graphRange 내 점들).

### R-3d. 범위 팝업 = ThresholdPopup 패턴 anchored popup

설치 Popover는 iconPath 트리거 전용(R-2) → Clarifications 허용대로 ThresholdPopup 구조 복제: 부모 `relative` + `absolute right-0 top-[calc(100%+8px)] z-10 w-[380px] rounded-[4px] border border-gray-100 bg-white drop-shadow-[0px_3px_5px_rgba(0,0,0,0.15)]`, 헤더(제목+IconButton close_sm aria/tooltip '닫기'), Slider 블록(pt-6 — showTooltip 버블 공간). 018은 즉시 적용(draft/적용 버튼 없음 — Figma에 적용 버튼 없음), 닫아도 범위 유지(FR-021).

### R-3e. 저장소 = 읽기 전용 repository (013/016 선례)

조회 전용(트리·진단 결과)이므로 subscribe 없는 동기 interface: `getResourceTree()`, `getDiagnosis(resourceId)`, `getDefaultResourceId()`. 페이지 단일 주입 1줄.

### R-3f. 오버레이·표기 확정

- 분석시간/예측기간 pill: Badge는 solid 배경이라 outline 시각과 다름 → 로컬 span(border + 색 텍스트, rounded-full px) 직접 구현 — Figma outline pill 대응(디자인 시스템에 outline chip 부재, KeyValueTable R-8 선례와 동일한 부재 판정). 색 #31ab17/#268eff는 STATUS_COLORS.normal(#31AB17)·기존 파랑 토큰과 일치 — 기존 토큰(text-status-positive 등) 우선 확인 후 매핑.
- 증설 예측 시점 툴팁 = `Tooltip content={<ScaleUpForecastTooltip …/>}`(rich), 내부 미니 차트도 BaseChart(추세선=초록 실선+화살표는 echarts markLine/lineStyle로 근사 — 화살표는 series markPoint 또는 생략 가능성, 구현 시 시각 대조).
- 그래프 안내 = TooltipIcon content 문자열.

## R-4. 라우팅·상태

- menuTree `/diagnostics/resource-optimization` 리프 존재 확인(스케줄러 형제). router.tsx pageElements/pageHandles 각 1줄 추가 — 추가 자식 라우트 없음(Clarifications).
- 페이지 상태: `selectedResourceId`(초기 cm-nfs — repository.getDefaultResourceId()), `expandedResourceIds`(Tree expandedIds — 초기 선택 조상 펼침), `graphRange [startIndex,endIndex]`(초기 fixture 기본 범위), `isRangeOpen`. loading은 동기 fixture라 seam 수준(FR — Loading 컴포넌트 즉시 해소), no-diagnosis 방어 안내는 OptimizationEmptyState.

## R-5. 결정 요약

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | 차트 5종 표현 전부 BaseChart raw option 1개 renderer(ResourceForecastChart) 공유 | LineChart 표현력 한계(d.ts 확정), 사용자 지시 |
| D2 | 신뢰구간 = stack band 트릭(lower+delta), 예측 = dashed lineStyle, 기준선 = markLine | echarts 표준 패턴, 직접 SVG 금지 |
| D3 | 트리 = Tree selectMode 'leaf-only' + onChangeSelect 진단 가드 | 설치본에 노드 disabled 부재 |
| D4 | 범위 팝업 = ThresholdPopup 패턴(즉시 적용·적용 버튼 없음) | Popover iconPath 제약, Clarifications 허용 |
| D5 | Slider [startIndex,endIndex] + valueFormatter MM. DD | 설치본 2-thumb 지원 확정 |
| D6 | repository 읽기 전용·subscribe 없음 | 013/016 선례, 조회만 존재 |
| D7 | outline pill 로컬 구현 | Badge solid뿐 — 디자인 시스템 부재 판정 |
