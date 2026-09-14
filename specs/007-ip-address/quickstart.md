# Quickstart: IP 주소 관리 UI 검증 가이드

**Spec**: [spec.md](./spec.md) | **Contract**: [contracts/ui-contract.md](./contracts/ui-contract.md)

## 사전 준비

```powershell
npm run dev          # http://localhost:5173
```

정적 게이트(변경 후 매번): `npm run lint` / `npm run build`(tsc -b — 타입 게이트)

## A. 시각 비교 (Figma Dev Mode 나란히 대조)

기준: 구조·문구·상태 표현 일치(SC-003). innogrid-ui 기본 표현 범위 내 일치 합격.

| # | 화면 | Figma 노드 | 확인 포인트 |
|---|---|---|---|
| A1 | 목록 진입 | `1:53572` | 브레드크럼 "CMP > 네트워크 > IP주소", 제목 "IP주소" |
| A2 | 툴바 | `1:53597` | 생성/편집/삭제 + 구역 필터(200px, "네트워크 구역·전체") + **서브넷 필터(200px, 비활성 시각 — R-08b 판정)** + 상태 필터(160px) + 검색 컬럼(기본 "IP 주소") + 검색창 + 새로고침 |
| A3 | 테이블 | `1:55120`, `1:55133` | 체크박스+11컬럼(수정 일시 없음), 구역·서브넷 파란 링크, 상태 칩(할당됨 초록/예약됨 — R-08a 판정), 자원 종류=텍스트·할당된 자원=아이콘+링크, "-" 표시 |
| A4 | 작업 대상 행 | `10:110320` | 행 본문 클릭 시 연한 파랑 하이라이트(R-08d) |
| A5 | 하단 패널 | `1:53713`, `1:53717` | 탭 상세/IP 주소/행위 이력 + "상세 보기", 14필드(링크·칩·"이름 (id)" 병기 포함) |
| A6 | 생성 모달 | `3:57269` | 480px, 안내 배너, 생성 방식 라디오(단일/범위 세로·단일 선택), 구역 Select, **서브넷 비활성("데이터가 존재하지 않습니다.")**, **4옥텟 IP 입력(단일 보더 박스·"." 구분)**, 설명, 취소/생성(비활성) — IP 필드 하단 안내문은 미표시(Assumptions: Figma 오기) |
| A7 | 상세 상단 | `3:57619` | 브레드크럼 4단계, "IP 주소 상세", 편집/삭제, "상세 정보" 카드 14필드 |
| A8 | 행위 이력 | `3:57638`, `3:58517` | "행위 이력" 단독 탭, 작업 버튼 없는 툴바(검색+새로고침), 8컬럼(결과=일반 텍스트), 페이징 |

## B. 상호작용 검증

### B1. 목록·정렬·페이징·링크 (US1)

1. LNB 네트워크 > IP주소 → 12건 중 10건, "전체 12"·"1 / 2" (FR-001~002·006)
2. 정렬 전환, 끝 페이지 이동 불가 확인
3. 구역 링크 클릭 → 행 상태 변화 없이 `/network/zone/:zoneId` 이동, 뒤로 가기 / 서브넷 링크 → `/network/subnet/:subnetId` (FR-003)

### B2. 필터·검색 (US2)

1. 초기: 서브넷 필터 비활성 확인 (FR-008)
2. 구역 선택 → 서브넷 필터 활성 + 해당 구역 서브넷만 옵션 → 서브넷 선택 → 목록 좁힘 (US2-3)
3. 구역을 "전체"로 → 서브넷 선택 해제·재비활성 (US2-4)
4. 상태 필터 "예약됨" → 예약 IP만 (FR-009)
5. 필터+검색 AND, 결과 0건 문구 구분 (FR-011)
6. 새로고침 → 전부 초기화 (FR-011)

### B3. 다중 선택·작업 대상·하단 패널 (US3)

