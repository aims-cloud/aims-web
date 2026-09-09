# Quickstart: 가상서버 그룹 UI 검증

**Feature**: 022-virtual-server-group | 계약: [contracts/](./contracts/) | 모델: [data-model.md](./data-model.md)

## 사전 준비

```bash
npm install          # 이미 설치되어 있으면 생략
npm run lint
npm run build        # tsc -b && vite build — 타입·빌드 게이트
npm run dev          # http://localhost:5173
```
Tailwind 4가 신규 파일을 스캔하지 않으면 dev 서버를 재시작한다. 테스트 러너는 없으므로 아래 시나리오를 브라우저에서 수동 확인한다. 각 시나리오는 브라우저 리로드로 fixture를 초기화한 뒤 시작한다.

## S1. 목록 조회 (US1)

1. LNB 토폴로지 > 가상서버 그룹 클릭 → `/topology/virtual-server-group`.
2. 확인: breadcrumb `CMP > 토폴로지 > 가상서버 그룹`, 제목 "가상서버 그룹", 툴바(생성·편집·삭제·동작(비활성)·검색·refresh), 7컬럼 표 10행, 페이지네이션 "전체 12", "1 / 2".
3. 편집·삭제 비활성, 하단 패널에 "그룹을 선택하면 상세 정보가 표시됩니다." 표시.
4. "가상서버 그룹명" 헤더 클릭 2회 → 오름/내림 정렬. "네트워크 맵" 헤더 클릭 → 정렬 변화 없음.
5. 2페이지 이동 후 검색창에 `batch` 입력 + Enter → 1페이지로 복귀, 이름에 batch가 포함된 그룹만 표시. 검색어 지우고 Enter → 12건 복귀.
6. 존재하지 않는 검색어 → "검색 결과가 없습니다.".
7. 첫 행 클릭 → 행 하이라이트, 편집·삭제 활성, 하단 패널 상세 탭에 6항목 표시. 같은 행 재클릭 → 선택 유지.
8. 하단 "가상서버" 탭 → 소속 가상서버 5건 표(체크박스 없음). "행위 이력" 탭 → "표시할 데이터가 없습니다.".
9. 다른 행의 "보기" 클릭 → 선택 행이 바뀌지 않고 `/…/{id}/network-map`으로 이동. 뒤로가기.
10. 행 선택 후 "상세 보기" → `/…/{id}`. 뒤로가기.
11. 검색어 입력 + 정렬 변경 + 2페이지 상태에서 refresh 클릭 → 검색어·정렬·페이지·선택 초기화, 데이터 12건 그대로.

**통과 기준**: 2~11 모두 일치.

## S2. 그룹 생성·편집·삭제 (US2)

1. 생성 클릭 → "가상서버 그룹 생성" 모달, 생성 버튼 비활성.
2. 배포영역만 선택 → 여전히 비활성. 그룹명에 공백만 입력 → 비활성. `qa-group` 입력 → 활성.
3. 사용 여부 Switch on, 설명 입력 후 생성 → 모달 닫힘, 목록에 새 행(생성자 "관리자", 생성 일시 현재 시각, 사용 Badge) + 자동 선택, 하단 패널에 동일 값.
4. 편집 클릭 → "가상서버 그룹 편집", 기존 값 채워짐, 배포영역 변경 가능(소속 0). 이름을 `qa-group-2`로 바꾸고 저장 → 목록·하단 패널 동시 갱신.
5. 소속 가상서버가 있는 첫 fixture 그룹을 선택하고 편집 → 배포영역 Select 비활성 + 안내 문구.
6. 편집 모달에서 값 변경 후 취소 → 변경 없음. X 닫기도 동일.
7. `qa-group-2` 선택 → 삭제 → 다이얼로그 문구 확인 → 취소 → 변화 없음 → 다시 삭제 → 확인 → 행 사라짐, 선택 해제, "전체 12".
8. 첫 fixture 그룹(소속 5) 삭제 → 확인 → 목록에서 사라짐. 다른 그룹 상세 > 추가 모달에서 해당 가상서버들이 후보로 남아 있음(가상서버 미삭제).
9. refresh 클릭 → 삭제 결과 유지(fixture 미초기화). 브라우저 리로드 → 12건 초기 상태 복귀.

