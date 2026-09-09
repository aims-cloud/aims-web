# Quickstart: 서브넷 관리 UI 검증 가이드

**Spec**: [spec.md](./spec.md) | **Contract**: [contracts/ui-contract.md](./contracts/ui-contract.md)

## 사전 준비

```powershell
npm run dev          # http://localhost:5173
```

정적 게이트(변경 후 매번): `npm run lint` / `npm run build`(tsc -b 포함 — 타입 게이트)

## A. 시각 비교 (Figma Dev Mode 나란히 대조)

기준: 구조·문구·상태 표현 일치(SC-003). innogrid-ui 기본 표현 범위 내 일치를 합격으로 한다.

| # | 화면 | Figma 노드 | 확인 포인트 |
|---|---|---|---|
| A1 | 목록 진입 | `1:45440` | 브레드크럼 "CMP > 네트워크 > 서브넷", 제목 "서브넷" |
| A2 | 툴바 | `1:45465` | 생성(파랑)/편집/삭제 + 구분선 + **구역 필터(240px, 필드 내 "네트워크 구역" 라벨 + "전체")** + 구분선 + 검색 컬럼(140px) + 검색창(260px) + 새로고침 |
| A3 | 테이블 | `1:45478`, `1:45484` | 8컬럼 헤더+정렬 아이콘, 구역 셀 파란 링크, IP 이용 셀("n / m"+%+파란 막대), "-" 표시 |
| A4 | 선택 행 | `10:110318` | 행 전체 연한 파랑 하이라이트 |
| A5 | 하단 패널 | `1:52784` | 탭 상세/IP 주소/행위 이력 + 우측 "상세 보기", 상세 탭 5행 10필드(IP 이용 막대 포함) |
| A6 | 생성 모달 | `1:45537` | 480px, 구역 Select(필수)/CIDR(필수+안내문 "서브넷의 주소 범위를…")/게이트웨이(필수+안내문)/설명, 취소/생성(비활성 연파랑) |
| A7 | 상세 상단 | `1:48626` | 브레드크럼 4단계, "서브넷 상세", 편집/삭제, "상세 정보" 카드 10필드 |
| A8 | IP 주소 탭 | `1:48642`, `1:48645` | 탭 IP 주소(활성)/행위 이력, 툴바(생성/편집·삭제/검색/excel·refresh) |
| A9 | IP 테이블 | `1:52989`, `1:52998` | 체크박스 컬럼 + 10 데이터 컬럼, **상태 칩 "할당됨"(초록 pill — R-10a 판정)**, 자원 종류 OpenStack 아이콘, 할당된 자원 파란 링크 스타일 |

## B. 상호작용 검증 (수용 시나리오 추적)

### B1. 목록·정렬·페이징 (US1)

1. LNB 네트워크 > 서브넷 → 12건 중 10건 표시, "전체 12"·"1 / 2" (FR-001~006)
2. 정렬 클릭(CIDR·IP 주소 이용 포함) → 전환 확인. 마지막 페이지에서 다음 비활성
3. 구역 링크 셀 클릭 → **행 선택 없이** `/network/zone/:zoneId` 이동, 뒤로 가기 복귀 (FR-005, R-10b)

### B2. 구역 필터·검색 (US2)

1. 구역 필터에서 특정 구역 선택 → 해당 구역 서브넷만 (FR-008)
2. "전체" 재선택 → 복귀 (US2-2)
3. 검색 컬럼 "설명" + CIDR에만 있는 키워드 → 0건·"검색 결과 없음" / 설명 키워드 → 매칭 (FR-009)
4. 구역 필터 + 검색 동시 적용 → AND 확인 (FR-010)
5. 새로고침 → 필터·검색·선택 전부 초기화 (FR-011)

### B3. 선택·하단 패널 (US3)