1. 헤더 체크박스 전체 선택/해제, 개별 선택 — 1건 선택 시 편집·삭제 활성, 2건 이상 시 **편집 비활성·삭제 활성**(Assumptions) (FR-012)
2. 행 본문 클릭 → 하이라이트 + 패널(탭 3종·상세 보기). **체크박스 클릭은 작업 대상을 바꾸지 않음**(R-08c) (FR-013)
3. 상세 탭 14필드 확인(구역·서브넷 링크 동작, 칩, "이름 (id)"), IP 주소·행위 이력 탭 → 빈 상태 (FR-013)
4. 필터로 작업 대상 소실 → 하이라이트·패널 해제, 체크 선택 유지 (FR-014, Edge)
5. "상세 보기" → `/network/ip-address/:ipId` (FR-014)

### B4. 생성 모달 (US4)

1. 생성 클릭 → A6 구성. 생성 버튼 비활성 (FR-015·018)
2. 구역 선택 → 서브넷 활성·해당 구역 옵션. 구역 변경 → 서브넷 초기화 (US4-2)
3. **IP 입력**: 옥텟에 문자 입력 → 무시(숫자만), 3자리 입력 → 다음 옥텟 자동 포커스, "999" 같은 값도 허용됨(범위 검증 없음 — FR-016 확인)
4. 라디오 "범위" 전환 → 입력 영역 동일 유지 (FR-017)
5. 필수 4요건 충족 → 활성 → 확정 → 닫힘만·목록 불변·메시지 없음 (FR-018~019)
6. 재오픈 초기화, 취소·X 동일

### B5. 편집·삭제 (US6)

1. 1건 선택 → 편집 → 프리필(구역·서브넷·4옥텟·설명) 모달, 필수 비우면 비활성 (FR-023)
2. 3건 선택 → 삭제 → 확인 대화상자에 건수 표기 → 취소/확인 모두 닫힘만 (FR-023·019)
3. 상세 화면의 편집/삭제 동일 동작 (US6-5)

### B6. 상세·행위 이력 (US5)

1. 상세 진입 → A7·A8 확인, 행위 이력 검색("사용자"/"내용" 컬럼 한정)·정렬·페이징 (FR-020~021)
2. 이력 0건 IP → 빈 상태. 미존재 ipId 직접 URL → 안내+목록 링크. 브라우저 새로고침 유지 (FR-022)
3. 상세 경로에서 LNB "IP주소" 활성 유지 (R-09)

### B7. 이관 회귀 (R-01)

1. 서브넷 상세(`/network/subnet/subnet-01`)의 IP 주소 탭이 이관 후 동일 동작(다중 선택·상태 칩·아이콘·검색) — 006 quickstart B6 재수행
2. 서브넷 목록·구역 기능 스팟 회귀(006 B1~B5 표본)

### B8. 금지 사항 스팟 체크

- `src/features/ip-address`·관련 페이지: `figma.com/api/mcp/asset` 0건(openstack은 shared 로컬), `setTimeout` 0건, 성공 메시지 0건
- IP 범위(0~255)·완전성·충돌 검증 코드 0건 — 옥텟 숫자·3자리 제한만 존재
- `isDisabled` 사용처가 종속 서브넷 Select 2곳(필터·모달)뿐인지 확인(예외 최소화)

## 합격 기준

- A1~A8 전 항목 통과(R-08a/b/d 판정 결과 기록 포함)
- B1~B8 전 항목 통과(B7 회귀 포함)
- `npm run lint`·`npm run build` 무오류

## C. Phase 2 검증 (API 연동, 2026-09-10 계획)

전제: 로그인 상태(ADMIN 테스트 계정), 실제 백엔드. 변경·오류 경로는 개발자도구에서 `window.fetch`를 감싸 해당 요청만 대체한다(백엔드 변경 없음, 앱 코드에 fixture fallback 없음). 실서버 실제 변경은 **승인된 테스트 서브넷의 예약(RESERVED) IP로만**, 할당(ALLOCATED) IP는 편집·삭제 대상으로 쓰지 않는다. 인증정보는 기록하지 않는다. 계약: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md).