## S3. 상세·가상서버 구성 (US3)

1. 첫 그룹 "상세 보기" → breadcrumb `… > 상세`, 제목 "가상서버 그룹 상세", 툴바 편집·삭제·액션(비활성), 상세 정보 카드 6항목, 탭 가상서버·행위 이력. LNB "가상서버 그룹"이 활성 유지.
2. 가상서버 탭: 추가 활성, 삭제 비활성, 표 7컬럼(체크박스 포함) 5행, 상태 Badge "Powered On", 연결 컬럼에 `10.0.0.245:80` 등 표시.
3. 주소창에 `/topology/virtual-server-group/none` 입력 → "존재하지 않는 가상서버 그룹입니다." + 목록으로 이동 링크.
4. 추가 클릭 → 모달 제목 "가상서버 추가", 후보는 그룹과 같은 배포영역이면서 미소속인 가상서버만(다른 그룹 소속은 포함). 저장 비활성.
5. 2건 체크 → "선택한 항목만 보기" on → 2건만 표시, off → 전체. 검색으로 일부 숨긴 뒤 체크 상태 유지 확인. 저장 활성.
6. 취소 → 표 변화 없음. 다시 열어 2건 체크 후 저장 → 표에 7행, 하단 패널(목록 화면)에서도 7건. 다시 추가 모달 → 그 2건은 후보에 없음.
7. 연결이 있는 가상서버 1건 + 없는 1건 체크 → 삭제 → 다이얼로그에 "2대 … 해제", "연결 N개도 함께 삭제" 문구 → 확인 → 표 5행, 해당 간선이 맵에서도 사라짐(S4에서 확인). 추가 모달에 해제한 가상서버가 후보로 복귀.
8. 상세의 편집 → 소속 있어 배포영역 비활성. 삭제 → 확인 → 목록으로 이동.

## S4. 네트워크 맵 조회·편집 (US4)

1. 목록에서 첫 그룹 "보기" → breadcrumb `… > 가상서버 네트워크 맵`, 제목, 우측 상단 "요소간 연결" Switch(off)·취소·저장(모두 비활성).
2. 캔버스: 5노드(원형 아이콘 + 이름 라벨, 긴 이름 줄바꿈), 5간선(화살표 + `IP:PORT` 라벨), Jb-Cmp-Batch ↔ Jb-Cmp-Db 사이 양방향 평행 간선 2개.
3. 노드 우클릭 → "가상서버 노드 수정" 메뉴 → 선택 → 안내 다이얼로그 "디자인 확정 후 제공".
4. 간선 우클릭 → 간선 강조 + "연결 정보 수정"/"간선 삭제"(빨강) → 간선 삭제 → 즉시 사라짐, 취소·저장 활성.
5. 취소 → 간선 복원, 버튼 비활성.
6. 다시 간선 삭제 → 저장 → "저장되었습니다." 표시, 버튼 비활성. 목록 → 상세 → 연결 컬럼에서 해당 연결이 사라짐. 맵 재진입 시 삭제 상태 유지.
7. "요소간 연결" on → 노드 A에서 드래그해 노드 B에 놓기 → 연결 정보 모달 열림(S5). 모달 취소 → 간선 없음. 다시 드래그 → 모달 저장 → 간선 표시.
8. 같은 노드에서 놓기 → "자기 자신과는 연결할 수 없습니다." 안내. 기존 A→B 방향으로 다시 드래그 → 기존 간선의 수정 모달이 열림. B→A 드래그 → 새 간선 생성 가능.
9. Switch off 상태에서 드래그 → 아무 일 없음.
10. 변경(dirty) 상태에서 LNB 다른 메뉴 클릭 → "변경 사항 폐기" 다이얼로그 → 계속 편집 → 머무름 → 나가기 → 이동.
11. 소속 가상서버 0인 그룹의 맵 → "표시할 가상서버가 없습니다.".
12. 맵 저장 후 브라우저 리로드 → fixture 초기 간선으로 복귀.

