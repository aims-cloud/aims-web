# Quickstart: 관측 알람 관리 UI 검증

## 사전 준비

```powershell
npm run dev   # 기본 http://localhost:5173 (점유 시 5174+)
```

브라우저에서 `/observability/alarm` 진입 (LNB: 관측 > 알람). 정적 게이트:

```powershell
npm run lint
npm run build
```

## US1 — 발생 이력 검색·필터링 (P1)

1. 알람 페이지 진입 → 발생 이력 탭 활성, 테이블에 fixture 12건과 11개 컬럼(Figma 10:22537) 표시.
2. 알람 레벨 Select에서 '심각' 선택 → 심각 행만 남음. 검색대상+검색어 입력 → AND로 좁혀짐.
3. 조건 조합 결과 0건 → 빈 상태 문구 표시(US9 겸증).
4. 새로고침 아이콘 → 필터·검색 초기화.

## US2 — 전송 결과·알람 확인 (P1)

1. 알림 전송 이력 숫자 클릭 → 행 아래 확장: 대상(개인/조직 칩)·채널별 전송 결과 칩(성공 초록/실패 빨강/전송중 파랑, 조직은 성공·전송중·실패 카운터)·메시지 버튼.
2. 이메일 버튼 → 메시지 상세 Modal(720): KV + 제목/본문 + 전송 대상 목록. 조직 대상이면 총 대상자 수·전송 결과 카운터 행 추가, 실패 수신자의 ⓘ hover 시 실패 사유 툴팁.
3. SMS 버튼 → 전화번호 수신 주소·SMS 본문 템플릿 변형 확인.
4. '미확인' 버튼 → 알람 확인 Modal(480): 요약 박스 + 필수 확인 내용. 미입력 시 확인 disabled, 입력 후 확인 → Modal만 닫힘(목록 불변 — Clarification B).
5. 확인된 행의 버튼 → 알람 확인 내역 Modal(720): 확인 일시·확인자·확인 내용 포함 KV.

## US3 — 정책 목록·상세 (P1)

1. 정책 탭 전환 → 체크박스 테이블 10건(Figma 10:31004).
2. 행 1건 체크 → 하단 패널: 상세 KV 6행. 대상 자원/전송 대상/발생 이력 탭 각각 표·필터 동작(발생 이력은 해당 정책 건만).
3. '상세 보기' → `/observability/alarm/policy/:id` 이동. 상세 정보 카드 + 알람 정책 상세 카드(3탭+페이징, Figma 10:35625). breadcrumb CMP>관측>알람. 뒤로가기 → 목록 복귀.

## US4 — 생성·편집·복제·삭제 진입 (P2)

1. 선택 0건: 편집·복제·삭제 비활성. 1건 선택 시 활성.
2. 생성 → `/observability/alarm/policy/create` 마법사(1단계, 이전 disabled).
3. 편집/복제 → 값이 채워진 마법사(breadcrumb 편집/복제).
4. 삭제 → AlertDialog, 확정 시 닫힘 + 선택 해제, 목록 불변.

## US5 — 대상 선택 (P2)

1. 알람 종류: 메트릭 알람 선택 상태(파랑), 로그 알람 클릭 불가 카드 2장 시각 확인.
2. 필수 미입력 상태로 '다음' → 진행 차단 + 오류 표시(US9 겸증).
3. 정책명·역할·배포영역·대상 자원 유형 입력, 대상 범위 '개별' 선택 → 대상 자원 다중 Select 표시, 선택 항목이 X 칩으로 나열.
4. '다음' → 2단계 이동.

## US6 — 조건 설정 (P2)

1. 미리보기: 유형·메트릭 미선택 시 "유형과 메트릭을 선택해주세요." 빈 상태 → 선택 시 제목+기간 Select+라인 차트(0~100).
2. 임계값·연산자 선택, 알람 레벨 라디오(기본 정보) 변경.
3. '이전' → 1단계 값 유지 확인(FR-021) → '다음' 재진행.

## US7 — 전송 설정 (P2)

1. 조직 트리 펼침/접힘, 팀 클릭 → 우측 멤버 목록 갱신, 팀/멤버 체크.
2. '추가 ≫' → 선택된 수신자 표에 조직/개인 유형으로 추가. 체크 후 '≪ 제거' → 제거.
3. 알림 방식 Email/SMS 체크(최소 1개 필수).

## US8 — 요약·완료 (P2)

1. 4단계: 대상 선택/조건 설정/전송 설정 3섹션에 1~3단계 입력값 그대로 표시(SC-003), 조건 지속 시간 '즉시' 고정.
2. '생성' → 알람 페이지 복귀, 목록 불변. '취소' → 동일 복귀 + Draft 폐기(재진입 시 빈 마법사).

## US9 — 상태 구분 (P3)

- 빈 목록(US1-3), 필수 오류(US5-2), 전송 상태 3색 칩(US2-1)이 각각 시각적으로 구분되는지 확인.

## 최종 게이트