**C0 (착수 직전 필수, FR-033)**: `/v3/api-docs` 직접 재조회 → `/network/ip-addresses*` 7개의 method·파라미터·스키마가 api-contract §0과 같은지, `ReserveIpRequest`·`UpdateIpRequest`에 required가 추가되지 않았는지 확인해 이 절 상단에 1줄 기록. `GET /network/ip-addresses/{ipId}`(존재 id·`999999`·`abc`)·`histories?subnetId=`(예약 IP가 있는 서브넷) 실측값을 api-contract §3에 추기. 변경 시 계약·DIFF 먼저 갱신.

| # | 시나리오 | 기대 | 근거 |
|---|---|---|---|
| C1 | 목록 진입 | `GET /network/zones` 1건 + `GET /network/ip-addresses`(파라미터 없음) 1건. 12컬럼, 상태 배지 할당됨/예약됨, 자원 종류 원문, 일시 로컬, 생성자 `openstack-sync` 원문 | DIFF-001·003·005 |
| C2 | 구역 필터 선택 → 서브넷 필터 활성 → 서브넷 선택 | `subnets?zoneId=` 1건(옵션) + `ip-addresses?zoneId=` 1건 → `ip-addresses?zoneId=&subnetId=` 1건. 체크 선택 초기화. 구역 "전체" 복귀 → 서브넷 해제·비활성 | DIFF-005·008·019 |
| C3 | 구역 빠르게 A→B 전환 | 서브넷 옵션이 B 구역 응답만 표시(A 응답이 늦게 와도 덮어쓰지 않음 — 구역별 key) | DIFF-008 |
| C4 | 상태 필터 "예약됨" / 검색 컬럼 "할당된 자원" + 검색어 | `status=RESERVED` / `searchField=RESOURCE&keyword=` 요청 1건씩. 빈 결과 → "검색 결과가 없습니다." | DIFF-005·006 |
| C5 | 정렬·페이지 이동·탭 재진입·창 포커스 복귀 | 요청 0건(전체 배열 클라이언트 처리, 자동 재조회 없음). 페이지 이동 시 체크 유지 | DIFF-005·007·019 |
| C6 | 헤더 체크박스 | 현재 페이지 행만 선택/해제(전체 페이지가 선택되면 보정 필요 — 렌더 검증 기록). 툴바 "현재 페이지 N건 선택" | DIFF-019, Clarify Q2 |
| C7 | 행 본문 클릭 → 하단 패널 상세 탭 / 행위 이력 탭 / IP 주소 탭 | 상세 탭 요청 0건(14필드). 행위 이력 탭 클릭 시 `histories?subnetId=` 1건 + 안내문 "이 IP가 속한 서브넷의 IP 주소 행위 이력입니다". IP 주소 탭 빈 상태. 체크박스 클릭은 작업 대상 불변 | DIFF-016·017 |
| C8 | 구역·서브넷 링크 셀 | 행 선택·작업 대상 변화 없이 각 상세 이동 | Phase 1 유지 |
| C9 | 새로고침 | 필터·검색·선택·작업 대상 초기화 + `ip-addresses` 재요청 1건 | DIFF-007 |
| C10 | 생성 모달(단일) → 400 message(fetch 대체) | POST body `{subnetId:number, ipStart:"a.b.c.d", description}`(zoneId·ipEnd 없음). 실패 토스트에 서버 message, 모달·입력 유지. 3회 클릭 → 요청 1건 | DIFF-009·013 |
| C11 | 생성(단일) 200(fetch 대체) | 닫힘·"IP 주소가 예약되었습니다."·`ip-addresses` 재조회 + `subnets` 캐시 invalidate | DIFF-009·021 |
| C12 | 생성 모달 "범위" 전환 | 시작·끝 2개 4옥텟 입력 표시, 8옥텟 모두 입력 시 활성. POST body에 `ipStart`·`ipEnd`. 시작>끝 입력도 전송됨(클라이언트 검사 없음) → 서버 message | DIFF-010, Clarify Q5 |
| C13 | 편집 모달(체크 1건) | 라디오 비표시, 구역·서브넷·IP 비활성 + "생성 후 변경할 수 없습니다", 설명만 편집. PUT body `{description}`만. 성공 시 닫힘·토스트·행 갱신. 체크 2건이면 편집 비활성 | DIFF-011 |
| C14 | 삭제 3건(fetch 대체: 2건 200·1건 409 message) | 확인 문구에 첫 IP + "외 2건", 다른 페이지 선택 포함 시 "이 중 M건은 현재 페이지에 표시되지 않습니다", 할당 행 포함 시 경고. DELETE **순차** 3건(동시 1건). 결과: 실패 1건만 다이얼로그에 남음 + issue 토스트 "3건 중 1건 삭제에 실패했습니다. …". 성공 2건 선택 제거. IP 관련 다른 요청 0건 | DIFF-012·013, Clarify Q1 |
| C15 | 삭제 전부 성공 | 닫힘·"IP 주소 N건이 삭제되었습니다."·선택 해제·마지막 페이지 보정·`ip-addresses`+`subnets` 재조회 | DIFF-012·021 |
| C16 | 상세 직접 진입 `/network/ip-address/{id}` | `ip-addresses/{id}` 1건 + `histories?subnetId=` 1건. `999999` → 미존재 안내+목록 링크, `abc` → 요청 0건 | DIFF-002·015·016 |
| C17 | 상세 편집·삭제 | C13·C15와 동일, 삭제 성공 시 목록 이동 | DIFF-011·012 |
| C18 | 매핑(fetch 대체) | `status:'FOO'` → "알 수 없음 · FOO" 중립 배지(할당됨/예약됨으로 위장 없음), `resourceType null` → "-", `portGroup 'internal'` → 이름만 | DIFF-003·004 |
| C19 | 오류 상태(fetch 대체 403 빈 body / 네트워크 차단) | 목록 "권한이 없어 조회할 수 없습니다." / 네트워크 문구, 이전 행 미표시 | DIFF-018 |
| C20 | 006 회귀 | 서브넷 상세·하단 패널 IP 탭(`by-subnet`)·서브넷 목록 정상, IP 예약 생성 후 서브넷 `usedCount` 갱신 확인 | DIFF-021 |
| C21 | 005 회귀 | 구역 목록·상세 정상(fixture 삭제 영향 없음) | DIFF-001 |
| C22 | lint·build, fixture import | 0 오류. `src`에서 `model/fixtures` import 0건, fixture 파일 3개 부재 | — |
| C23 | 금지 사항 스팟 체크 | `setTimeout` 0건, `/api/v1/ips` 0건, 범위 IP 배열 전개 0건, 0~255·순서·상한 검증 코드 0건, DIFF 주석이 대응표 ID와 일치 | DIFF-010·014·020 |
| C24 | 실서버 실제 예약 생성(단일 1건·범위 2~3건) → 설명 편집 → 삭제 | 승인된 테스트 서브넷에서 수행 후 정리 — **사용자 승인 후**. `ipEnd` 단일 처리·범위 포함 여부·응답 정수 의미를 api-contract §4에 실측 추기 | §E |