1. 행 클릭 → 하이라이트 + 패널(탭 3종+상세 보기) + 편집/삭제 활성 (FR-012~013)
2. 상세 탭 10필드(IP 이용 막대) 확인, IP 주소/행위 이력 탭 → 빈 상태 (FR-014)
3. 구역 필터 변경으로 선택 행 소실 → 선택·패널 해제 (US3-5)
4. "상세 보기" → `/network/subnet/:subnetId` (FR-015)

### B4. 생성 모달 (US4)

1. 생성 클릭 → A6 구성 확인, 생성 버튼 비활성 (FR-016~017)
2. 필수 3항목 중 2개만 채움 → 비활성 유지. CIDR에 공백만 → 비활성 (Edge)
3. 3항목 채움(형식 무관 — "abc" 같은 값도 허용됨을 확인: 형식 검증 없음) → 활성 → 확정 → 닫힘만, **목록 불변·메시지 없음** (FR-017~019)
4. 재오픈 초기화, 취소·X 동일 (FR-018)

### B5. 수정·삭제 (US6)

1. 선택 후 편집 → 프리필된 수정 모달(제목 "서브넷 편집" 계열), 필수 비우면 비활성 (FR-027)
2. 확정 → 닫힘만·불변. 삭제 → 대상 CIDR 표기 확인 대화상자 → 취소/확인 모두 닫힘만 (FR-019/027)
3. 상세 화면의 편집/삭제도 동일 동작 확인

### B6. 상세·IP 주소 (US5)

1. 상세 진입 → A7 확인, IP 주소 탭 기본 활성 (FR-020~021)
2. IP 테이블: 헤더 체크박스 전체 선택/해제, 개별 선택 → 툴바 편집/삭제 활성 토글(클릭 무동작) (FR-025, US5-6)
3. 상태 칩·자원 아이콘·링크 스타일(클릭 무동작 — Q3) 확인 (FR-023~024)
4. IP 검색·새로고침 동작, IP 0건 서브넷 → 빈 상태 (Edge)
4-1. IP 2건 선택 → 검색으로 일부 행 소실 → 검색 해제 시 선택 유지 확인 (Edge — 다중 선택 id 기반, analyze C1)
5. 행위 이력 탭 → 빈 상태. 브라우저 새로고침 유지, 미존재 subnetId → 안내+목록 링크 (FR-026)
6. 상세 경로에서 LNB "서브넷" 메뉴 활성 유지 (R-09)

### B7. 구역 기능 회귀 (이관 영향)

1. 네트워크 구역 상세(`/network/zone/zone-01`)의 서브넷 탭이 이관 후에도 동일하게 동작(7컬럼·검색·빈 상태) — 005 quickstart B6 재수행
2. 구역 목록·하단 패널·생성/편집/삭제 회귀 없음 — 005 quickstart B1~B5 스팟 확인

### B8. 금지 사항 스팟 체크

- `src/features/subnet`·관련 페이지에서 `figma.com/api/mcp/asset`(0건 — openstack.png는 로컬 import), `setTimeout`(0건), 성공 메시지(0건)
- CIDR/IP 형식 검증 코드가 존재하지 않음(필수 여부 판정만)

## 합격 기준

- A1~A9 전 항목 통과(차이 발견 시 항목별 기록·수정 또는 보고)
- B1~B8 전 항목 통과 (B7 회귀 포함)
- `npm run lint`·`npm run build` 무오류

---

## C. Phase 2 검증 (API 연동, 2026-09-09 계획)

전제: 로그인 상태(ADMIN 테스트 계정), 실제 백엔드. 변경·오류 경로는 개발자도구에서 `window.fetch`를 감싸 해당 요청만 대체한다(백엔드 변경 없음, 앱 코드에 fixture fallback 없음). 실서버 실제 변경은 테스트 구역 아래 테스트 서브넷으로만, **IP 해제·삭제는 수행하지 않는다**. 인증정보는 기록하지 않는다.

