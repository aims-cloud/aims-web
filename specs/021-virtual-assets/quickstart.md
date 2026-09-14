# Quickstart: 가상화 자산 UI 검증

## Prerequisites

```bash
npm install          # 이미 설치되어 있으면 생략
npm run dev          # Vite dev server
```

브라우저 1920x1080에서 `http://localhost:5173/asset/virtual` 접속 (LNB: CMP > 자산 관리 > 가상화 자산).

## A. Phase 1 시나리오 (fixture 기준 기록 — 2026-09-07 통과)

> **[Phase 2 안내]** 아래 S1~S7은 fixture 데이터(전체 12건·데스크톱 가상화·자식 0건 행 chevron 없음)를 전제한 Phase 1 기록이다. API 연동 이후에는 §B가 기준이며, S4의 "자식 0건 행에는 chevron이 없다"는 DIFF-010으로 **폐기**되었다(모든 행 확장 가능).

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

---

## B. Phase 2 검증 (API 연동, 2026-09-14 계획)

전제: 로그인 상태(실제 백엔드), `npm run dev`. 오류·지연 경로는 개발자도구에서 `window.fetch`를 감싸 **해당 요청만** 대체한다(백엔드 변경 없음, 앱 코드에 fixture fallback 없음). 인증정보는 기록하지 않는다. 계약: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md).

**B0 기록(2026-09-14)**: `/v3/api-docs` 재조회 결과 두 endpoint의 파라미터·`HostSummary`/`HostVm` 스키마·envelope·required(없음) 모두 api-contract §1~§3과 동일. 실서버 GET 실측 7호스트 / VM 71건, null 분포·status 값·vmCount 분포 §7과 일치.

**B0 (착수 직전 필수)**: `/v3/api-docs` 재조회 → `/assets/virtual/hosts`·`/assets/virtual/hosts/{hostId}/vms`의 파라미터·스키마가 api-contract §1~§3과 같은지 확인해 이 절 상단에 1줄 기록. 달라졌으면 계약·차이 대응표를 먼저 갱신한다.

| # | 시나리오 | 기대 | 근거 |
|---|---|---|---|
| B1 | 목록 진입 | `GET /assets/virtual/hosts` **1건**(파라미터 없음). 8컬럼 표시, 페이저 "전체 N" = 응답 건수. VM 요청 **0건** | DIFF-001·012, FR-025 |
| B2 | 분류 Select | 옵션 = `전체` + 응답 provider 고유값. 현재 데이터에서 `OpenStack` 1종. 선택 시 클라이언트 필터, 요청 0건 | DIFF-003 |
| B3 | 검색 | 호스트명 부분 일치 동작. 검색 대상을 별칭·시리얼로 바꾸면(현재 OpenStack) **0건 + "검색 결과가 없습니다."**, 옵션은 3종 그대로 노출. 요청 0건 | DIFF-013 |
| B4 | 정렬·페이지 | 헤더 정렬·페이지 이동 모두 클라이언트, 요청 0건. 정렬이 전체 결과에 적용 | DIFF-012 |
| B5 | 펼침 1회 조회 | 호스트 행 펼침 → `GET /hosts/{hostId}/vms` **1건**(path가 `hostId`, `hostName`·index 아님). 접었다 다시 펼치면 **요청 0건**(캐시 재사용) | DIFF-008, FR-026 |
| B6 | 호스트 전환 | 다른 호스트를 펼치면 이전 행이 닫히고(단일 펼침) **이전 호스트 VM이 화면에 남지 않는다**. 새 호스트 요청 1건 | DIFF-008, R-9a |
| B7 | vmCount=0 호스트 | chevron이 **표시**되고 펼치면 200 + 빈 배열 → "가상서버가 없습니다." | DIFF-010·017 |
| B8 | vmCount 불일치(fetch 대체) | `vmCount`와 VM 목록 길이를 다르게 만들어도 컬럼은 **서버 `vmCount`를 그대로** 표시(보정·경고 없음) | DIFF-009 |
| B9 | VM 조회 오류(fetch 대체 500/네트워크) | 펼침 패널 안에 오류 문구 + "다시 시도" 버튼. **상위 표는 정상 유지**(행 그대로), 토스트 없음. 재시도 클릭 시 해당 호스트만 재요청 | DIFF-015, R-9f |
| B10 | 호스트 목록 오류(fetch 대체 403 빈 body / 네트워크) | 표에 "권한이 없어 조회할 수 없습니다." / 네트워크 문구, **이전 행 미표시**, 전체 건수 0 | DIFF-015, R-9e |
| B11 | null 표시 | 별칭·시리얼 넘버·데이터스토어 수·VM 별칭·클러스터·데이터스토어가 `-`. **가상서버 수 0은 `0`으로 표시**(`-` 아님) | DIFF-005, FR-028 |
| B12 | status 표시 | `ACTIVE` 녹색, `SHUTOFF`·`PAUSED` 회색. fetch 대체로 `ERROR` → 빨강, 미지 값(`FOO`) → **원값 라벨 + 중립 색**(Active로 바뀌지 않음) | DIFF-011 |
| B13 | IP·데이터스토어 | 다중 IP가 쉼표로 결합. `datastores: null` → `-`, `[]`(fetch 대체) → `-` | DIFF-005, FR-028 |
| B14 | 새로고침 | 분류·검색·정렬·페이지·펼침이 초기화되고 `GET /hosts` **1건 재요청**. 이때 VM 요청은 **0건**(비활성 쿼리 즉시 재조회 없음). 이후 같은 호스트를 펼치면 VM 요청 **1건**(캐시 폐기 확인) | DIFF-014, api-query-contract §5 |
| B15 | 자동 재조회 없음 | 탭 전환·창 포커스 복귀·5분 대기 후 네트워크 탭에 추가 요청 0건 | FR-029 |
| B16 | 토스트 | 조회 성공·실패 어느 경우에도 성공 토스트가 뜨지 않는다. mutation 0건 | api-query-contract §6 |
| B17 | lint·build·금지 사항 | `npm run lint`·`npm run build` 0 오류. `grep -rn -E "(^|[^e])fetch\(|axios|https?://|Math\.random|useSyncExternalStore" src/features/virtual-assets src/pages/asset/VirtualAssetPage.tsx` 0건, `repository/` 부재, DIFF 주석 19종 매트릭스 대조 | api-query-contract §8 |

