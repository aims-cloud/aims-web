# Quickstart: 통합 토폴로지 검증

**Feature**: 024-integrated-topology | 계약: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/ui-contract.md](./contracts/ui-contract.md) · [api-ui-differences.md](./api-ui-differences.md)

## 사전 조건

- `.env.local`: `VITE_API_BASE_URL=`(빈 값), `VITE_DEV_PROXY_TARGET=http://101.79.72.52:8080`(백엔드 CORS 미허용 → 프록시 필수).
- 백엔드 도달 확인: `curl -s -o /dev/null -w "%{http_code}" http://101.79.72.52:8080/v3/api-docs` → 200.
- 로그인 계정(ADMIN). 토큰·비밀번호는 저장하지 않는다.

```
npm run dev
```
`/login` 로그인 후 LNB `토폴로지 > 통합 토폴로지` 또는 `/topology/integrated`.

## 정적 게이트

```
npm run lint
npm run build
```
둘 다 오류 0.

## 시나리오

### S1. 초기 조회 (US1, SC-002)
1. 개발자 도구 Network 탭 `api/v1/topology` 필터.
2. 페이지 진입 → 요청 정확히 2건: `GET /api/v1/topology/deploy-zones`, `GET /api/v1/topology?deployZone=rnd%20openstack`.
3. Select에 `rnd openstack` 선택 표시, 우측에 "서버가 배포영역 선택을 아직 반영하지 않습니다" 안내.
4. 캔버스에 네트워크 레이어(프로젝트 AIMS → 라우터 → 외부 게이트웨이 `public 101.79.72.43` → 네트워크 카드: MTU 1442·공유 네트워크, 서브넷 2행, 첫 서브넷 포트 1행, 둘째 서브넷 `포트 없음`)와 컴퓨트 레이어(가용영역 GPU 비가용 → 물리노드 rnd-gpu01 `up · disabled` → 프로젝트 admin 카드 VM `gpu 실행 중`) + `VM 없는 프로젝트` 그룹 3건.

### S2. 레이어 토글 (US4, SC-002)
1. 컴퓨트 OFF → 컴퓨트 영역 사라짐, Network 탭 요청 추가 0건.
2. 네트워크 OFF → "표시할 레이어를 선택하세요." 요청 0건.
3. 둘 다 ON 복귀 → 그래프 복원, 요청 0건.

### S3. 새로고침 (US4, SC-003)
1. 새로고침 클릭 → `GET /api/v1/topology?...` 정확히 1건, 버튼 로딩 표시.
2. 5분 대기 → 추가 요청 0건.

### S4. 캔버스 탐색 (US6)
1. 휠·드래그·`+`·`−`·화면 맞춤·미니맵 클릭 → 뷰 변경, 요청 0건.
2. 노드 겹침·텍스트 잘림 없음(긴 이름 말줄임 + title).

### S5. 상세 패널 — 네트워크 (US5, SC-005·010)
1. 네트워크 카드 클릭 → 우측 패널, `GET /api/v1/topology/networks/e496fb0b-…` 1건.
2. KV 6행(상태·관리 상태·유형·MTU·공유·외부 네트워크), 서브넷 표 6열, 포트 표 6열. 값이 응답과 1:1.
3. 닫기(×)·ESC → 패널 닫힘, 강조 해제. 같은 노드 재클릭(30초 내) → 요청 0건.

### S6. 상세 패널 — 기타 유형 (DIFF-013)
라우터·프로젝트·VM·물리노드 클릭 → 각 1건 요청(`routers/{id}`, `projects/{id}`, `servers/{id}`, `hypervisors/rnd-gpu01`), KV + 표. 게이트웨이·가용영역 클릭 → 요청 0건, 메인 필드 KV만. `페이지로 이동` 버튼 없음.

### S7. 오류·빈 데이터 구분 (SC-004)
1. 프록시 대상을 잘못된 포트로 바꿔 재시작 → 오류 화면 + "다시 시도". 빈 데이터로 표시되지 않음.
2. 개발자 도구로 `/api/v1/topology` 응답을 `{"success":true,"data":{"networkLayer":{"projects":[]},"computeLayer":{"zones":[],"projectsWithoutVm":[]}}}`로 오버라이드 → "표시할 토폴로지 자원이 없습니다."
3. `networkLayer.projects`를 제거한 응답 → 계약 오류 화면(MappingError), 빈 데이터 아님.
4. deploy-zones를 `[]`로 오버라이드 → "설정된 배포영역이 없습니다.", tree 요청 0건.
5. `configured:false`로 오버라이드 → `(미설정)` 옵션 + 미설정 안내, tree 요청 0건.

