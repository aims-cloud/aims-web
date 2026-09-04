# Quickstart: 자원 최적화 진단 UI 검증 (018-resource-optimization)

## Prerequisites

```powershell
Set-Location C:\Users\INNOGRID\desktop\workspace\aims-cloud-front
npm run dev   # 검증용 서버(세션 전용 포트), 종료 시 TaskStop
```

브라우저에서 `/diagnostics/resource-optimization` 진입.

## 시나리오

### S1. 화면 진입 (US1)

1. LNB 지능형 예측 진단 > 자원 최적화 진단 → breadcrumb `CMP > 지능형 예측 진단 > 자원 최적화 진단`, 제목 "자원 최적화 진단".
2. 좌 분류 트리 + 우 진단 카드 표시, 초기 선택 **cm-nfs**(파란 강조 + 조상 펼침).
3. 트리에서 다른 자원 선택 → URL 불변.

### S2. 트리 탐색 (US2)

1. 그룹 노드 클릭 → 펼침/접힘만, 선택 불변. 진단 없는 leaf 클릭 → 선택·우측 불변.
2. 진단 있는 leaf(cm-web 등) 클릭 → 파란 강조 이동 + 우측 전체 갱신.
3. 검색 "cm" → 일치 leaf + 조상만 표시. 검색 0건 → empty UX. 검색 placeholder '검색어를 입력해주세요.'
4. 키보드로 트리 탐색 가능(Tree 내장).

### S3. 진단 요약 (US3)

1. 헤더 `[cm-nfs] 인프라 증설 예측`.
2. 분석시간(초록 outline) `2026. 02. 19 00:10:14`, 예측기간(파란 outline) `2026. 02. 20 ~ 2026. 03. 21`.
3. 자원 변경 → 헤더·pill·3개 카드 동시 갱신(SC-003). 같은 자원 재선택·새로고침 → 값 동일(SC-004 결정성).

### S4. 진단 카드 (US4)

1. CPU→메모리→디스크 공간 세로 3장, 카드 제목 표시.
2. cm-nfs 값: CPU **279일**·36.92%, 메모리 **14일**·97.43%, 디스크 **365+일**·28.73% — display value 그대로.

### S5. 예측 그래프 (US5)

1. Y 0~100, X fixture 날짜. 실제=회색 실선, 예측=파란 점선, band=반투명 파랑(lower~upper만), 분석 시점=회색 수직 점선, 임계=빨간 수평선. 실선→점선 경계 연속.
2. 실제 구간 null 점 → 선 단절(0으로 안 떨어짐), 차트 tooltip에서 'X' 표기.
3. 콘솔에 echarts 경고·오류 없음.

### S6. 증설 예측 시점 툴팁 (US6)

1. 카드 좌측 ⓘ hover → "증설 예측 시점" + 예측일 문구 + 미니 추세 차트(추세선·90 임계·교차 수직선·분석일/예측일 라벨).
2. 키보드 Tab focus로도 열림. metric별(CPU/메모리/디스크)·자원별 값이 다름.

### S7. 그래프 안내 (US7)

1. 그래프 제목 ⓘ hover → '과거 값이 존재하지 않을 경우 X로 표시됩니다.'

### S8. 그래프 범위 (US8)

1. 설정 아이콘 클릭 → "그래프 범위" 팝업(닫기 X, 하단 min/max 라벨).
2. 두 thumb 드래그 → thumb 위 MM. DD 갱신, start가 end를 넘지 못함.
3. 범위 좁힘 → 3개 차트의 예측 구간이 동시에 축소(실제 구간 유지). 최소 범위에서도 차트 정상.
4. 팝업 닫고 재오픈 → 마지막 범위 유지. 페이지 재진입(라우트 이동 후 복귀) → 기본 범위 복원.
5. 자원 변경 → 범위 유지된 채 새 자원 데이터에 적용.

## 최종 검증

```powershell
npm run build
npm run lint
```

- fetch/axios/Math.random/new Date 값 생성 없음(grep), 컴포넌트의 fixture 직접 import 없음(페이지 주입 1줄 제외), 신규 패키지 없음.
- Figma 4상태 시각 대조(ui-contract §10 체크리스트).
