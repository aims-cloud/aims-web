# Quickstart: 스케줄러 UI 검증 (017-diagnostics-scheduler)

## Prerequisites

```powershell
Set-Location C:\Users\INNOGRID\desktop\workspace\aims-cloud-front
npm run dev   # 검증용 서버(세션 전용 포트), 종료 시 TaskStop
```

브라우저에서 `/diagnostics/scheduler` 진입.

## 시나리오

### S1. 목록 (US1)

1. LNB 지능형 예측 진단 > 스케줄러 → breadcrumb `CMP > 지능형 예측 진단 > 스케줄러`, 제목 "스케줄러".
2. 툴바: 생성(활성) + 편집·삭제·즉시 실행(비활성) + 검색 + Excel·새로고침.
3. 10컬럼 순서·정렬(시작/종료 시간은 시각 기준, null 최하위)·페이지네이션(fixture 건수 — 326/58 하드코딩 아님).
4. 검색 "GPU" 등 → 4필드(ID·이름·리소스 종류·설명) 부분 일치, 1페이지 복귀. 0건 → '검색 결과가 없습니다.'
5. Badge: Completed=초록, Running=파랑, Failed=빨강, Pending=회색 (ui-contract §9).

### S2. 행 선택·하단 패널 (US2)

1. 행 클릭 → 단일 강조 + 하단 패널(기본 상세 탭) + 편집·삭제·즉시 실행 활성.
2. 상세 탭 11필드(2열, 처리 상태 Badge full-width 마지막 행), boolean 예/아니오, 빈 값 '-'.
3. 실행 이력 탭 → 5컬럼 이력. 이력 검색·페이지 변경 후 **다른 행 선택** → 상세 탭 복귀 + 이력 검색·페이지 초기화.
4. 다른 행 클릭 시 선택이 누적되지 않고 이동(015 수정판 wrapper).
5. 상세 보기 → `/diagnostics/scheduler/:id`.
6. 검색으로 선택 행이 결과에서 제외되면 선택·패널 해제(FR-012).

### S3. 생성 (US3)

1. 생성 → `/create`, 제목 "스케줄러 생성", 7필드 순서, Switch 2종 OFF, 하단 취소·생성.
2. 빈 제출 → 필수 4필드 오류 표시(생성 차단). 실행 주기 "1 2 3" → 6~7필드 오류. 기존 ID 입력 → 중복 오류.
3. 유효 입력(cron `0 0 12 * * ?`) 생성 → 생성된 항목의 상세로 이동, 목록에 추가 확인(status Pending, 시작/종료 '-').
4. 취소 → 저장 없이 목록.
5. 실행 주기 placeholder '실행 주기를 입력해주세요.'(Figma 오기 수정 확인).

### S4. Cron 도움말 모달 (US4)

1. 자세히 → "실행주기 설명 (Cron Expression)" 모달: 안내 박스 + 필드 표 7행 + 특수문자 9종 + 예제 표(ui-contract §6 전문).
2. 긴 콘텐츠 내부 스크롤, X·Escape 닫기, focus trap. 닫은 후 폼 입력값 유지.

### S5. 상세 (US5)

1. 상세 진입 → breadcrumb 마지막 '상세', 제목 "스케줄러 상세", 편집·삭제·즉시 실행 버튼.
2. 상세 정보 = 하단 패널과 동일 구성(공유 컴포넌트). 실행 이력 영역: 검색·Excel·새로고침 + 5컬럼 정렬·페이지네이션.
3. URL 직접 진입 동작. 잘못된 id(`/diagnostics/scheduler/none`) → 안내 + 목록 이동 경로(빈 상세 아님). 이력 0건 스케줄러 → '실행 이력이 없습니다.'

### S6. 편집 (US6)

1. 편집(목록/상세) → `/:id/edit`, 기존 값 초기값, **스케줄 ID 비활성**, 하단 취소·저장.
2. 저장 → 값 갱신 + 상세 복귀(수정 일시 갱신). 취소 → 저장 없이 복귀.
3. 잘못된 id로 edit 진입 → 안내 후 목록 유도.

### S7. 삭제 (US7)

1. 선택 후 삭제 → AlertDialog. 취소 → 유지. 확인 → 목록에서 제거 + 선택·패널 해제.
2. 상세에서 삭제 확인 → 목록으로 이동.

### S8. 즉시 실행 (US8)

1. 선택 후 즉시 실행 → 이력 1건 추가, 목록의 처리 상태·시작/종료 시간 갱신.
2. 같은 스케줄러 반복 실행 → 매번 동일한 결과 status(결정적), 이력은 각각 추가.
3. manualRunResult가 Failed인 스케줄러 → Failed Badge + 메시지 표시.
4. 하단 이력 탭과 상세 페이지 이력이 동일 결과 표시(FR-027).

### S9. 새로고침·Excel

1. 검색·정렬·페이지·선택·탭 변경 후 새로고침 → 전체 초기 상태 복원(FR-028).
2. Excel 버튼 → 동작 없음(no-op seam), 콘솔 오류 없음.

## 최종 검증

```powershell
npm run build
npm run lint
```

- fetch/axios/서버 URL/Math.random/신규 패키지 없음(grep 확인), 컴포넌트의 fixture 직접 import 없음.
- Figma 4노드 스크린샷과 구조·상태 시각 대조(SC-002).