1. `npm run lint` 0 오류 · `npm run build` 성공.
2. 대표 화면(발생 이력, 메시지 상세 Modal, 정책 목록, 마법사 1·3·4단계) Figma 스크린샷 대조.
3. 콘솔 오류 0건, 네트워크 요청(가짜 API) 0건.


---

# Phase 2 Quickstart: API 연동 검증 (2026-09-08)

## 사전 준비

- 023 로그인 상태(`/login`에서 직접 로그인). `.env.local`에 `VITE_DEV_PROXY_TARGET` 설정. DevTools Network에서 `/api/v1/monitoring/alarms/*` 관찰.
- **차단**: 알람 endpoint가 ADMIN 토큰에도 403(DIFF-031)이면 모든 절차가 권한 오류 상태로만 확인된다. 백엔드 수정 후 수행.
- 이 절차의 변경 동작(확인·생성·편집·삭제·복제)은 실제 데이터를 바꾼다. 테스트 정책 이름에 `[TEST]`를 붙이고 종료 시 삭제한다.

## P2-1 발생 이력 목록 (FR-030·035a)

1. 알람 페이지 진입 → `GET /histories?page=1&size=10&from=오늘&to=오늘` 1건, 로딩 → 목록. 페이징 세트 = `totalElements`.
2. 레벨 Select '심각' → `level=CRITICAL`, page 1. 기간 프리셋 '최근 7일' → 캘린더 값 갱신·`from/to` 변경. 검색어 Enter → `keyword`. 검색대상 Select는 비활성.
3. 발생 일시 헤더 정렬 → `sort=occurredAt,asc`. 다른 컬럼 정렬 비활성.
4. 2페이지 → `page=2`. 빠른 조건 변경 시 이전 요청 취소·최종 결과만 표시.
5. 새로고침 → 오늘~오늘·필터 초기·page 1 재요청.
6. 역할·배포영역 Select: ~~DIFF-005 확인 전 비활성 + 문구~~ → 2026-09-29 이후 P2-9 참조(구현 전까지는 비활성 유지).

## P2-2 확장 행·전송 결과 (FR-034)

1. 알림 전송 이력 숫자 클릭 → `GET /histories/{id}/deliveries` 1건, 서브테이블 로딩 → 개인 단일 상태 칩 / 조직 카운트 칩.
2. `deliveryCount=0` 행은 확장 불가.

## P2-3 메시지 상세 (FR-035)

1. 이메일/SMS 버튼 → `GET .../deliveries/{deliveryId}/message?channel=EMAIL|SMS`. 본문 줄바꿈 표시, 제목 헤더 없음. 조직이면 요약 행.
2. 전송 대상 표는 대상 유형·ID 열만(DIFF-009). 재발송 버튼 없음.

## P2-4 알람 확인 (FR-033·045)

1. '미확인' → Modal, 내용 미입력 시 확인 비활성. 입력 후 확인 → `POST .../acknowledge` 1건, 더블클릭 요청 1건.
2. 성공 → Modal 닫힘, 목록 재조회로 '확인' 버튼으로 바뀜. '확인' 클릭 → `GET .../acknowledgement` → 내역 Modal.
3. 실패(네트워크 차단) → Modal 유지·오류 문구, 목록 미변경.

## P2-5 정책 목록·상세 (FR-036)

1. 정책 탭 → `GET /policies?page=1&size=10`. 컬럼 7개(알림 방식 제외).
2. 행 선택 → 하단 패널 `GET /policies/{id}` → KV(알림 방식 = channels 조합). 대상 자원 탭 → `GET .../resources?page=1&size=10`, 전송 대상 탭 → `.../recipients`, 발생 이력 탭 → `GET /histories?policyId=`.
3. 상세 보기 → `/observability/alarm/policy/:id`, 새로고침 시 동일 화면(캐시 없으면 로딩 → 상세). `/policy/abc` → Not Found 문구, 미존재 id → 404 문구, 권한 없음 → 403 문구.

## P2-6 정책 생성 (FR-037·039~041·047·048)

1. 생성 → 1단계: 역할·배포영역 Select(~~DIFF-005 확인 전 비활성~~ → P2-9), 자원 유형 선택, 범위 '전체'(개별은 DIFF-019 확인 전 비활성).
2. 2단계: `GET /metric-catalog?resourceType=` → 유형·메트릭 옵션(단위 라벨). 자원 유형 변경 후 재진입 시 조건 초기화 + 안내 문구. 미리보기는 안내 문구(DIFF-022).
3. 3단계: `GET /recipient-candidates` → 1단 트리. 같은 사람 두 번 추가 시 1건만. 채널 ≥1 미충족 시 진행 차단.
4. 4단계 요약 → '생성' → `POST /policies` 1건(body: alarmType METRIC, targetScope ALL, condition{operator GT 등, threshold 숫자}, delivery{durationSeconds 0, channels, recipients}). 성공 → 목록 복귀·새 정책 표시. 실패 → 4단계 유지·오류 문구.

