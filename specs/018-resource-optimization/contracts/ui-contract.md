# UI Contract: 자원 최적화 진단 UI (018-resource-optimization)

**Date**: 2026-09-04 | **Figma**: 기본 13:121602 · 증설 툴팁 13:121849 · 안내 툴팁 13:122088 · 범위 팝업 13:122327 (fileKey PuiZBVgfA7nUCKunjFessY — 동일 페이지 4상태)

## 1. 라우트 계약

| 경로 | 페이지 | handle(breadcrumb / title) |
|------|--------|---------------------------|
| `/diagnostics/resource-optimization` | ResourceOptimizationPage | `['CMP','지능형 예측 진단','자원 최적화 진단']` / `자원 최적화 진단` — pageElements/pageHandles 각 1줄, 자식 라우트 없음 |

## 2. 페이지 레이아웃 (ResourceOptimizationPage)

- 외곽: `flex h-full gap-4 overflow-hidden px-6 pb-6`(ResourceExplorerPage 선례) — 좌 트리 `shrink-0`, 우 `min-w-0 flex-1` 카드(`rounded-md border border-gray-75 bg-white`) 내부 세로 스크롤.
- 상태: `selectedResourceId`(초기 `repository.getDefaultResourceId()` = cm-nfs), `graphRange: [number, number]`(초기 diagnosis.range.defaultRange), `isRangeOpen: boolean`. URL 불변(FR-002).
- 자원 변경 시 graphRange 유지(Edge Case — fixture 예측기간 동일 길이).

## 3. 분류 트리 (ResourceClassificationTree)

| 항목 | 계약 |
|------|------|
| 컴포넌트 | Tree + createTreeAdapter(flat parentId, metadata=item) — ExplorerTreePanel 선례 |
| 패널 | `title="분류"`, `customSize={{ width: 296, height: '100%' }}`(Figma 폭) |
| 검색 | Tree 내장(searchable 기본) — `searchPlaceholder: '검색어를 입력해주세요.'`(Figma "플레이스 홀더"는 오기), 일치+조상 표시·empty UX 내장(FR-005) |
| 선택 | `config.selectMode: 'leaf-only'` + onChangeSelect에서 `diagnosable` leaf만 반영(FR-004), 선택 파란 강조는 Tree 기본 |
| 펼침 | `defaultExpandDepth`로 초기 선택 경로 노출(또는 expandedIds 제어 — 구현 시 초기 cm-nfs 조상 펼침 보장) |

## 4. 진단 헤더 (OptimizationHeader)