## S5. 연결 정보 수정 (US5)

1. 간선 우클릭 → 연결 정보 수정 → 모달 720px, Edge 정보 5필드에 기존 값, 연결 행에 기존 IP·포트, 출발지/도착지 노드명 라벨. 저장 활성.
2. 선 종류 Select를 비움(불가하면 신규 간선 모달에서 확인) → 저장 비활성. 선 두께 0 → 비활성, 1 → 활성.
3. 선 색상 swatch 클릭 → 팔레트 팝오버. 그리드 색 선택 → swatch·hex·RGB 동기화. hex에 `12345` 입력 → 오류, `1E90FF` → RGB 30/144/255. R을 300 → 255로 클램프. 외부 클릭 → 닫힘.
4. plus → 두 번째 행 추가(끝에 minus). 첫 행과 동일한 IP·포트 조합 입력 → 중복 오류 + 저장 비활성. 포트를 바꾸면 활성. minus → 행 제거. 첫 행에는 minus 없음.
5. 포트 70000 → 65535 클램프 또는 오류(NumberField max). 0 → 저장 비활성.
6. 저장 → 모달 닫힘, 캔버스 간선 색상·두께·점선·화살표·라벨 즉시 반영, 맵 저장 버튼 활성(draft). 취소 → 캔버스 원상 복구.
7. 다시 수정 모달 열어 값 변경 후 취소/X → 간선 변화 없음.

## S6. 데이터 경계 (FR-003~007)

> Phase 2(2026-09-09): fixture repository가 삭제되므로 S6은 A8(`src/` fixture import 0건, repository 디렉터리 없음)로 대체된다. 아래는 Phase 1 이력이다.

1. `grep -rn "fixtureVirtualServerGroupRepository" src` → import 위치가 `src/pages/VirtualServerGroup*.tsx`, `src/pages/VirtualServerNetworkMapPage.tsx` 3곳만.
2. `grep -rn "fetch(\|axios\|localStorage" src/features/virtual-server-group src/pages/VirtualServerGroup* src/pages/VirtualServerNetworkMapPage.tsx` → 0건.
3. `grep -rn "Math.random\|randomUUID" src/features/virtual-server-group` → 0건.
4. 리로드 2회 후 첫 그룹 id·생성 일시가 동일.

## 게이트

- [ ] `npm run lint` 0 error
- [ ] `npm run build` 성공
- [ ] S1~S6 통과
- [ ] contracts/ui-contract.md §9 시각 체크리스트 통과

---

# Phase 2 — API 연동 검증 (2026-09-09)

## 사전 준비
- `.env.local`: `VITE_API_BASE_URL=`(빈 값), `VITE_DEV_PROXY_TARGET=http://101.79.72.52:8080`. `curl -s -o /dev/null -w "%{http_code}" http://101.79.72.52:8080/v3/api-docs` → 200.
- 로그인(ADMIN). 토큰·비밀번호는 기록하지 않는다. DevTools Network 필터 `/api/v1/vm-groups`.
- 경계 fixture는 `specs/022-virtual-server-group/fixtures/*.json`(tasks에서 생성)을 `window.fetch` 패치 또는 DevTools 오버라이드로만 사용. `src/`에 fixture import 0건.