## P2-7 편집·복제·삭제 (FR-037a·038·042a·049)

1. 편집 → `GET /policies/{id}` + `/recipients`(+ INDIVIDUAL이면 `/resources` 전량) → 1·3단계 채워짐, 2단계 비어 있고 `criterion` 참고 문구. 조건 재입력 전 저장 불가. 저장 → `PUT /policies/{id}` body에 `alarmType`·`durationSeconds` 보존.
2. 복제 → `POST /policies/{id}/duplicate` → 새 id 편집 마법사로 이동. 취소 → `DELETE /policies?ids=newId` → 목록 복귀(새 정책 없음).
3. 삭제 → 다이얼로그 확정 → `DELETE /policies?ids=` → 목록 재조회·선택 해제. 삭제된 정책의 발생 이력은 응답 그대로 표시(DIFF-040).

## P2-8 오류·상태 (FR-032)

- 토큰 없음/만료 → 023 처리(로그인 이동). 토큰 보유 403 → 각 화면 권한 문구, 로그아웃 없음. 서버 중단 → 오류 문구. 미지 enum 응답(개발 중 가공) → 오류 상태, 성공 Badge로 표시되지 않음.

## 최종 게이트

1. `npm run lint`·`npm run build` 통과, 콘솔 오류 0.
2. `grep -rn "ALARM-API-UI-DIFF-" src/features/alarm src/pages/Alarm*` — plan 위치표의 ID 전부 존재, 각 1곳, 4줄 형식.
3. `src/features/alarm/model/fixtures.ts`·`listFilters.ts` 부재, `ALARM_HISTORY|ALARM_POLICIES|ORG_TREE|TARGET_OPTIONS|METRIC_OPTIONS|PREVIEW_SERIES` 참조 0건.
4. `grep -rn "fetch(\|axios" src/features/alarm` → 0건(apiClient만). `clone` 라우트 부재.
5. 테스트로 만든 `[TEST]` 정책 삭제 확인.

## P2-9. 역할·배포영역 옵션 (2026-09-29 명세·구현 완료, 브라우저 수행은 403 해소·계정 확보 후 — 2026-09-29 세션은 브라우저 도구 부재로 미수행)

1. 발생 이력 탭: 역할 Select 옵션 = `GET .../role-candidates` 응답의 `name`(값 `roleName`) + '전체'. 배포영역 Select = `GET .../area-candidates`(역할 '전체'면 roleName 미전달) 응답의 `name`(값 `areaId`) + '전체'.
2. 역할 선택 → 배포영역이 '전체'로 초기화되고 `area-candidates?roleName=`이 재요청된다. 목록 요청에 `roleName`·`areaId`가 붙고 '전체'는 파라미터가 없다. page가 1로 돌아간다.
3. 정책 탭 툴바 동일. 자원 탐색기 알람 탭(스코프 주입)에서는 두 Select가 보이지 않고 필터 파라미터가 붙지 않는다.
4. 생성 1단계: 역할 선택 전 배포영역 비활성 → 역할 선택 후 활성·재조회. 역할 변경 시 배포영역 초기화. 요약·요청 body에 `roleName`·`areaId`(옛 `roleId`·`deploymentId` 없음).
5. 편집: 상세 `roleName`·`areaId`가 프리필되고 옵션에서 다른 값으로 변경 가능. 옵션에 없는 서버 값은 그대로 표시된다.
6. 옵션 API 403·404: Select가 조회 실패(비활성) 상태이고 목록은 정상 조회된다. 빈 배열: 활성 Select에 옵션 없음.
7. DIFF-045 결정에 따라 배포영역 '전체' 옵션 유무 확인.
8. 상태 4종: 네트워크 차단 → Select `isError` + 하단 오류 문구, 목록은 계속 조회됨. 403 → "조회할 권한이 없습니다." 문구. 옵션 0건(역할 `areaCount=0`) → Select가 비활성이고 컴포넌트 기본 없음 문구 표시, 목록 조회는 계속됨. 조회 중 → 로딩 표시. 어느 경우에도 토스트가 뜨지 않는다.
9. 동명 구분: 같은 이름의 영역이 2개 이상이면 라벨에 `(areaId)`가 붙고, 각각 선택 시 요청 `areaId`가 서로 다르다. 이름이 유일하면 접미 없음.
10. 빠른 전환: 역할 A→B를 응답 도착 전에 연속 변경 → 배포영역 Select는 로딩만 보이고 A의 영역이 잠시라도 표시되지 않으며, 최종 옵션은 B의 응답(Network 탭에서 A 요청 취소 확인).
11. 편집 프리필 값이 옵션에 없는 정책(권한 축소 계정) → 배포영역은 그대로 표시·저장 시 전송. 역할은 표시되지만 "현재 계정 권한에 없는 역할입니다" 안내와 함께 다음 진행 불가, 다른 역할 선택 후 진행. 필터에서 같은 상황 → '전체'로 되돌아감.
