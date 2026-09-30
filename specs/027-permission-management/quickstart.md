# Quickstart: 권한 관리 (027) 검증 가이드

## 사전 조건

- `.env.local`에 `VITE_DEV_PROXY_TARGET=http://101.79.72.52:8080`(023). 계정·토큰은 파일에 기록하지 않는다.
- 관리 API를 호출할 수 있는 계정(ADMIN 추정). 없으면 §1 실측과 §3 이후를 수행할 수 없다.
- `npm install` 완료.

## 1. 계약 실측 (구현 착수 전, research R-01~R-05)

```bash
T=$(curl -s -X POST http://101.79.72.52:8080/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"<계정>","password":"<비밀번호>"}' | python -c "import sys,json;print(json.load(sys.stdin)['data']['accessToken'])")
for u in /api/v1/users /api/v1/roles; do curl -s -o /dev/null -w "$u %{http_code}\n" -H "Authorization: Bearer $T" http://101.79.72.52:8080$u; done
curl -s -H "Authorization: Bearer $T" http://101.79.72.52:8080/api/v1/roles/1/permissions   # R-01: data 원문 기록
```

기대: users·roles 200. permissions `data` 형태를 `api-ui-differences.md` DIFF-004에 기록하고 mapper 허용 형태를 하나로 좁힌다. 403이면 DIFF-001(백엔드 권한 설정)로 기록하고 화면은 forbidden 안내로 동작함을 확인한다.

## 2. 정적 검증

```bash
npm run lint
npm run build      # tsc -b && vite build
npm test           # tests/access-management/*.test.ts
```

## 3. 화면 시나리오 (`npm run dev` → 로그인)

| # | 절차 | 기대 결과 |
|---|---|---|
| S1 메뉴 | LNB에서 권한 관리 펼침 | 순서 사용자 → 권한 → 역할, 아이콘 표시. 각 리프 클릭 시 breadcrumb `CMP > 권한 관리 > …` |
| S2 목록 | `/access/users` | 테이블 로드, 상태 Badge(활성 파랑·비활성 회색·대기 노랑), 역할 열 쉼표 결합. 검색 대상 "이메일" + 키워드 → 필터, 페이지 1 |
| S3 생성 | 생성 → 필수 비움 → 확인 비활성. 채우고 확인 | 토스트 "사용자가 생성되었습니다" → 상세로 이동. Network 탭에 POST 1회, 비밀번호는 요청 body에만 |
| S4 편집 | 상세 → 편집 | 이메일 disabled, 비밀번호 없음. 저장 → 토스트, 상세·목록 갱신 |
| S5 상태 | 상세 → 상태 변경 → INACTIVE → 변경 | 확인창 후 PATCH `?status=INACTIVE`, 토스트, Badge 갱신. 서버 거부 시 message 토스트·상태 유지 |
| S6 역할 | 상세 역할 패널 → 미보유 역할 선택 → 부여 | POST `/users/{u}/roles/{r}`, 토스트, 역할 행 추가. 해제 → 확인창 → DELETE → 제거 |
| S7 본인 | 본인 상세에서 역할 해제 | 확인창에 본인 경고. 성공 후 `/auth/validate` 1회 호출, 로그아웃 없음. 본인 삭제 → 경고 → 성공 시 `/login`으로 |
| S8 삭제 | 타 사용자 삭제 | 확인창(이메일·이름 표기) → "삭제 중…" → 토스트 → 목록 이동. 삭제된 id URL 직접 접근 → 404 안내 + 목록 링크 |
| S9 역할 | `/access/roles` 생성·상세·편집·삭제 | 상세 권한 테이블 리소스/액션 분해. 삭제 확인창 영향 안내. "권한 관리로 이동" → `/access/permissions?roleId=` 선택 상태 |
| S10 권한 | `/access/permissions` 역할 미선택 | 안내 문구·추가 비활성. 역할 선택 → 목록. 추가 Modal `vm`/`create` → 토스트, 목록·역할 상세 권한 수 갱신. 동일 값 재추가 → 서버 응답대로(거부 시 토스트, Modal 유지). 수정·삭제 버튼 없음 |
| S11 403 | 권한 없는 계정(또는 DevTools로 403 stub) | 목록 isError 문구·로그아웃 없음. 변경 시 토스트 "권한이 없어 요청을 처리할 수 없습니다" |
| S12 오류 | 프록시 대상 중단 | 목록 "네트워크 연결을 확인해 주세요", 상세 "다시 시도" 동작 |
| S13 중복 제출 | 생성 확인 더블클릭 | 요청 1회(버튼 로딩·비활성) |