### 합격 기준 (Phase 2)

- B0 기록 후 B1~B17 통과
- `npm run lint`·`npm run build` 무오류
- Figma 시각 체크리스트([ui-contract §6](./contracts/ui-contract.md))는 Phase 1 상태 유지(구성 변경 없음)

### 실행 기록 (2026-09-14, dev 서버 · 로그인 상태 · 호스트/VM GET은 실서버, 오류·특수값은 `window.fetch` 대체)

| # | 결과 | 비고 |
|---|---|---|
| B1 | [X] | 진입 시 `GET /assets/virtual/hosts` 1건(StrictMode 중복은 abort 503), VM 요청 0건. 7호스트 8컬럼, 전체 7 |
| B2 | [X] | 분류 옵션 `전체`·`OpenStack`. 선택 시 요청 0건 |
| B3 | [X] | 호스트명 `COM0`(대문자) → rnd-com01·02·03 3건(대소문자 무시). 검색 대상을 별칭으로 바꾸면 즉시 0건 + "검색 결과가 없습니다.", 옵션 3종 유지, 요청 0건 |
| B4 | [X] | vCore 헤더 클릭 → 내림차순 전체 정렬(96·80·80·64·48·48·48), 요청 0건. 7건이라 페이지 이동은 대상 없음 |
| B5 | [X] | rnd-com01 펼침 → `GET /hosts/rnd-com01/vms` 1건(path = hostId). 접었다 다시 펼치면 요청 0건 |
| B6 | [X] | rnd-com02로 전환 → 이전 행 닫힘, com02 요청 1건, 패널에 com02 VM 2건만 표시 |
| B7 | [X] | vmCount 0인 rnd-all01에 chevron 표시, 펼치면 요청 1건(200 빈 배열) → "가상서버가 없습니다." |
| B8 | [X] | fetch 대체로 rnd-gpu01 VM 3건 반환 → 가상서버 수 컬럼은 서버 값 `1` 유지, 패널 3행 |
| B9 | [X] | fetch 대체(비배열 data) → 패널 안 "응답 형식을 해석할 수 없습니다. (data)" + 다시 시도. 상위 7행 유지, 토스트 0. 재시도 클릭 → 요청 1건 후 6행 정상 표시 |
| B10 | [X] | fetch 대체 403 빈 body → "권한이 없어 조회할 수 없습니다.", 행 0·전체 0(공통 client 인증 재시도로 요청 2건). 네트워크 오류 문구는 hidden 탭 재시도 일시정지로 미관찰 |
| B11 | [X] | 별칭·시리얼·데이터스토어 수·VM 별칭·클러스터·데이터스토어 `-`, 가상서버 수 0은 `0`, 할당된 코어 0은 `0` |
| B12 | [X] | ACTIVE 녹색, PAUSED·SHUTOFF 회색(실서버). fetch 대체 ERROR 빨강, `FOO_STATE` 회색 + 원값 라벨, null 상태 `-` 회색 |
| B13 | [X] | 다중 IP `10.0.0.197, 101.79.72.51` 쉼표 결합. `datastores: null` → `-`, `[]`(fetch 대체) → `-`, `['ds-a','ds-b']` → 쉼표 결합 |
| B14 | [X] | 새로고침 → 분류·검색어·정렬·펼침 초기화, `GET /hosts` 1건, VM 요청 0건. 이후 rnd-all01 재펼침 → VM 요청 1건(캐시 폐기 확인) |
| B15 | [X] | `focus`·`visibilitychange`·`online` 이벤트 디스패치 후 요청 0건. `refetchInterval` 코드 부재. 5분 실시간 대기는 생략 |
| B16 | [X] | 전 시나리오에서 토스트 0건, mutation 0건 |
| B17 | [X] | `npx tsc -b`·`npx eslint .`·`npx vite build` 0 오류. 금지 패턴 0건(`refetch` 오탐 제외 패턴으로 정정), `repository/` 부재, DIFF-001~019 코드 주석 19/19 |