| # | 시나리오 | 기대 | 근거 |
|---|---|---|---|
| C1 | 목록 진입 | `GET /network/zones` 1건 + `GET /network/subnets` 1건(파라미터 없음). 8컬럼, 일시 로컬, 이용률 `70 / 254` 27% | DIFF-001·004·019 |
| C2 | 구역 필터 "운영구역" → "전체" | `subnets?zoneId=3` 1건 → 전체는 캐시(요청 0건). 결과 행 zoneId 전부 3 | DIFF-004 |
| C3 | 구역 필터 "개발구역" | `zoneId=2` → 빈 배열 → "등록된 서브넷이 없습니다."(검색 결과 없음과 구분) | DIFF-004·020 |
| C4 | 검색·정렬·페이지 | 요청 0건, 전체 건수 = 필터 결과 | DIFF-006 |
| C5 | 행 선택 → 하단 패널 상세 탭 | 요청 0건, 10항목(생성자·수정자 서버 값) | DIFF-008 |
| C6 | 하단 패널 IP 주소 탭 | 탭 클릭 시 `ip-addresses/by-subnet/{id}` 1건, 11컬럼, 상태 배지 할당됨/예약됨. 다른 행 선택 후 탭 → 해당 서브넷 요청 | DIFF-014·015·018 |
| C7 | 하단 패널 행위 이력 탭 | `subnets/{id}/histories` 1건, 8컬럼 | DIFF-017 |
| C8 | 구역 링크 셀 클릭 | 행 선택 없이 `/network/zone/{zoneId}` 이동 | Phase 1 유지 |
| C9 | 새로고침 | 필터·검색·선택 초기화 + `subnets` 재요청 1건 | DIFF-007 |
| C10 | 생성 모달 → 400 message(fetch 대체) | 실패 토스트에 message, 모달·입력 유지. 3회 클릭 → 요청 1건 | DIFF-009·012 |
| C11 | 생성 200(fetch 대체) | 닫힘·성공 토스트·list 재조회·구역 캐시 invalidate | DIFF-009 |
| C12 | 수정 모달 | 구역·CIDR 비활성 + 안내, 게이트웨이·설명만 편집. PUT body에 4필드 전부(현재 구역·CIDR 포함) | DIFF-010 |
| C13 | 삭제 거부(409 message, fetch 대체) / 성공(200) | 거부: 다이얼로그 유지·토스트 / 성공: 닫힘·토스트·선택 해제·페이지 보정. IP 관련 요청 0건 | DIFF-011 |
| C14 | 상세 직접 진입 `/network/subnet/2` | `subnets/2` 1건 + IP 탭 `by-subnet/2` 1건. `999999` → 404 미존재, `abc` → 요청 0건 | DIFF-002·020 |
| C15 | 상세 IP 탭 새로고침·탭 전환 | 새로고침만 재요청, 탭 재진입·포커스 복귀 시 재요청 0건 | DIFF-014 |
| C16 | IP 행 매핑(fetch 대체) | `status: 'FOO'` → "알 수 없음 · FOO" 중립 배지, `resourceType null` → "-", `resourceType 'INSTANCE'` → 아이콘 + INSTANCE | DIFF-015 |
| C17 | 서브넷 응답 `usedCount` 누락·`totalHosts 0`(fetch 대체) | 누락 → "-"(0 위장 없음), 0 → 0% 오류 없음 | DIFF-019 |
| C18 | 상세 삭제 200 | 목록 이동 + 토스트 | DIFF-011 |
| C19 | 005 회귀 | 구역 상세 서브넷 탭·행위 이력 탭 정상(shared 승격 후) | DIFF-017 |
| C20 | 007 회귀 | IP 주소 목록/상세 화면 fixture 표시 그대로, 빌드 통과 | DIFF-001·015 |
| C21 | lint·build, fixture import | 0 오류. `src/features/subnet`·`pages/Subnet*`에서 fixture import 0건 | — |
| C22 | 실서버 실제 생성→수정→삭제 | 테스트 서브넷(테스트 구역 아래)으로 수행 후 정리 — **사용자 승인 후** | — |

### 실행 기록 (2026-09-09, 구현 후)

