# Quickstart: 관측 로그 관리 UI 검증

## 사전 준비

```powershell
npm run dev    # http://localhost:5173+ — LNB: 관측 > 로그 관리
npm run lint
npm run build
```

## US1 — 목록 조회 (P1)

1. `/observability/log` 진입 → 8컬럼 목록(fixture 26건, 페이지 크기 10 → 전체 26·3페이지 — fixture 계산 값).
2. 완료 일시·화면·설명 없는 행이 "-"로 표시.
3. 결과가 Badge(성공 초록·실패 빨강·진행중 파랑, 텍스트 포함)로 구분.
4. 컬럼 헤더 클릭 정렬, 페이지 이동 동작.

## US2 — 상세 조회 (P1)

1. 행 클릭 → 선택 하이라이트 + 하단 상세 패널(9항목 KV, 사용자 "이름 (id)" 형식, 설명 행 전체 폭).
2. "상세 보기" → `/observability/log/:logId` 이동, "상세 정보" 카드 표시. breadcrumb `CMP > 관측 > 로그 관리 > 로그 관리 상세`.
3. 새로고침·URL 직접 접근 → 동일 화면(SC-003). LNB '로그 관리' 활성 유지 확인.
4. `/observability/log/없는id` → Not Found 안내 문구.

## US3 — 기간 필터 (P2)

1. 시작·종료일 선택 → 생성 일시(양 끝 포함) 범위 행만 표시.
2. 2페이지에서 기간 변경 → 1페이지로 복귀(FR-014).
3. 시작일 > 종료일 → 기간 오류 문구 + 테이블 오류 상태(목록 미표시).

## US4 — 검색 필터 (P2)

1. 검색어 확정 → 사용자·화면·작업·내용·설명 부분 일치(대소문자 무시) 행만 표시.
2. 접속 IP 값으로 검색 → 매칭 안 됨(검색 대상 제외).
3. 기간 + 검색 동시 적용 → AND 결합. 검색 초기화 시 1페이지 복귀.
4. 결과 0건 → "검색 결과가 없습니다." (전체 없음 문구와 구분 — US1과 별도 fixture 비우기 없이 조건 조합으로 확인).

## US5 — 새로고침 (P2)

1. 기간·검색·정렬·2페이지 상태에서 refresh 클릭 → 필터 입력 비움 + 전체 목록 1페이지 + 정렬 초기화 + 선택 해제.

## US6 — Excel 버튼 (P3)

1. Excel 버튼 표시 + accessible name("Excel 내보내기") 확인. 클릭 시 동작 없음(시각 표시만 — Clarifications).

## 접근성 (FR-018·019)

- Tab 키로 필터 → 테이블 → 페이지네이션 → 상세 보기 이동 및 조작 확인.

## 최종 게이트

1. `npm run lint` 0오류, `npm run build` 성공, 콘솔 오류 0건, 네트워크 요청 0건.
2. 목록·상세를 Figma(10:37545·10:40760) 스크린샷과 대조.


---

# Phase 2 Quickstart: API 연동 검증 (2026-09-08)

## 사전 준비

- 공통 인증 feature 완료: 로그인 후 `Authorization` 헤더가 주입되는 상태(FR-036). 토큰을 코드·.env에 직접 넣지 않는다.
- 백엔드 `http://101.79.72.52:8080` 접근 가능. `npm run dev`, `npm run lint`, `npm run build`.
- 브라우저 DevTools Network에서 `/api/v1/monitoring/portal-logs` 요청을 관찰한다.

## P2-1. 초기 진입·기본 기간 (FR-026, DIFF-004)

1. `/observability/log` 진입 → 캘린더에 오늘~오늘 표시, 요청 1건: `page=1&size=10`, `from/to`=오늘, `keyword`·`sort` 파라미터 없음.
2. 로딩 중 Table 로딩 상태 → 응답 후 목록. 페이징 세트 전체 건수 = 응답 `totalElements`.
3. 결과 0건 → "검색 결과가 없습니다." (데이터 없음 문구 없음).