### 실행 기록 (2026-09-14, 구현 후 — Chrome MCP, ADMIN 로그인은 사용자가 수행)

C0: `/v3/api-docs` 재조회 결과 `/network/ip-addresses*` 7개의 method·파라미터·스키마가 api-contract §0과 동일, `ReserveIpRequest`·`UpdateIpRequest` required 미추가. 변경 요청은 미실행. GET 실측: `GET /network/ip-addresses` 200 82건, `/{73}` 200, `/999999` 404, `histories?subnetId=3` 200 3건(CREATE·SUCCESS), 403은 fetch 대체로만 확인.

| # | 결과 | 비고 |
|---|---|---|
| C1 | [X] | `zones`·`ip-addresses` 각 1건(Vite dev 503 abort 기록 동반, 실제 200). 82건 9페이지, 예약됨 배지, 생성자 원문 |
| C2 | [X] | 구역 선택 → `subnets?zoneId=3` + `ip-addresses?zoneId=3`, 서브넷 선택 → `?zoneId=3&subnetId=3`. 체크 초기화 |
| C3 | [ ] | 구역 A→B 빠른 전환은 브라우저 자동화 속도상 재현 불가 — 구역별 query key 분리로 설계상 보장(R-15), 코드 리뷰로 대체 |
| C4 | [X] | `status=ALLOCATED` / `searchField=IP&keyword=172.20.0.1` 각 1건, 결과 0건 → "검색 결과가 없습니다." |
| C5 | [X] | 페이지 이동 시 요청 0건·체크 유지(2건→page2 유지) |
| C6 | [X] | **설치본 HeaderCheckbox가 82건(전체 페이지) 선택 → R-15a 판정 후 Checkbox+`toggleAllPageRowsSelected`로 보정**, 재검증 10건(현재 페이지)·page2 미선택·건수 유지. 툴바 "N건 선택 (전체 선택은 현재 페이지 기준)" |
| C7 | [X] | 행 클릭 → 패널(체크 건수 불변). 행위 이력 탭 → `histories?subnetId=3` 1건, 3행, 안내문. IP 주소 탭 빈 상태 |
| C8 | [ ] | Phase 1 `data-skip-row-click` 무변경 — 재실행 생략 |
| C9 | [X] | 필터·선택 초기화. **초기 구현은 캐시된 `list({})`를 재요청하지 않아 `removeQueries`로 보정** 후 재요청 확인 |
| C10 | [X] | fetch 대체 400 → 토스트에 서버 message, 모달·입력 유지. POST body `{subnetId:3, ipStart, description}`(zoneId·ipEnd 없음) |
| C11 | [X] | 200 → 닫힘·"IP 주소가 예약되었습니다."·`ip-addresses` + `subnets?zoneId=` 재조회 |
| C12 | [X] | 범위 전환 → 시작~끝 2입력, body `ipStart`·`ipEnd` 포함. 입력 폭은 컨테이너 맞춤으로 보정 |
| C13 | [X] | 라디오 비표시·구역/서브넷/IP 비활성+안내, PUT `/73` body `{description}`만, 성공 토스트·재조회. 편집 모달의 생성 안내 배너는 비표시로 보정 |
| C14 | [X] | 3건 → DELETE 73·74·75 **순차**(타임스탬프 순), 1건 409 → 다이얼로그에 실패 1건만 잔여, issue 토스트 "3건 중 1건 삭제에 실패했습니다. {message}", 체크 1건으로 축소, 성공 건 재삭제 없음 |
| C15 | [X] | 잔여 1건 확인 → 200 → 닫힘·"IP 주소가 삭제되었습니다."·재조회·선택 해제 |
| C16 | [X] | `/network/ip-address/73` → `/73`·`histories?subnetId=3`·`zones` 각 1건. `999999` → 404 미존재+링크, `abc` → 요청 0건 |
| C17 | [ ] | 상세 편집·삭제는 목록과 같은 훅·컴포넌트(코드 공유) — 브라우저 재실행 생략 |
| C18 | [X] | `status:'FOO'` → "알 수 없음" 중립 배지, `resourceType 'INSTANCE'` → 아이콘+INSTANCE, `portGroup` 이름만. **동일 IP 문자열·다른 id 2행 → 각각 선택(2건)** |
| C19 | [X] | 403 빈 body(fetch 대체) → "권한이 없어 조회할 수 없습니다.", 행 미표시 |
| C20 | [X] | 서브넷 상세(`/network/subnet/3`) 정상, IP 예약 성공 시 `subnets` 캐시 invalidate 요청 확인(C11) |
| C21 | [X] | 구역 목록 정상(fixture 삭제 영향 없음) |
| C22 | [X] | lint·tsc·build 0 오류, `model/fixtures` import 0건(다른 feature 제외), fixture 3파일 부재 |
| C23 | [X] | `setTimeout`·`/api/v1/ips` 0건, 범위 배열 전개 없음, 순서·상한 검증 코드 없음, DIFF 주석 22종 매트릭스 대조 |
| C24 | [ ] | 실서버 실제 변경 — **사용자 승인 대기**(T066) |

### 합격 기준 (Phase 2)

- C0 기록 후 C1~C23 통과(C6 HeaderCheckbox 범위 판정 기록 포함), C24는 승인 시에만
- `npm run lint`·`npm run build` 무오류