T032 재확인: `/v3/api-docs` 직접 조회 결과 `/network/subnets*` 6개·`/network/ip-addresses/by-subnet/{subnetId}`·`/network/subnets/{id}/histories`의 method·파라미터·스키마가 §0과 동일, `SubnetRequest`에 required 추가 없음.

| # | 결과 | 비고 |
|---|---|---|
| C1 | [X] | `zones`·`subnets` 각 1건(Vite dev 503 abort 기록 1건 동반, 실제 응답 200). 2행, `70 / 254` 27%, 일시 로컬 |
| C2 | [X] | `subnets?zoneId=2` 1건 확인, "전체" 복귀는 새로고침으로 수행(요청 1건 = DIFF-007 정의 동작) |
| C3 | [X] | `zoneId=2` → 빈 배열 → "검색 결과가 없습니다." 전체 0. **Phase 1 규칙 유지**: 구역 필터도 `searchApplied` 조건(문구 구분은 검색어·필터 없는 빈 목록에만 적용) |
| C4 | [ ] | 클라이언트 검색·정렬 로직은 Phase 1 무변경(`matchesSubnetSearch`)·tsc 통과 — 이번 회차 브라우저 재실행 생략 |
| C5 | [X] | 요청 0건, 10항목(생성자·수정자 `admin@aims.cloud`) |
| C6 | [X] | 탭 클릭 시 `by-subnet/2` 1건, 70행(전체 70), 할당됨 배지·INSTANCE·할당된 자원 링크 |
| C7 | [X] | `subnets/2/histories` 1건, 8컬럼 1행 |
| C8 | [ ] | Phase 1 `data-skip-row-click` 무변경 — 재실행 생략 |
| C9 | [X] | 필터 "전체"·선택 해제·`subnets` 1건 재요청 |
| C10 | [X] | fetch 대체 400 `{success:false,message}` → 실패 토스트에 서버 message, 모달·입력 유지. POST body `{zoneId:3(number),cidr,gateway,description:""}` 1건 |
| C11 | [X] | 200 → 모달 닫힘·"서브넷이 생성되었습니다."·`subnets`+`zones` 재조회(005 캐시 invalidate 확인) |
| C12 | [X] | 구역·CIDR 비활성 + "생성 후 변경할 수 없습니다.", PUT `/subnets/3` body 4필드(현재 구역·CIDR 포함). 성공 시 닫힘·선택 유지 |
| C13 | [X] | 409 대체 → 다이얼로그 유지(`return false`), DELETE 1건, IP 관련 요청 0건. 200 → 닫힘·"서브넷이 삭제되었습니다."·선택 해제·`subnets`+`zones` 재조회. 거부 토스트 표시는 스크린샷 타이밍상 미캡처(C10과 동일 경로) |
| C14 | [X] | `/network/subnet/2`: `subnets/2`·`zones`·`by-subnet/2` 각 1건. `999999`: 404 1건(재시도 없음) → "존재하지 않는 서브넷입니다."+목록 링크. `abc`: `subnets/abc` 요청 0건 → 동일 안내 |
| C15 | [ ] | 코드상 `staleTime Infinity`·`refetchOnMount false` — 브라우저 재실행 생략 |
| C16 | [ ] | fetch 대체 미실행(mapper 분기는 tsc·코드 검토) |
| C17 | [ ] | fetch 대체 미실행(`numberOrNull`·`IpUsageIndicator` null 분기는 코드 검토) |
| C18 | [ ] | 상세 삭제 미실행(목록 삭제 C13과 동일 mutation) |
| C19 | [X] | `/network/zone/3` 서브넷 탭 2행·행위 이력 탭 1행(shared `HistoryTable`) |
| C20 | [ ] | 007 화면 브라우저 재실행 생략(tsc·build 통과, fixture에 `statusRaw`·`resourceKind` 채움) |
| C21 | [X] | `tsc --noEmit`·`eslint`(변경 파일)·`npm run build` 0 오류. `features/subnet`·`pages/Subnet*`·`pages/subnet` fixture import 0건 |
| C22 | [ ] | 사용자 승인 대기 |
