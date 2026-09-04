# Quickstart: 랙실장도 UI 검증 (019-rack-layout)

## Prerequisites

```powershell
Set-Location C:\Users\INNOGRID\desktop\workspace\aims-cloud-front
npm run dev   # 검증용 서버(세션 전용 포트), 종료 시 TaskStop
```

브라우저에서 `/asset/rack-layout` 진입.

## 시나리오

### S1. 진입·탭 (US1)

1. LNB 자산 관리 > 랙실장도 → breadcrumb `CMP > 자산 관리 > 랙실장도`, 제목 "랙실장도".
2. 2D 탭 활성(카드형), 3D 탭 회색 비활성 — 클릭해도 아무 변화 없음, aria-disabled 확인.
3. "준비 중" 콘텐츠·3D 그래픽 없음.

### S2. 필터 (US2)

1. 필터 6종 순서·인라인 라벨·'선택해주세요.' placeholder·폭(분류 160/나머지 150).
2. 장소 선택 → 층 옵션이 해당 장소 하위로 제한. 층·구역까지 선택 후 **장소 변경 → 층~위치 전부 초기화**.
3. 분류 선택은 위치 필터와 독립(위치 선택 유지).
4. 분류+장소 동시 선택 → 두 조건 모두 만족하는 랙만 표시(AND).

### S3. 검색 (US3)

1. 랙 이름 일부(예: "Z2") 검색 → 해당 랙만.
2. 장비명 검색(예: "host_008") → 그 장비가 실장된 랙만.
3. 필터+검색 조합 AND. 0건 → 랙 프레임 없이 '조건에 맞는 랙이 없습니다.' empty state.

### S4. 랙 목록 (US4)

1. 랙 8개 가로 배치(폭 220·간격 32), 줄바꿈 없이 가로 스크롤.
2. 각 랙 헤더 이름 고유("[DCOJ]2F-Z1-01-01" 형식), 하단 푸터 바.

### S5. 랙 슬롯 (US5)

1. 42U 슬롯 균일(높이·간격), 빈 슬롯 연회색 배경+테두리, 좌우 레일 나사홀.
2. 장비 점유 범위에 빈 슬롯 중복 없음 — 빈 슬롯 수 + 장비 U 합 = 42.
3. 모든 랙에서 동일 좌표계(startUnit=1=최하단).

### S6. 장비 (US6)

1. 1U·다중 U 장비 렌더, 색 3종(초록 #1dd1a2·파랑 #58bbf8·보라 #d6a8ff).
2. 다중 U는 중앙 장비명, 1U는 텍스트 없음.
3. 장비 클릭·hover 시 아무 동작 없음(tooltip·선택 없음).

### S7. 우측 액션 (US7)

1. 편집·PDF·새로고침 아이콘 순서 + tooltip.
2. 편집·PDF 클릭 → 동작 없음(콘솔 오류 없음).
3. 필터·검색 설정 + 랙 영역 가로 스크롤 후 새로고침 → 필터·검색·스크롤 모두 초기 상태.

## 최종 검증

```powershell
npm run build
npm run lint
```

- fetch/axios/Math.random/new Date/신규 패키지/직접 SVG 없음(grep), 컴포넌트의 fixture 직접 import 없음(페이지 주입 1줄).
- Figma 시각 대조(ui-contract §9 체크리스트). 콘솔 오류 0건.