## P2-2. 서버 페이지네이션·정렬 (FR-024·025, DIFF-006·007)

1. 2페이지 이동 → 요청 `page=2`. 이전 페이지 데이터가 새 결과처럼 남지 않고 로딩 상태를 거친다.
2. 생성 일시 헤더 클릭 → 요청 `sort=startedAt,asc` 후 `desc`, `page=1`로 복귀.
3. 나머지 7컬럼 헤더는 정렬 비활성(실측 전 — DIFF-007). 실측으로 허용 필드 확인 후 이 항목을 갱신한다.

## P2-3. 기간·검색 (FR-026·027·028, DIFF-004·005·013·014)

1. 기간 변경 → `from/to` 갱신 + `page=1`. 시작>종료 → 요청 없음(Network 무변화) + 기간 오류 문구 + Table 오류 상태.
2. 검색어 Enter → `keyword=` 전달, `page=1`. 입력 중(Enter 전)에는 요청이 발생하지 않는다(draft/applied 분리).
3. 검색어 X → `keyword` 제거 + `page=1`.
4. 빠르게 페이지·검색을 연속 변경 → 최종 조건의 응답만 표시(이전 요청 abort 또는 캐시 키 분리). Network에서 취소된 요청 확인.

## P2-4. 새로고침 (FR-028)

1. 검색·정렬·3페이지 상태에서 refresh → 캘린더 오늘~오늘, 검색어 비움, 정렬 초기, `page=1` 재요청, 선택 해제.

## P2-5. 하단 패널·상세 공용 query (FR-029·030, DIFF-002)

1. 행 클릭 → `/audit-logs/{logId}` 요청 1건 → 패널에 접속 IP·"이름 (id)" 표시. 로딩 중 패널은 로딩 문구.
2. "상세 보기" → `/observability/log/:logId` — 캐시 적중 시 추가 요청 없이 즉시 표시.
3. 브라우저 새로고침 → 동일 상세 재조회·표시(SC-003).

## P2-6. 오류 분류 (FR-032·035, DIFF-009·011·012)

1. `/observability/log/abc` → 요청 없이 Not Found 문구.
2. `/observability/log/999999999` (미존재) → 로딩 문구 → 404면 Not Found 문구. 404가 아니면 서버 오류 문구(실측 후 DIFF-011 갱신).
3. 로그아웃(토큰 없음) 상태에서 진입 → 403 → 목록 오류 상태·상세 권한 오류 문구. 빈 목록으로 표시되지 않음. fixture 데이터가 나타나지 않음.
4. 백엔드 중단 → 네트워크 오류 → 목록 오류 상태.

## P2-7. 표현 (FR-033·034, DIFF-001·003·010)

1. 결과 Badge는 성공·실패 2종만. `result`가 미지 값이면 목록이 오류 상태(성공으로 표시되지 않음).
2. 일시는 브라우저 로컬 `YYYY. MM. DD HH:mm:ss`(초 단위). 완료 일시·화면·설명 없음 → "-".
3. 내용·설명에 `<b>` 같은 문자열이 있으면 그대로 텍스트로 보인다.

## P2-8. Excel (FR-016·037, DIFF-008)

1. Excel 버튼 표시 + accessible name. 클릭 시 동작 없음(API 부재).

## 최종 게이트

1. `npm run lint` 0오류, `npm run build` 성공, 콘솔 오류 0.
2. `grep -rn "LOG-API-UI-DIFF-" src/features/log-management src/pages/LogManagement*` — plan.md 주석 위치표의 14개 ID 전부 존재, 각 주석 4줄(화면/Swagger/처리/제한).
3. `src/features/log-management/mocks`, `repository` 디렉터리 부재. `matchesLogFilter`·`inProgress`·`createdDate` 참조 0건.
4. 인증정보·토큰 문자열이 src·specs·커밋에 없음.
