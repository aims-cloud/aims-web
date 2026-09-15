# Quickstart: GPU 대시보드 검증 가이드

**Spec**: [spec.md](./spec.md) | **Data model**: [data-model.md](./data-model.md)

## 사전 준비

```bash
npm install        # echarts 의존성 추가 후 최초 1회
npm run dev        # Vite dev 서버
```

브라우저에서 `http://localhost:5173/dashboard/gpu` 접속, 또는 좌측 Navigation
"대시보드 > GPU 대시보드" 클릭으로 진입 (SC-001: 2클릭 이내).

## 정적 게이트 (구현 후 매번)

```bash
npm run lint       # ESLint
npm run build      # tsc -b + vite build (typecheck 포함 — 별도 typecheck 스크립트 없음)
```

## 시각 검증 (Figma 대조)

기준 화면: Figma `PuiZBVgfA7nUCKunjFessY`의 3개 노드. 브라우저 창을 1920px 폭으로 두고
각 상태를 만든 뒤 Figma MCP `get_screenshot`(만료된 경우 재호출)과 나란히 대조한다.
Claude in Chrome(브라우저 자동화)로 스크린샷을 떠서 비교하는 방식을 권장한다.

| 기준 노드 | 재현 방법 | 확인 항목 |
|---|---|---|
| `1:14127` | 기본 진입 + 유형 드롭다운 열기 + 분포 포인트 hover | 레이아웃 계층(브레드크럼→타이틀→필터→카드5→차트2→Top5 6), 카드 치수 비례, 체크박스 메뉴(전체 유형+separator), 분포 툴팁 구성 |
| `1:19119` | 임의 Top5 카드에서 그래프 아이콘 클릭 + 차트 hover | 라인 차트 축(0~100)·시간축, 하단 범례 5개, 범례형 툴팁(색 원+라벨+우측 값) |
| `1:20450` | 요약 카드 1~3의 설정 아이콘 클릭 | 팝업 배치(카드 하단 앵커), 슬라이더+값 표시+규칙 문구, 고활용 팝업만 슬라이더 2개, 취소/적용 버튼 |

토큰 확인: 카드 border `#DEDEDE`, 미수집 행 bg `#F9F9F9`, 선택 수 강조 `#0066FF`,
primary 버튼 `#268EFF` — 하드코딩이 아닌 토큰 클래스 사용 여부를 코드에서 함께 확인.

## 상호작용 검증 체크리스트 (spec 수용 시나리오 대응)

US1 — 진입/표시:
- [ ] Navigation "GPU 대시보드" 클릭 → `/dashboard/gpu` 이동, 메뉴 활성 표시
- [ ] breadcrumb "CMP > 대시보드 > GPU 대시보드" + 제목 표시
- [ ] 최초 진입(필터 미선택) 시 전체 범위 mock 데이터로 5카드·2차트·6카드 모두 채워짐 (FR-016)

US2 — Top5 보기 전환:
- [ ] 6장 카드 각각 리스트↔차트 전환 동작, 카드별 독립 상태
- [ ] GPU 할당 단위 카드 행에 유형 Badge 표시, vm 카드에는 없음
- [ ] 항목 5개 미만 시 "미수집" 행 패딩
- [ ] 차트 hover 시 범례형 툴팁

US3 — 필터:
- [ ] 각 드롭다운 열림/선택 반영, 다중 선택 시 "N 선택됨"(N 파랑)
- [ ] "전체 유형" 체크 → 전체 선택/해제, 일부 선택 시 indeterminate
- [ ] 필터 변경 → 요약·차트·Top5 데이터 갱신 (FR-015)
- [ ] URL Search Params에 조건 반영 → 새로고침 후 유지 (D-4)
- [ ] 전체 해제 → placeholder "선택해주세요." 복귀
- [ ] 새로고침 버튼 → 현재 조건 재로드 / 자동 갱신 토글 on↔off