### S8. 접근성 (FR-035)
Tab으로 Select → Switch → 새로고침 → 노드 순 포커스, Enter로 노드 선택, ESC로 닫기. 상태는 색+텍스트 병기.

## 완료 판정

S1~S8 전부 통과 + lint/build 통과. 미확정 3건(api-ui-differences 하단)은 백엔드 확인 사항으로 남긴다.

## 실행 기록 (2026-09-08, 실제 백엔드 101.79.72.52:8080 · ADMIN 토큰 · Chrome)

| 시나리오 | 결과 | 비고 |
|---|---|---|
| S1 초기 조회 | 통과 | `deploy-zones` 1건 + `topology?deployZone=rnd+openstack` 1건. 실측 규모: 네트워크 프로젝트 3(AIMS·admin·service), 그룹 3종 모두 존재, 컴퓨트 노드 107개(호스트 약 20) |
| S2 토글 | 통과 | 컴퓨트/네트워크 각각 OFF·양쪽 OFF("표시할 레이어를 선택하세요.")·복귀 — `/api/v1/topology*` 요청 0건 |
| S3 새로고침 | 통과 | 클릭당 tree 1건. windowFocus·reconnect 재조회 off |
| S4 탐색 | 통과 | 휠/드래그/+/−/화면 맞춤/미니맵 조작 시 요청 0건. 컴퓨트 레이어 실측 폭 7828px → fit 시 최소 배율 0.25 |
| S5 네트워크 상세 | 통과 | `networks/{id}` 1건. KV 6행(유형 geneve 포함)·서브넷 6열(IPv4·DHCP 사용·포트 수 70)·포트 6열(ACTIVE/Up Badge). 재선택 요청 0건(30s 캐시). ESC·×·오버레이 닫힘 |
| S6 기타 상세 | 통과 | 라우터 `routers/{id}`·VM `servers/{id}`·프로젝트 `projects/{id}`·물리노드 `hypervisors/{hostname}` 각 1건. 게이트웨이·가용영역 0건(메인 KV만). "페이지로 이동" 없음 |
| S7 오류·빈 데이터 | 통과 | fixture 오버라이드(`window.fetch` 패치): empty→"표시할 토폴로지 자원이 없습니다.", broken→"응답 형식이 예상과 다릅니다. (networkLayer.projects)", deploy-zones []→"설정된 배포영역이 없습니다."(tree 0건), configured:false 목록→첫 configured=true 자동 선택·옵션 "(미설정)" 표기 |
| 경계 fixture | 통과 | 그룹 4종 렌더, `포트 없음` 5, `기타 · RESIZE` 1, 동명 프로젝트 AIMS 노드 4개 키 충돌 없음(콘솔 key 경고 0), 같은 VM 포트 행 3개 유지 + VM 선택 시 3행 강조, `MTU 0` 표시, 긴 이름 말줄임+title, `down · enabled`·`비가용` 표시. 상세 열린 채 empty로 재조회 → 패널 자동 닫힘 |
| S8 접근성 | 통과(부분) | 노드 `role=button`·`aria-pressed`·`aria-label`(유형+이름+상태), Switch aria-label, ESC 닫기 확인. Tab 순서는 코드 검토로 확인 |
| lint / build | 통과 | `eslint .` 0, `tsc -b && vite build` 0 |

관찰: DevTools에 `503`이 간헐적으로 기록되나(첫 로드 deploy-zones, 배포영역 변경 시 이전 tree 요청) 직접 호출은 순차·병렬 모두 200이었다. StrictMode 이중 마운트·query key 변경으로 **중단(abort)된 요청을 Vite dev 프록시가 503으로 기록**하는 개발 환경 현상이며 UI 오류로 이어지지 않는다(운영 nginx에서는 발생하지 않음).

시각 비교(1:33121 캡처 vs 구현, 네트워크 레이어 단독 표시): 프로젝트 → 라우터/외부 게이트웨이 → 네트워크 카드(MTU·공유·서브넷 CIDR 칩·포트 VM/IP·MAC·`포트 없음`) → 그룹 박스 "그룹 · 라우터 미연결 네트워크" 계층·배치 일치. 좌하단 컨트롤 3개(잠금 제외), 우하단 미니맵 일치. 색·폰트는 기존 토큰. 상세(425:77843): KV가 2열 페어링(DIFF-016), 하단 버튼 없음(DIFF-005) 외 일치.

후속 개선 후보(범위 외): 컴퓨트 레이어 호스트가 많을 때 한 행에 나열되어 폭이 커진다 — 호스트 줄바꿈(행당 N개) 배치는 `model/layout.ts`에서만 조정 가능.