## A1. 목록 (US1·FR-060)
1. `/topology/virtual-server-group` 진입 → `GET /vm-groups` 1건. 7컬럼 값이 응답과 일치(배포영역=deployZone, 생성일시 로컬 포맷).
2. 검색·정렬·페이지 이동 시 추가 요청 0건(클라이언트 처리). 새로고침 → `GET /vm-groups` 1건.
3. 행 선택 → 하단 패널 상세 탭 값 일치, 가상서버 탭 → `GET /vm-groups/{id}/servers` 1건, 행위 이력 탭 → empty 안내(요청 0건).

## A2. 생성·편집·삭제 (US2·FR-061·070)
1. 생성 클릭 → `GET /topology/deploy-zones` 1건, 옵션 = name(미설정은 "(미설정)").
2. 저장 → `POST /vm-groups` 1건, pending 중 저장 버튼 로딩·중복 클릭 무시, 성공 후에만 닫힘 + 목록 갱신.
3. 편집: 4필드 모두 전송(PUT body 확인). `memberCount>0` 그룹은 배포영역 Select 비활성 + 사유.
4. 삭제 → `DELETE /vm-groups/{id}` 1건, `/vms/*` 요청 0건. 성공 후 목록에서 제거.
5. 실패 유도(PUT을 DevTools 오버라이드 404) → 모달 유지 + 서버 message.

## A3. 상세·URL 직접 접근 (US3·FR-067)
1. `/topology/virtual-server-group/{id}` 새 탭 진입 → `group`·`servers` 각 1건, 카드·표 표시.
2. 존재하지 않는 id → "그룹을 찾을 수 없습니다"(404). 숫자가 아닌 id → 요청 0건 + 동일 화면. 프록시 차단 → 오류 + 다시 시도.
3. 가상서버 표 6컬럼(생성 일시 없음), 연결 컬럼 = `connections` join, 상태 미지 값 → "알 수 없음 · 원문".

## A4. 소속 추가·해제 (FR-062·071·072)
1. 가상서버 추가 클릭 → `GET /candidates` 1건(모달 열릴 때만). 클라이언트 재필터 없음.
2. 2개 선택 저장 → `POST /servers {serverIds:[...]}` 1건 → 성공 후 닫힘, `servers`·`network-map`·`list` 재조회.
3. 2개 선택 해제 → `DELETE /servers/{memberId}` 2건 순차. 다이얼로그에 맵 캐시 기준 간선 개수 표시.
4. 부분 실패 유도(두 번째 DELETE를 404로 오버라이드) → 첫 성공 반영, 실패 항목 + message 표시, 이후 항목 미호출.

## A5. 네트워크 맵 조회·편집 (US4·FR-063·064)
1. 맵 진입 → `group`·`network-map` 각 1건. 노드 좌표는 serverId 정렬 자동 배치, 간선은 기본 스타일.
2. 같은 (source,target)의 API 간선 N건이 UI 간선 1개 + 연결 행 N개로 표시. 반대 방향은 별도 간선(±10px).
3. 연결 정보 모달: 스타일 5필드 비활성 + "서버 미지원" 안내. IP Select 옵션 = 노드 ip 1개. 행 추가·저장 → draft만 변경(요청 0건), 저장 버튼 활성.
4. 취소 → 마지막 조회 상태 복원. 저장 → `PUT /network-map` 1건, body edges = 행 수 합, endpoint `ip:port`. 성공 후 dirty 해제.
5. dirty 상태에서 새로고침 → refetch가 draft를 덮어쓰지 않음. 저장 실패(오버라이드 500) → draft 유지 + message.
6. endpoint 파싱 실패 fixture(`"abc"`) → 해당 행 읽기 전용 원문, 저장 시 원문 그대로 전송.

## A6. 자기 연결·중복·반대 방향 (FR-045 유지)
드래그 자기 연결 → 생성 안 됨. 같은 방향 재연결 → 기존 간선 모달. 반대 방향 → 새 간선.

## A7. 범위 제외 유지 (FR-069)
행위 이력 탭·동작/액션 드롭다운·노드 수정 메뉴 조작 시 `/histories` 등 요청 0건, 비활성/empty 유지.