US4 — 임계값:
- [ ] 카드 1~3 아이콘 → 해당 팝업 열림 (동시에 1개만)
- [ ] 슬라이더 조정 → 값 표시 갱신, 적용 → 카드 값·규칙 문구 재계산
- [ ] 취소/닫기 → 변경 폐기
- [ ] 카드 4·5(VRAM Utilization, Peak VRAM)에는 설정 아이콘 없음

US5 — 분포 툴팁:
- [ ] VM 포인트: 이름/GPU 구성/GPU Util/VRAM Util
- [ ] GPU 포인트: 이름(유형)/가상머신/GPU Util/VRAM Util

아키텍처 확인:
- [ ] 페이지·컴포넌트에서 `fixtures.ts` 직접 import 0건 (SC-006, `grep -r "fixtures" src/pages src/features/gpu-dashboard/components`)
- [ ] AppLayout·Header·Navigation·menuTree 파일 diff 없음 (router.tsx 최소 수정만)
- [ ] Figma asset URL(`figma.com/api/mcp/asset`) 코드 내 0건 — 커밋된 로컬 asset만 사용
```

---

## B. Phase 2 검증 (API 연동, 2026-09-15 계획)

전제: 로그인 상태(실서버), `npm run dev`. 오류·특수값 경로는 개발자도구에서 `window.fetch`를 감싸 해당 요청만 대체한다(앱 코드에 fixture fallback 없음). 인증정보는 기록하지 않는다. **`PUT /thresholds`는 운영 임계치를 바꾸므로 실서버 실제 저장 검증(B16)은 사용자 승인 후 원래 값으로 되돌리는 절차까지 포함해 수행한다.** 계약: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md).

**B0 (착수 직전 필수)**: `/v3/api-docs` 재조회로 12 endpoint·스키마가 api-contract §1~§2와 같은지 확인. 로그인 세션으로 GET 실측(A-1 옵션 값 집합, A-2 배열 직렬화, A-3 `from/to` `Z` 허용, A-5 `unit`, A-6 `dataSource`, A-8 null 분포) 후 api-contract §7·query contract §2·§3을 먼저 갱신하고 이 절 상단에 결과 1줄 기록.

**B0 실측 기록(2026-09-15)**: `/v3/api-docs` 일치. 서버 GPU 데이터 없음(옵션 `[]`, summary `0`, Top·분포 `[]`), `dataSource="THANOS"`, 반복 키·콤마 모두 200 → 반복 키, `from/to` `Z` 허용, **미지 metric·from/to 누락 = 403 빈 body**. 상세 api-contract §7.

| # | 시나리오 | 기대 | 근거 |
|---|---|---|---|
| B1 | 진입 | `filter-options` 1 · `thresholds` 1 · `dashboards/gpu` 1 · `rankings/gpus` 2(VRAM_USED·PEAK_VRAM) = 5건. `trends` 0건. 기간 드롭다운 "최근 1시간" 선택 상태, 5개 쿼리의 `from/to` 동일 | DIFF-001·006, D-21 |
| B2 | 필터 변경 | 역할 선택 → `dashboards/gpu`·`rankings` 재요청(`role=` 1개), 옵션·임계치 재요청 없음. 가상머신 2개 선택 순서를 바꿔도 요청 0건(정규화) | DIFF-002·003, D-19 |
| B3 | 배열 직렬화 | 다중 선택 요청 URL이 실측으로 확정한 형식(반복 키 또는 콤마)과 일치 | DIFF-002 |
| B4 | 빠른 필터 변경(fetch 지연 대체) | 첫 요청을 3초 지연시키고 즉시 다른 필터 선택 → 늦은 첫 응답이 화면에 나타나지 않음 | D-19 |
| B5 | 카드1 | 제목 "할당 GPU 수", 설정 아이콘 없음. 카드2·3에만 설정 아이콘 | DIFF-007 |
| B6 | VRAM 단위 | `vramUsedMb=783300` 대체 → "765.0 / 1875.0 GB"(÷1024 소수 1자리). 카드5 대상 VM 보조 표기 없음 | DIFF-009·010 |
| B7 | 유효한 0 / 미수집 | `idleGpuCount=0` → "0", `peakVramMb=null` → "-" | DIFF-022, FR-023 |
| B8 | 분포 | 카드1 툴팁 "GPU: N개"(유형 세부 없음). 카드2 점 = 유형 수, 툴팁 유형명·GPU N개·Util. `gpuUtil null` 포인트는 제외되고 축·범례 유지 | DIFF-011·012 |
| B9 | Top5 5개 미만(fetch 대체 3건) | 3행 표시 + 2행 "-" 빈 행, "미수집" 없음. `value null` 행은 "-" + "미수집" | DIFF-017·022 |
| B10 | Top5 메타 | 역할=projectName, 배포영역=credentialName, 가상머신=옵션에서 찾은 이름(없으면 vmId), Badge=allocationType, 단위=서버 `unit` | DIFF-013~015 |
| B11 | 차트 보기 | 그래프 아이콘 클릭 시 해당 카드만 `trends/{vms\|gpus}` 1건(`metric`·`limit=5`·`from/to`). 리스트 복귀 후 재전환 시 같은 range면 0건. X축 HH:mm 오름차순, 결측은 끊김 | DIFF-016, D-22 |
| B12 | 수동 새로고침 | 필터 유지, `to`가 새 시각으로 갱신된 key로 활성 쿼리 재요청(차트 보기 카드 포함), 토스트 0 | §5 |
| B13 | 자동 갱신 | ON: 60초 후 활성 쿼리 재요청(`from/to` 이동). OFF: 120초 대기 시 요청 0. 탭 hidden: tick 생략. 페이지 이탈 후 60초: 요청 0 | DIFF-018, D-18 |
| B14 | 갱신 실패(fetch 대체 500) | 이전 값 유지 + "마지막 갱신 HH:mm · 갱신 실패" 배지. 다시 시도 → 해당 쿼리만 1건 | DIFF-019, D-20 |
| B15 | 최초 실패 / 403 | 데이터 없이 실패 → 위젯 오류 문구 + 다시 시도, Skeleton 아님. 403 빈 body → "권한이 없어 조회할 수 없습니다.", 토스트 0 | DIFF-019 |
| B16 | 임계값 | 팝업 초기값 = 서버 값, 공용 안내 1줄. 적용 → `PUT` body 3필드, 성공 토스트 "임계값이 수정되었습니다." 1회, 팝업 닫힘, `thresholds`·`dashboards/gpu` 재조회. 취소 → 요청 0. 400(fetch 대체) → 팝업·draft 유지 + 실패 토스트. **실서버 PUT은 승인 후 원복 포함** | DIFF-008 |
| B17 | 옵션 로딩·오류 | 옵션 조회 실패(fetch 대체) → 드롭다운 비활성 + 오류 문구, 선택지 생성 없음 | DIFF-021 |
| B18 | lint·build·금지 | `npx tsc -b`·`npm run lint`·`npm run build` 0 오류. `grep -rn -E "(^|[^e])fetch\\(|axios|Math\\.random|fixtures|getGpuDashboardData|refetchInterval" src/features/gpu-dashboard src/pages/dashboard/GpuDashboardPage.tsx` 0건. DIFF 주석 22종 매트릭스 대조 | query contract §10 |


### 실행 기록 (2026-09-15, Chrome MCP · localhost:5173 · 실서버 로그인 세션)

특수값·오류 경로는 `window.fetch`를 감싸 해당 요청만 대체(앱 코드 무변경). 검증 탭이 `visibilityState: hidden`이어서 TanStack 재시도·자동 갱신 tick이 멈추는 것을 확인 → `document.visibilityState`를 `visible`로 덮어써 진행(실사용 환경에서는 불필요).

| # | 결과 | 비고 |
|---|---|---|
| B1 | ✅ | 진입 5건(filter-options·thresholds·dashboards/gpu·rankings VRAM_USED·PEAK_VRAM), trends 0건, 5건 `from/to` 동일, URL `period=1h` 기록. dev StrictMode 이중 마운트로 첫 배치 abort(503) 1회는 개발 환경 현상 |
| B2 | ✅ | `vms=b,a` → `vmId=a&vmId=b` 3건, `vms=a,b`로 순서만 변경 → 0건, 옵션·임계치 재요청 0건 |
| B3 | ✅ | 반복 키(`vmId=a&vmId=b&gpuTypes=x`) |
| B4 | ✅ | `vms=b` 응답 3초 지연 + 즉시 `vms=c`(즉시 응답 77) → 화면 77 유지, 늦은 11 미표시(구 key에만 기록) |
| B5 | ✅ | 카드1 "할당 GPU 수" 아이콘 없음, 카드2·3 아이콘 |
| B6 | ✅ | `vramUsedMb=783300` → "764.9 / 1875.0 GB"(÷1024, 기대 문구 765.0은 근사치였음 — 실제 783300/1024=764.94). Peak 보조 표기 없음 |
| B7 | ✅ | `idleGpuCount=0` → "0", `peakVramMb=null` → "-" |
| B8 | ✅ | 카드1 3점 중 `gpuUtil null` 1점 제외(2점), 카드2 유형 2점 + 범례 PassThrough·MIG |
| B9 | ✅ | 3건 → 3행 + "-" 빈 행 2, `value null` 행 "- GB" + "미수집" |
| B10 | ✅ | 역할/배포영역/가상머신(옵션 없음 → vmId 표시), Badge `Unknown` 기본색, 단위 서버 `GB` |
| B11 | ✅ | 차트 전환 시 `trends/vms` 1건(metric·limit=5·from/to), 리스트↔차트 재전환 0건. X축 10:35~10:50 오름차순, `null` 구간 끊김, 없는 시점 계열 미연결 |
| B12 | ✅ | 새로고침 → 새 `to`로 dashboards·rankings 2·(차트 보기 중) trends 재요청 4건, 토스트 0 |
| B13 | ✅ ON / ✅ OFF / ⬜ hidden·이탈 | ON: 60초 후 dashboards·rankings 2 = 3건(`from/to` 이동). OFF: 75초 대기 요청 0. hidden tick 생략·페이지 이탈 후 0건은 미검증(검증 탭이 hidden 상태여서 tick이 멈추는 것은 관찰됨 — 구현 의도와 일치) |
| B14 | ✅ | dashboards/gpu 500(+재시도 1) → 이전 값 유지 + "마지막 갱신 11:21 · 갱신 실패" 배지(요약·분포·Top ①~④), 순위 ⑤⑥ 정상 |
| B15 | ✅ | PEAK_VRAM 403 빈 body → 해당 카드만 "권한이 없어 조회할 수 없습니다." + 다시 시도, 나머지 정상. 최초 실패(데이터 없음) → 값 "-" + 섹션 오류 문구 + 다시 시도, Skeleton 아님. 토스트 0 |
| B16 | ✅ UI / ⬜ 실서버 PUT | 팝업 초기값 = 서버 10, 공용 안내 1줄, 취소 → 요청 0. **실서버 PUT 미수행(승인 없음, T069)** |
| B17 | ✅ | filter-options 500 → 역할·배포영역·가상머신·유형 드롭다운 disabled, 기간은 활성(클라이언트 프리셋), 오류 문구 "조회 조건을 불러오지 못했습니다. 새로고침으로 다시 시도하세요." |
| B18 | ✅ | `tsc -b`·lint·build 0 오류, 금지 패턴 0건, DIFF 22종 25파일 |

### 합격 기준 (Phase 2)

- B0 실측 기록 후 B1~B18 통과(B16 실서버 저장은 승인 시에만)
- `npm run lint`·`npm run build` 무오류
- Phase 1 시각 체크리스트(§시각 검증) 유지 — 카드1 제목·카드2 점 구성·상태 표시는 DIFF-007·012·019 개정 반영
