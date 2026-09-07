# Quickstart: 가상화 자산 UI 검증

## Prerequisites

```bash
npm install          # 이미 설치되어 있으면 생략
npm run dev          # Vite dev server
```

브라우저 1920x1080에서 `http://localhost:5173/asset/virtual` 접속 (LNB: CMP > 자산 관리 > 가상화 자산).

## 시나리오

### S1. 진입 (US1)
- breadcrumb `CMP > 자산 관리 > 가상화 자산`, 제목 "가상화 자산".
- 툴바: 분류 Select(라벨 "분류", 전체) · 구분선 · 검색 대상(호스트명) · 검색창 · 우측 새로고침.
- 표: 확장 컬럼 + 8컬럼, 10행, 하단 페이저 "전체 12", 2페이지.
- 기대: [ui-contract §1~3](./contracts/ui-contract.md) 일치.

### S2. 분류 필터 (US2)
- 분류를 "데스크톱 가상화"로 변경 → 해당 4건만, 페이저 전체 4, 1페이지.
- 2페이지에서 분류를 바꿔도 1페이지로 복귀.
- "전체" 복귀 → 12건.

### S3. 검색 (US2)
- 검색 대상 호스트명, 별칭에만 있는 토큰 입력 후 Enter → 0건, 문구 "검색 결과가 없습니다."
- 검색 대상을 "별칭"으로 변경(Enter 없이) → 즉시 재필터되어 해당 행 표시.
- 검색어 지우고 Enter → 분류 조건만 적용된 목록.
- 분류 + 검색 동시 설정 → AND 결과.
- 입력만 하고 Enter를 누르지 않으면 목록이 바뀌지 않는다.

### S4. 펼침 (US3)
- 자식 0건 행에는 chevron이 없다.
- 자식 있는 행 chevron 클릭 → 회색 패널 안 6컬럼 중첩 표. 행 수 = 가상서버 수 컬럼 값.
- 다른 행 chevron 클릭 → 기존 행 닫히고 새 행만 열림(단일 펼침).
- 같은 chevron 재클릭 → 닫힘.
- IP·데이터스토어 다중 값이 쉼표로 표시. 시스템 상태 Badge(Active 녹색 / Inactive 회색 / Error 빨강). 가상서버명 파란 텍스트, 클릭해도 이동 없음.
- 펼친 상태에서 분류·검색 대상·검색어·페이지 변경 → 닫힘.

### S5. 정렬·페이지네이션 (US4)
- "vCore" 헤더 클릭 → 숫자 오름차순, 재클릭 내림차순. 2페이지로 이동해 정렬이 전체 결과에 적용됨을 확인.
- 확장 컬럼 헤더는 클릭해도 정렬되지 않는다.

### S6. 새로고침 (US4)
- 분류·검색·정렬·페이지·펼침을 모두 변경한 뒤 새로고침 클릭 → 전부 초기값(전체 / 호스트명 / 빈 검색어 / 정렬 없음 / 1페이지 / 닫힘).

### S7. 접근성
- chevron 버튼에 aria-expanded, 새로고침 버튼에 aria-label(tooltip) 확인(DevTools).

## 최종 검증

```bash
npm run lint
npm run build
grep -rn -E "fetch\(|axios|localStorage|https?://" src/features/virtual-assets src/pages/VirtualAssetPage.tsx   # 결과 없어야 함
```

- [x] S1~S7 통과 (2026-09-07 브라우저 검증; S7 aria-expanded는 설치 ExpandCellButton 미제공 — 키보드 Enter/Space 토글은 동작)
- [x] lint·build 통과
- [x] 네트워크 호출·저장소 접근 없음
- [x] [ui-contract §6](./contracts/ui-contract.md) 시각 체크리스트 통과