## A8. 게이트
`npm run lint`, `npm run build` 0 오류. `grep -rn "VSG-API-UI-DIFF" src/features/virtual-server-group src/pages` 결과를 api-ui-differences 위치 열과 대조. repository 디렉터리 삭제 확인. `grep -rn fixture src/features/virtual-server-group` 0건.

## 실행 기록 (2026-09-09, 실제 백엔드 101.79.72.52:8080 · ADMIN 토큰 · Chrome, 조회·draft 검증)

| 시나리오 | 결과 | 비고 |
|---|---|---|
| A1 목록 | 통과 | `GET /vm-groups` 1건(StrictMode abort 503 1건은 dev 프록시 기록), 실측 그룹 2건(id 4·5). 행 선택 → `GET /vm-groups/{id}/servers` 1건. 검색·정렬·페이지 요청 0건. 행위 이력 탭 요청 0건 |
| A2 생성·편집·삭제 | **부분** | 편집 모달: `GET /topology/deploy-zones` 1건, memberCount 2 그룹은 배포영역 비활성 + 사유 표시 확인. **POST/PUT/DELETE 실행은 테스트 그룹 사용 승인 대기로 미검증** |
| A3 상세·URL 직접 접근 | 통과 | `/topology/virtual-server-group/5` 진입 시 `group`·`servers`·`network-map` 각 1건. 6컬럼(생성 일시 없음), 연결 `-`, 상태 Badge |
| A4 소속 추가·해제 | **부분** | 추가 모달 열림 시 `GET /candidates` 1건(69건, 클라이언트 재필터 없음). **POST/DELETE 실행 미검증(승인 대기)** |
| A5 맵 조회·편집 | 통과(저장 제외) | 맵 진입 `group`·`network-map` 각 1건, 노드 2개 자동 배치. 요소간 연결 ON → 드래그로 연결 정보 모달 열림, 스타일 5필드 비활성 + 안내, IP 옵션 = 노드 ip 1개. 행 입력 후 모달 저장 → draft 간선 표시(요청 0건), 툴바 취소 → 복원(요청 0건). **PUT 저장 실행 미검증(승인 대기)** |
| A6 자기 연결·중복·반대 방향 | 통과(fixture) | fixture network-map: 같은 (source,target) 3건 → UI 간선 1개 라벨 "10.0.0.12:8080 외 2", 반대 방향 별도 간선(±10px), 노드 없는 serverId 간선 제외(6→3 UI 간선), 7노드 2행 배치 |
| A7 범위 제외 | 통과 | 행위 이력 탭·동작/액션 드롭다운 비활성, `/histories` 요청 0건 |
| 경계 fixture 상세 | 통과 | 상태 `Powered On`/`Powered Off`/`알 수 없음 · RESIZE`, 연결 `10.0.0.12:8080, 10.0.0.13:22` 표시, memberCount 부재 그룹(9003) 편집 시 배포영역 비활성 + 사유 |
| 경계 fixture endpoint 파싱 실패 | 통과(수정 1건) | `"abc"` 행이 모달에서 "형식 확인 필요 abc → 10.0.0.14:80" 읽기 전용 + "다시 입력" 확인. 맵 라벨이 `:0`으로 표시되던 결함을 발견해 `edgeLabelText`가 raw 원문을 쓰도록 수정 |
| lint / build | 통과 | `eslint .` 0, `tsc -b && vite build` 0. `src/`에 fixture·repository 참조 0건 |

미검증(승인 필요): 실서버 변경 계열 — 그룹 생성·편집·삭제, 소속 추가·순차 해제(부분 실패), 맵 PUT 저장·저장 실패 시 draft 유지. 코드 경로는 mutation 훅 검토와 타입으로만 확인했다. Tab 순회·포커스 복귀(T075)도 미검증.