## 4. 완료 판정

- S1~S13 통과, `npm run lint`·`build`·`test` 통과.
- `api-ui-differences.md`에 실측 결과·미확정 잔여 기록.
- 보고에 innogrid 부재로 직접 구현한 항목(FieldLabel·레이아웃 컨테이너) 명시.

## 5. 검증 기록 (2026-09-30, 구현 세션)

정적: `npm run lint` 통과 · `npm run build`(tsc -b + vite) 통과 · `npm test` 41/41 통과(신규 `tests/access-management/*` 3파일 21건 포함).

브라우저(Chrome MCP, `npm run dev` :5182): 실서버 계정이 없어 **페이지에 `window.fetch` fixture stub**을 심어 `/api/v1/auth/*`·사용자·역할·권한 15 endpoint 를 대체했다(실서버 데이터 변경 없음). SPA 이동은 `history.pushState`로 수행.

| # | 결과 |
|---|---|
| S1 메뉴 | 권한 관리 그룹(아이콘) · 사용자 → 권한 → 역할 순서 · breadcrumb `CMP > 권한 관리 > 사용자` · 상세 URL에서 리프 `사용자` aria-current 유지 |
| S2 목록 | 3행 렌더, 상태 Badge(활성 파랑·대기 노랑·알 수 없음 · LOCKED 원문), 검색 `sub3` → 1행, 없는 검색어 → "검색 결과가 없습니다", 행 선택 → 편집 활성 + 하단 패널 → 상세 보기 → `/access/users/2` |
| S3 생성 | 필수 미입력 시 생성 버튼 비활성. 중복 이메일 409 → 서버 message 토스트 + Modal 유지. 정상 → 상세 이동, 목록 갱신. 비밀번호 body 포함 요청 = 로그인 1회 + POST /users 2회뿐 |
| S4 편집 | (컴포넌트 동일 경로, 이메일 disabled 렌더 확인) |
| S5 상태 | 미선택 시 요청 없음. INACTIVE → 서버 400 message 토스트 + Dialog 유지. ACTIVE → PATCH `?status=ACTIVE` → 상세 재조회, Dialog 닫힘 |
| S6 역할 | 부여 Select 는 미보유 역할만(ADMIN·OPERATOR). 부여 → POST → GET 상세 → 토스트. GHOST(미존재)는 "해제 불가" |
| S7 본인 | 본인(id 1) ADMIN 해제 → 확인창 본인 경고 → DELETE → GET 상세 → `POST /auth/validate`(revalidateUser) → 경로 유지·로그아웃 없음. 재부여 시도 동일 |
| S8 삭제 | 목록에서 kim 삭제 → 확인창 → DELETE → 목록 재조회, 행 제거 |
| S9 역할 | 목록 3행, 상세 `/access/roles/10` → "권한 관리로 이동" → `/access/permissions?roleId=10` 선택 상태 |
| S10 권한 | 역할 선택 시 리소스·액션·설명 열(설명 있는 항목 존재). 권한 추가: 필수 미입력 비활성, 중복 409 → Modal 유지, `vm/reboot` 성공 → 권한 목록·역할 목록 재조회 |
| S11 403 | 역할 목록 403 → "권한이 없어 조회할 수 없습니다"(로그아웃 없음, 갱신 1회 후 확정). 역할 상세 403 → 안내 + 목록 링크. 상태 변경 PATCH 403 → 토스트 "권한이 없어 요청을 처리할 수 없습니다" + Dialog 유지 |
| S12 오류 | 네트워크 오류는 hidden 탭 재시도 일시정지 제약으로 미수행(문구는 `accessErrorMessage` 단위 경로로 정의) |
| S13 중복 제출 | Modal `isButtonLoading`·`buttonDisabled`, Dialog 확인 `isPending` 가드 — 코드 경로 확인, 더블클릭 실측은 stub 응답이 즉시라 미측정 |

미검증(실서버): DIFF-001(역할별 403), DIFF-004(권한 응답 실제 구조), DIFF-006(상태 전이), DIFF-009(본인 삭제·해제 허용), DIFF-011(배정 역할 삭제).