- 카드 상단 제목 행: `[{resourceName}] 인프라 증설 예측`(semibold, border-b).
- 정보 행: 분석시간 outline pill(초록 — border+텍스트 #31AB17 계열 토큰) + `analyzedAt` / 예측기간 outline pill(파랑 #268EFF 계열) + `forecastPeriodText` / 우측 끝 설정 IconButton(aria·tooltip '그래프 범위 설정') — 클릭 시 GraphRangePopup 토글.
- pill은 로컬 span 직접 구현(Badge outline 부재 — plan Complexity Tracking).

## 5. 진단 카드 (ResourceForecastCard — 3장 공유, FR-010)

- 서브카드: 제목 헤더 행(`CPU`/`메모리`/`디스크 공간`, border-b) + 본문 2단.
- 좌측(~190px 고정):
  - `인프라 증설 시점 예측` 라벨 + TooltipIcon(→ §7 rich content, aria-label '증설 예측 시점 안내')
  - 큰 파란 값 `scaleUp.displayValue`(예: 279일 / 14일 / **365+일** — display value 그대로, FR-011)
  - 하단 구분선 + `사용률` 라벨 / `36.92%`(우측 정렬 bold)
- 우측: `인프라 자원 사용률 예측 그래프` 라벨 + TooltipIcon(content '과거 값이 존재하지 않을 경우 X로 표시됩니다.' — FR-018) + ResourceForecastChart.

## 6. 예측 차트 (ResourceForecastChart — BaseChart 단일 renderer, FR-012~015)

| 요소 | echarts option 계약 |
|------|---------------------|
| X축 | category — 실제 구간 전체 + graphRange 내 예측 구간 라벨(data-model §6 규칙) |
| Y축 | value 0~100, 25 간격 splitLine(점선) |
| 실제 사용률 | series line, 회색(#525252 계열) 실선, connectNulls false — **null은 단절(0 변환 금지)** |
| 예측 사용률 | series line, 파랑 #268EFF, `lineStyle.type: 'dashed'` |
| 신뢰구간 | lower(stack 'band', 투명 line) + upper−lower delta(stack 'band', areaStyle 파란 반투명 — lowerBound~upperBound만 채움) |
| 분석 시점 | markLine xAxis=analysisIndex 카테고리, 회색 dashed 수직, symbol 없음 |
| 증설 기준 | markLine yAxis=threshold, 빨강(#DC4646=STATUS_COLORS.error) 실선 수평 |
| tooltip | formatter에서 actual null → **'X'** 표기(FR-018) |
| 접근성 | 래퍼 role="img" + aria-label(색+형태 병용 — 실선/점선/영역, FR-022) |
| 높이 | 카드당 고정 높이 래퍼(Figma 비율 ~150px대 — 구현 시 대조) |

- 경계 연속: analysisIndex 점은 actual·forecast 둘 다 값 보유(data-model §3).
- BaseChart에 MarkLine 미등록 시 `echarts/core` `use([MarkLineComponent])` 보강(gpu ScatterChart 선례 — 신규 패키지 아님).

## 7. 증설 예측 시점 툴팁 (ScaleUpForecastTooltip — FR-016/017)

- `Tooltip content={<ScaleUpForecastTooltip metric={…}/>}`(rich ReactNode)로 TooltipIcon 자리 대체 또는 TooltipIcon content 사용 — hover+focus 모두 동작(Radix).
- content 구성(Figma 13:121849): 제목 `증설 예측 시점`(bold) → `예측일 : {predictedDate} ({description})` 회색 → 미니 추세 차트(BaseChart, ~180×120):
  - 초록(#31AB17) 상승 추세선(trendStartValue→trendEndValue) + `추세선` 라벨
  - 빨강 수평 markLine(threshold) + `90` 라벨
  - 회색 수직 점선(예상 교차 지점 — 추세선·임계선 교차 위치)
  - X 양끝 라벨: `trendStartLabel`(회색 — 분석일) / `trendEndLabel`(초록 — 예측일)

## 8. 그래프 범위 팝업 (GraphRangePopup — FR-019~021)

- ThresholdPopup 패턴: 설정 아이콘 부모 `relative`, 팝업 `absolute right-0 top-[calc(100%+8px)] z-10 w-[380px] rounded-[4px] border border-gray-100 bg-white drop-shadow-[0px_3px_5px_rgba(0,0,0,0.15)]`.
- 헤더: `그래프 범위`(semibold) + `<IconButton icon="close_sm" tooltip="닫기" …/>`(aria-label 명확 — FR-022).
- 본문: Slider 블록(`pt-6` — showTooltip 버블 공간): `<Slider value={graphRange} min={0} max={dates.length-1} step={1} showTooltip valueFormatter={(i) => toMonthDayLabel(dates[i])} onValueChange={…} aria-label…/>` — thumb 위 MM. DD(Figma 값 박스는 showTooltip 라벨로 대응), Radix가 thumb 교차 방지(start ≤ end, FR-020). 시작/종료 구분 접근 설명 제공.
- 하단 양끝: `range.minLabel` / `range.maxLabel`(02. 20 / 03. 20 형태).
- 즉시 적용(적용 버튼 없음 — Figma), 닫아도 graphRange 유지, 페이지 재진입 시 defaultRange 복원(FR-021).

## 9. 기타

- OptimizationEmptyState: 진단 결과 없는 방어 상태 — 안내 문구(중앙, 013 선례 문구 스타일). Loading은 동기 fixture라 seam(Loading 컴포넌트 조건 렌더 지점만 유지).
- 색·간격은 기존 토큰 우선(#31AB17=STATUS_COLORS.normal 등 — 임의 hex 지양, 매핑 불가 시 Figma 값 최소 사용).

## 10. Figma 시각 검증 체크리스트 (SC-002)

- [ ] 기본: 좌 296px 트리(분류·검색·dot leaf·파란 선택) / 우 카드 헤더+pill 2종+설정 아이콘 / 3개 카드 세로(제목·좌 요약·우 차트)
- [ ] 차트: 회색 실선→회색 수직 점선(분석)→파란 점선+반투명 band, 빨간 수평 임계선, Y 0~100
- [ ] 증설 툴팁: 제목·예측일 문구·미니 추세 차트(추세선 초록·90 임계·교차 수직 점선·양끝 날짜 라벨)
- [ ] 안내 툴팁: '과거 값이 존재하지 않을 경우 X로 표시됩니다.' 1줄
- [ ] 범위 팝업: 우측 정렬 anchored, 제목+X, thumb 위 MM. DD, 하단 min/max 라벨, 3개 차트 동시 반영
