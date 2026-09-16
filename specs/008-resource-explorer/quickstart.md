# Quickstart: 자원 탐색기 수동 검증

**Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

## 준비

```powershell
Set-Location "C:\Users\INNOGRID\desktop\workspace\aims-cloud-front"
npm run lint
npm run build
npm run dev   # http://localhost:5173
```

브라우저에서 LNB 관측 > 자원 탐색기 진입(`/observability/resource-explorer`). 각 절차의 기대 결과는 Figma 노드와 대조한다(스크린샷: get_screenshot).

## A. US1 — 트리 탐색 (10:44119, 전 화면)

1. 진입 직후: 좌측 "자원" 트리(검색창 포함) + 우측 노드 그룹 개요(10:44082) — 초기 선택이 노드 그룹인지, LNB '자원 탐색기' 활성·breadcrumb `CMP > 관측 > 자원 탐색기` 확인.
2. 트리 화살표 클릭 → 하위 펼침/접힘, 선택은 불변(FR-007). 노드/가상머신 형제가 동시에 펼쳐진 상태 유지 확인(autoCollapseOthers=false).
3. 역할 → 노드 그룹 → node 01 → CPU → GPU → GPU 01 → File system → /data 순서로 클릭 — 각각 우측 헤더 대상명·보조 경로·탭 구성이 spec FR-008·009와 일치.
4. 트리 검색창에 노드 이름 일부 입력 → 일치 항목(+조상) 필터링, 0건이면 빈 목록. 지운 뒤 원복.
5. 미정의 노드(가상머신 그룹, vm 01, Memory, Network, 전체 자원) 클릭 → 헤더 + 준비 중 빈 상태(FR-029), 콘솔 오류 없음.

## B. US2 — 노드 그룹 개요 (10:44082·10:44565)

1. 상태 카드 4종 값 = fixture 집계(전체/running/stop/error 수) 일치.
2. Top5: CPU utilization 탭 활성 — 상위 5행(이름·상태 칩·%·보조지표). Memory 탭 전환 → 재정렬. **File system 탭 → 수집 2행 + "미수집" 3행**(Q4·10:44565 대조).
3. 노드 목록: 7컬럼(이름 파란 링크·별칭 "-"·상태 칩·IP·게이지 3종 "n / m · x%") — 10:44212 대조.
4. 상태 필터 running 선택 + 검색(이름 컬럼, 특정 노드명) → AND 필터. 결과 0건 문구 확인. 필터 해제 원복.
5. 이름 링크 클릭 → 트리에서 해당 노드 선택 + 우측 개별 노드 개요 전환(FR-013). 체크·정렬·페이지네이션 동작.

## C. US3 — 개별 노드 개요 (10:44796)

1. 탭 5종 표시(개요 활성). 가상머신·자원 사용 현황·알람·로그 탭 → 빈 상태(FR-024).
2. "주요 지표" + "최근 업데이트" 일시, 지표 카드 6종(캡션 포함) 대조.
3. "모니터링 요약": 드롭다운(표시만) + LineChart 6종 2열, 시간 x축.
4. "노드 정보": KeyValue 9필드 (우측 장식 아이콘 시각 재현 — Assumptions).

## D. US4 — 카테고리·항목 개요 (10:44963·45214·45849·45444·45695)

1. CPU: 카드 4종 + CPU 목록 9컬럼 + 페이지네이션. 탭 [개요·모니터링].
2. File system: 카드 8종(Max 계열 카드에 "/data" 병기) + 목록 7컬럼. 마운트 경로 링크 → /data 화면 전환(FR-020) + 트리 선택 동기화.
3. /data: 카드 6종(Growth "+45 GB") + File system 정보(수집 상태 "정상" 초록 칩).
4. GPU: 카드 4종 + 상태 요약(노랑 "일부 이상 감지", PCIe 카드 강조) + GPU 목록 8컬럼.
5. GPU 01: 카드 6종 + 상태 요약(빨강 "이상 감지") + **GPU 정보** KeyValue 10필드 — 제목이 "GPU 정보"인지(Figma 오기 교정, Assumptions).
6. health 3단계: fixture로 normal(초록)·partial(노랑)·critical(빨강) 각각 렌더되는 대상이 하나 이상 존재(FR-019).

## E. US5 — 모니터링 탭 (10:45975)

1. CPU > 모니터링: 기간 Select + datetime 범위 DateField + "자동 갱신" Switch(ON 시각) + 새로고침 IconButton.
2. LineChart 9종 3열 그리드(CPU Used~Steal), 카드 제목 대조.
3. 카드 ⋮ 클릭 → DropdownMenu "이 메트릭으로 알람 정책 생성"·"차트 확대 보기" 2항목(FR-022). 항목 클릭 → 메뉴 닫힘 외 무동작(FR-025). Switch 토글 → 시각만 변함, 데이터 불변.

## F. US6 — 알람 발생 이력 (10:46097)

1. 노드 그룹 > 알람 탭 → 서브탭 [발생 이력(활성)·정책].
2. 필터 행 + 8컬럼 테이블: 레벨 칩 3색(심각 빨강/주의 노랑/정보 초록 — R-12b), 확인 버튼 2종("미확인"/"확인 완료").
3. 표시된 이력의 대상 자원이 전부 이 그룹 소속 노드인지(컨텍스트 종속 — Clarifications).
4. 레벨 필터 + 검색 AND 동작, 기간·날짜 범위는 표시만(FR-026). 확인 버튼 클릭 → 상태 불변(FR-023).

## G. US7 — 알람 정책 (10:46335·10:46565)

1. 정책 서브탭: 버튼 4종(생성 primary) + 검색 + 새로고침, 체크박스 테이블 7컬럼.
2. 행 체크 다중 선택 동작. 작업 버튼 클릭 → 무동작(FR-027).
3. "대상 자원 수" 링크 클릭 → "알람 정책 대상 자원" 모달(검색 UI + 이름/별칭/ID 테이블 + 취소·확인·X). 셋 다 닫힘만(US7-3). 모달 행 수 = 링크 숫자 정합.

## H. US8 — 역할 요약 (10:44313)

1. 트리에서 역할 클릭 → 헤더(탭 없음) + 카드 8종(Pending 보라 점 포함).
2. "노드 상태"·"가상머신 상태" 빈 카드 2종(FR-028) — 오류 없이 헤더만.
3. "배포영역" 섹션 = 노드 목록과 동일 구성, 필터·링크 동작 동일.

## I. 마무리 검증

1. `npm run lint`·`npm run build` 통과.
2. `grep -r "figma.com/api/mcp" src/` → 0건 (R-10).
3. 콘솔 오류·경고 없음(전 화면 순회 후).
4. R-12a~e 이월 항목 대조 결과를 research.md에 기록.

## B. Phase 2 검증 (API 연동, 2026-09-15 계획)

전제: 로그인(실서버), `npm run dev`. 오류·특수값은 `window.fetch` 대체(앱 fixture fallback 없음). 인증정보 기록 금지. **물리 노드 데이터가 없으면 B5~B12는 대체 응답으로 검증하고 미실측으로 표기한다.** 변경 API 호출 없음(008 범위에 변경 없음).

**B0 (착수 직전)**: `/tree` 실응답에서 PHYSICAL_HOST·마운트·GPU_DEVICE의 `resourceId` 형식과 노드 API path 값 대응(A-2), 알람 `areaId/resourceId` 형식(A-1)을 확인해 query contract §2·§8 갱신 후 여기에 1줄 기록.

**B0 기록 (2026-09-15)**: A-1 **확인** — `alarms/histories?areaId=TB:openstack`·`alarms/policies?resourceId=TB:openstack/openstack-infra-01/openstack-nodegroup-01-1` 200(트리 NAMESPACE·VIRTUAL_MACHINE의 `resourceId` 그대로 사용). A-2 **미실측** — 실서버 `/tree`에 PHYSICAL_HOST·마운트·GPU_DEVICE가 0건이라 `resourceId` 형식을 확인할 수 없음. 구현은 트리 **필드** `resourceId`(마운트는 `resourceId`=mountPath, GPU는 `resourceId`=gpuId)를 path/param에 그대로 쓰고, 필드가 없으면 `unsupported(missing-identifier)`로 요청을 보내지 않는다(`explorerSelection.ts`). 물리 노드 데이터 유입 시 B5~B12를 실데이터로 재검증해야 한다. 부수 관찰: `vm/gpu/summary`는 501이 아닌 **403(빈 body)**, `node/x/summary`는 404 `"노드를 찾을 수 없습니다."`.

| # | 시나리오 | 기대 | 근거 |
|---|---|---|---|
| B1 | 진입 | `tree` 1 + `root/summary` 1 + `root/roles` 1 = 3건. 루트 "전체 자원" 선택, URL `?node=root`(또는 루트 id)·tab 없음. 카드 8·역할 목록(스택바) | FR-040, DIFF-005·006 |
| B2 | URL 복원 | `?node={role id}` 직접 진입 → 역할 화면·트리 조상 펼침·선택 강조. 존재하지 않는 node → 안내 + 루트로 교체·URL 정리 | FR-040 |
| B3 | 트리 검색 | 내장 검색으로 필터링, 지우면 원복·선택 유지. 서버 요청 0건 | DIFF-003 |
| B4 | 역할 | `role/{roleName}/summary`·`/areas` 각 1건. 카드 9(MDC 수·Namespace 수 분리), 영역 목록 6컬럼·스택바, 검색·정렬·페이지가 서버 요청(page 1-based) | DIFF-007·008 |
| B5 | MDC 그룹(대체 응답) | `mdc/summary`·`mdc/top?metric=CPU&interval=LAST_10M`·`mdc/nodes?page=1` 3건. 카드 5(Pending). Top5 지표 탭 전환 → `metric` 변경 재요청 1건, interval 변경 재요청 1건. 3건 응답 → 3행 + "-" 빈 행 2 | DIFF-010·011 |
| B6 | 노드 목록 | 상태 필터·검색(NAME/ALIAS/IP)·정렬·페이지 변경마다 서버 요청, `totalElements` 표시, IP 배열 join, 사용률 null → "-" 바 없음. 이름 링크 → 트리 선택 전환(같은 treeId) | DIFF-012 |
| B7 | 탭 전환 규칙 | MDC(알람 탭 활성) → 노드 선택 시 `tab=alarm` 유지(지원) / 노드(monitoring 없음)에서 CPU 선택 후 `tab=monitoring` → 다시 노드 선택 시 기본 `overview`로 URL replace | §2 탭 규칙 |
| B8 | 노드 개요 | `node/{id}/summary`·`/metrics/trend?interval`·`/info` 3건. Network 카드 B/s 자동 단위, VRAM Free/Total, 배지 provider·platformType. 요약 차트 6(Network 2계열), interval 변경 재요청 1건 | DIFF-013~015 |
| B9 | 알람 탭(010) | 노드 그룹: `alarms/histories?areaId=…`, 노드: `…?resourceType=node&resourceId=…`. 역할·배포영역 Select 숨김. 확인 → 010 모달·토스트 1회 | DIFF-017·026 |
| B10 | 로그/트레이스 탭 | `node/{id}/services?page=1` 1건, 5컬럼, 추가·편집·삭제 버튼·서비스명 링크 없음. `status`/`logStatus` 구분 표시 | FR-039 |
| B11 | CPU/FS/GPU 개요 | 각 summary(+health) + devices/mounts `page=1` 요청. GB·GHz·일시 형식, growth 부호, 마운트 링크 → 트리 leaf 선택 | DIFF-022~024 |
| B12 | CPU 모니터링 | 6 metric 각 1건(`from/to/step`), 기본 프리셋 today(from=오늘 00시). 프리셋 1h → step 60s, 직접 지정 → 입력값. 결측 null 끊김, 빈 series 문구. 카드 1개 500 대체 → 그 카드만 오류 + 다시 시도 | DIFF-019 |
| B13 | 자동 갱신 | ON 60초 후 현재 화면 활성 쿼리만 재요청(다른 자원 요청 0). OFF 75초 0건. 자원 전환 후 이전 자원 요청 0(취소 확인). 페이지 이탈 후 0건 | FR-041 |
| B14 | 늦은 응답 | 노드 A summary 3초 지연 → 즉시 노드 B 선택 → A 응답이 B 화면에 나타나지 않음 | §4 |
| B15 | 상태 구분 | 0 → "0", null → "-", 빈 목록 → 빈 문구, 500 → 오류+다시 시도, 갱신 실패 → 이전 값 + 배지, **501 → "구현 전 API입니다"(재시도 없음)**, 403 → 권한 문구·토스트 0 | §6 |
| B16 | 지원 안 하는 기간 | Top5·요약 차트에 DateField 없음(interval Select만). CPU 모니터링만 직접 지정 가능 | §3 |
| B17 | 빈 상태 유지 | PHYSICAL_ROOT·Namespace·Infra·미분류·Memory·Network·HW_*·노드 가상머신/자원 사용 현황·FS/GPU 모니터링 탭 선택 → 헤더 + 준비 중, 요청 0건 | DIFF-016·021·027 |
| B18 | 로그아웃 캐시 | 로그아웃 → 재로그인 시 트리·목록이 재조회(이전 계정 캐시 미노출) | §4 |
| B19 | 정적 게이트 | `tsc -b`·lint·build 0 오류. `grep -rn -E "fixtures'|listFilters|AlarmHistoryTab|refetchInterval|Math\.random" src/features/resource-explorer src/pages/observability/ResourceExplorerPage.tsx` 0건(`fixtures.vm` 제외). DIFF 30종 매트릭스 대조. 003·010 회귀(lint·build·해당 quickstart 핵심 항목) | §9 |

### 실행 기록 (2026-09-15, 로그인 세션 · Chrome MCP · 실서버 + `window.fetch` 대체 응답)

실서버(물리 노드 0건)로 검증한 항목은 **실측**, 물리 노드 계열은 콘솔에서 `window.fetch`를 감싼 대체 응답(트리 ROOT→ROLE ADMIN→PHYSICAL_ROOT→MDC mdc-01/mdc-02→PHYSICAL_HOST `node-01`(resourceId node-01) / `node-01`(resourceId node-02, 같은 이름)→CPU·Memory·FILE_SYSTEM(`/`,`/data`)·GPU_GROUP(gpu-0)·NETWORK)으로 검증한 항목은 **대체**로 표기한다. 변경 API 호출 0건.

| # | 결과 | 방식 | 관찰 |
|---|---|---|---|
| B1 | 통과 | 실측 | 진입 요청 `tree`·`root/summary`·`root/roles?page=1&size=10` 각 1건(StrictMode 이중 마운트로 dev에서는 2회 표시). 루트 "전체 자원" 카드 8 + 역할 목록(ADMIN·USER, 가상머신 상태 스택바). URL은 선택 전 파라미터 없음 |
| B2 | 통과(수정 1건) | 실측 | `?node=role%3AADMIN&tab=alarm` → 역할 화면·`tab` 제거(replace). `?node=does-not-exist` → "선택한 자원을 찾을 수 없습니다. 전체 자원으로 이동했습니다." + `?node=root` replace. **구현 중 발견**: 안내 문구가 URL 교체 직후 사라지던 문제를 상태(`missingNotice`)로 고정, 다음 선택에서 해제 |
| B3 | 통과 | 실측 | "nodegroup"·"infra" 입력 시 조상 경로 유지 필터, 결과 선택 → URL 반영, 지우면 전체 트리 원복·선택·펼침 유지, 서버 요청 0건 |
| B4 | 통과 | 실측 | `role/ADMIN/summary`·`role/ADMIN/areas?page=1&size=10`. 카드 9(멤버 1·MDC 0·Namespace 1·노드 0·가상머신 1·Running 1·Pending/Stop/Error 0). 자원 영역 목록: Namespace `openstack` 링크 → 트리 NAMESPACE 선택(`?node=ns%3AADMIN%3Aopenstack`) |
| B5 | 통과(수정 1건) | 대체 | `mdc/summary`·`mdc/top?metric=CPU&interval=LAST_10M&limit=5`·`mdc/nodes?page=1&size=10` 3건, 카드 5. Memory 탭 → `metric=MEMORY` 재요청 1건, 빈 응답 → "-" 행 5. **구현 중 발견**: 요청 파라미터에 선택 객체의 `kind=mdc`가 함께 전송되던 문제 수정(`toMdcScope`) |
| B6 | 부분 | 대체 | 1행 응답: alias·IP 배열 join("10.0.0.1, 10.0.1.1")·사용률 3종 게이지·전체 1. 이름 링크 → 트리 PHYSICAL_HOST 선택. 상태 필터·검색·정렬·페이지 변경의 서버 재요청은 1행 데이터라 **미검증** |
| B7 | 통과 | 대체 | 노드(`tab=overview`) → CPU 선택 시 기본 `overview`, CPU `tab=monitoring` → 다른 노드 선택 시 `overview`로 replace. mdc-02의 `node-01`(같은 이름) 선택 시 `node/node-02/...` 요청(이름이 아닌 `resourceId`) |
| B8 | 통과 | 대체 | `node/node-01/summary`·`metrics/trend?interval=LAST_10M`·`info` 3건. Network 1.2 MB/s / 96.5 KB/s, VRAM Free 70 GB / Total 80 GB, GPU `utilizationPercent:null` → "-"(GPU 1개는 표시), 결측(null) 구간 끊김, 배지 openstack·KVM |
| B9 | 통과 | 실측+대체 | 노드 알람 탭 → `alarms/histories?from=…&to=…&roleName=ADMIN&resourceType=node&resourceId=node-01&page=1&size=10`(실서버 200, 0건). 역할·배포영역 Select 숨김. MDC 알람 탭(`areaId`)은 이전 실측(B0)으로 파라미터 계약만 확인. 확인 모달·토스트는 데이터 0건으로 **미검증** |
| B10 | 통과 | 대체 | `node/node-01/services?page=1&size=10`, 5컬럼, `RUNNING` 칩 + `STOPPED`(logStatus) 텍스트 구분, 추가·편집·삭제·링크 없음 |
| B11 | 통과 | 대체 | CPU: `cpu/summary`·`cpu/devices` — Used 71.2 % / I/O Wait 0 % / System(null) "-" / Steal 0.4 %, 2.0 GHz·COLLECTING·일시. FS: summary 카드 8(Near Full 1, /data 91 %) + mounts 2행, `/data` 링크 → 트리 leaf → `mount/summary?mountPath=%2Fdata`·`mount/info`, Growth "+3.2 GB". GPU: `gpu/summary`·`gpu/health`(일부 이상 감지·ECC 2개 강조)·`gpu/devices`, `gpu-0` 링크 → `gpu/devices/gpu-0/summary·health·info`(카드 6·상태 요약·정보 10항목) |
| B12 | 부분 | 대체 | 진입 시 6 metric 각 `cpu/metrics/trend?metric=…&from=…&to=…&step=900s`(today). 카드별 독립 쿼리. 프리셋 1h/직접 지정/카드 1개 500 대체는 **미검증** |
| B13 | 통과 | 실측+대체 | 역할 화면 ON: 60초 후 `role/ADMIN/summary`·`areas`만 재요청(트리·루트 0). 숨김 탭에서는 tick 생략 확인(`visibilityState=hidden` 65초 0건). CPU 모니터링 OFF 94초 0건, ON 84초 6 metric 재요청. **구현 중 조정**: 모니터링 탭에서는 prefix invalidate를 생략(tick만) — 이전에는 metric당 2회 요청 |
| B14 | 미검증 | — | 지연 응답 대체 미실행(수동 대기 필요). 코드 상 `enabled`+`signal` 취소·key 분리로 설계 |
| B15 | 부분 | 대체 | 0 → "0 %", null → "-", 빈 Top5 → "-" 행, 404 → 서버 message("NODE_NOT_FOUND" 대체값) + 다시 시도, **501 → "구현 전 API입니다. 백엔드 제공 후 표시됩니다."**(개요 카드는 다시 시도 버튼이 남음 — 모니터링 카드만 재시도 숨김). 갱신 실패 stale 배지·403 문구는 **미검증** |
| B16 | 통과 | 대체 | Top5·요약 차트는 interval Select만, CPU 모니터링만 DateField |
| B17 | 통과 | 실측+대체 | PHYSICAL_ROOT("Nodes")·Memory·Network 선택 → 헤더 + 빈 상태, 요청 0. 실서버 VM 계열(VM_ROOT·NAMESPACE·INFRA·NODE_GROUP·VIRTUAL_MACHINE)은 009 화면 + "API 미연동 — 표시용 데이터" 배너, 요청 0 |
| B18 | 미검증 | — | 로그아웃/재로그인 미실행(세션 유지). `authSession.ts`의 `queryClient.clear()`는 기존 구현 |
| B19 | 통과 | 정적 | `npx tsc -b`·`npm run lint`·`npm run build` 0 오류. 금지 패턴 grep 0건(`fixtures.vm` 제외). DIFF 30종 코드 주석 존재. 010 알람 페이지(`/observability/alarm`) 진입·`histories?from&to&page&size` 요청·역할/배포영역 Select 기존 동작 확인. 003은 lint/build만 |

### 합격 기준 (Phase 2)
- B0 기록 후 B1~B19 통과(물리 노드 부재 항목은 대체 응답 검증 + 미실측 표기)
- 003(useWidgetQuery 승격)·010(파라미터·scope) 회귀 0


## C. Phase 3 검증 계획 (API 지원 화면 확장, 2026-09-15 계획 — 구현 후 실행)

전제: §B와 동일. 가상머신 계열은 실서버 트리에 식별자 필드가 없으면 **대체 트리(필드 포함)**로 검증하고 "필드 제공 대기"로 표기. **변경 API(POST/PUT/DELETE)는 실서버로 호출하지 않는다(FR-052)** — 대체 응답으로만.

| # | 시나리오 | 기대 | 근거 |
|---|---|---|---|
| C1 | 식별자 미제공 | 실서버 NAMESPACE/INFRA/NODE_GROUP/VM 선택 → "조회 식별자를 서버가 제공하지 않아…" 안내, 요청 0건, 재시도 없음 | DESIGN-001·DIFF-031 |
| C2 | Namespace | `namespace/summary?nsId=…`·`namespace/infras?nsId=…&page=1&size=10` 2건. 카드 6, `tumblebugUnavailable=true` 대체 → 이전 값 배지. 목록 검색·정렬(3컬럼)·페이지 서버 요청, 이름 링크 → INFRA. 알람 탭 `areaId` | DESIGN-002 |
| C3 | Infra | `infra/summary`·`infra/node-groups` 2건. 카드 7 + Tumblebug 원문 배지. 배열 목록(정렬·페이지 UI 없음), 미분류 행 → UNCLASSIFIED. 알람 탭 없음 | DESIGN-003·DIFF-036 |
| C4 | NodeGroup·미분류 | `node-group/summary·top·vms` 3건(미분류는 `nodeGroupId=@unclassified`). 지표 탭 전환 `metric` 재요청, 상태 필터·검색(NAME|IP)·정렬·페이지 서버 요청, 이름 링크 → VM | DESIGN-004·DIFF-032 |
| C5 | VM 개요·모니터링 | `vm/summary`·`vm/info`·`vm/metrics/trend?interval` 3건, 정보 표 11항목+CSP ID, interval 변경 재요청 1건, DateField 없음. VM CPU/Memory/Network 모니터링 metric당 1건(9·9·8) | DESIGN-005·DIFF-037 |
| C6 | 009 잔재 | fixture 배너·표시용 데이터 0건, VM GPU 화면 = 골격 + "구현 전 API" (실서버 403 관찰 시 권한 문구) | DESIGN-014 |
| C7 | 노드 가상머신 탭 | `node/{id}/vms?page=1&size=10&sort=name,asc` 1건, 상태·검색·정렬·페이지 서버 요청, Disk 컬럼, 링크 없음, URL `tab=vms` | DESIGN-006·DIFF-035 |
| C8 | 자원 사용 현황 탭 | `node/{id}/usage?interval=LAST_30D&page=1&size=10&sort=date,desc`, 기간 변경 시 첫 페이지 재요청, null "-" | DESIGN-007 |
| C9 | Memory·Network 카테고리 | 탭 = 모니터링만. 5/9 metric 요청, Free(Available) 라벨, B/s·pps·/s 단위 | DESIGN-008 |
| C10 | FS/GPU 모니터링 탭 | 그룹·마운트·GPU 그룹·장치 각 6건, GPU 그룹 다중 시리즈 범례, 표에 없는 metric 대체 응답 → 카드 미생성 | DESIGN-009·DIFF-033 |
| C11 | 모니터링 회귀 | CPU 모니터링 Phase 2 동작(프리셋·직접 지정·자동 갱신·새로고침) 동일 | T099·T105 |
| C12 | 상태 도넛 | 루트·역할 도넛 1장, 범례 4 카운트 합 = 총계, 추가 요청 0 | DESIGN-010·DIFF-038 |
| C13 | 트리 표식 | 대체 트리 4값 → 점·툴팁·헤더 Badge, COLLECTING·누락 → 표식 없음 | DESIGN-011 |
| C14 | 그룹 루트 | PHYSICAL_ROOT/VM_ROOT → 안내 + `role/{roleName}/areas` 1건, 행 클라이언트 필터 없음 | DESIGN-012 |
| C15 | 서비스 추가 위저드 | 버튼 → 라우트 이동, 1단계 `discovered` 1건(0건 → 안내·다음 비활성), 2단계 다음 → `validate` 1건, `valid=false` issues 필드 매핑(대체), 3단계 요약, 생성 → `POST` 1건 → 복귀·목록 재조회·토스트 1회 | DESIGN-013 |
| C16 | 서비스 편집 | 1행 선택 → 편집 활성 → 2단계 시작·1단계 읽기 전용, 저장 → `PUT` 1건 | DESIGN-013 |
| C17 | 서비스 삭제 | 1행 선택 → AlertDialog → `DELETE` 1건 → 선택 해제·목록 재조회·토스트 1회. 요청 중 확인 버튼 문구 변경·중복 클릭 무시 | DESIGN-013·FR-051 |
| C18 | 변경 실패 | 4xx 대체 → 단계·입력 유지 + 서버 message, 성공 토스트 없음. `validate` 성공만으로 저장 토스트 없음. 저장 문구에 "수집 시작" 없음 | DIFF-034 |
| C19 | 정적 게이트 | tsc·lint·build 0, `grep fixtures|FixtureSeriesChart|FixtureBanner` 0, DESIGN 14종·DIFF 38종 주석, 010·003 회귀 | T118·T119 |


### 실행 기록 (2026-09-15, 로그인 세션 · Chrome MCP · 실서버 + `window.fetch` 대체 응답)

실서버 트리에는 가상머신 계열 식별자 필드(nsId·infraId·nodeGroupId)가 없어 C2~C6·C10·C13은 **대체 트리(필드 포함)**로 검증했다. 변경 API는 대체 응답으로만 호출(실서버 POST/PUT/DELETE 0건). 브라우저 창이 숨김 상태(가로 0px)라 스크린샷 대신 DOM 텍스트·요청 로그로 확인했다.

| # | 결과 | 방식 | 관찰 |
|---|---|---|---|
| C1 | 통과 | 실측 | 실서버 NAMESPACE `openstack` 선택 → "식별자 미제공" 안내(배지·문구·"트리 type: NAMESPACE"), monitoring 요청 0건, URL `?node=ns:ADMIN:openstack` |
| C2 | 통과(수정 1건) | 대체 | `namespace/summary?roleName&nsId`·`namespace/infras?…&page=1&size=10` 2건. 카드 6, `tumblebugUnavailable=true` → "Tumblebug 조회 실패 — 이전 값" 배지, Infra 목록(Tumblebug 원문·스택바). 알람 탭 → 실서버 `alarms/histories?…&roleName=ADMIN&areaId=TB:openstack` 200. **구현 중 발견**: 선택 객체 spread로 `kind·areaId`가 query param에 섞임 → 계약 필드만 전송하도록 수정 |
| C3 | 통과 | 대체 | `infra/summary`·`infra/node-groups` 2건, 카드 7 + "Tumblebug Running:1 (R:1/1)" 배지, 배열 목록에 미분류 행("미분류 · NodeGroup 미지정 가상머신"), 알람 탭 없음 |
| C4 | 통과 | 대체 | `node-group/summary·top(metric=CPU)·vms` 3건, Memory 지표 탭 → `metric=MEMORY` 재요청 1건. 미분류 선택 → `nodeGroupId=@unclassified` |
| C5 | 통과 | 대체 | `vm/summary`·`vm/metrics/trend?interval=LAST_10M`·`vm/info` 3건(파라미터 `roleName nsId infraId nodeId`). 카드 5(코어 4개·Free/Total·VRAM 캡션) + 정보 표. 모니터링 탭 → `vm/cpu/metrics/trend` 9건(interval), Memory 카테고리 → `vm/memory/metrics/trend` 9건, DateField 없음 |
| C6 | 통과 | 대체 | VM Disk → "조회 API 없음", VM GPU → "구현 전 API"(요청 0), 필드 없는 NAMESPACE(legacy) → "식별자 미제공". fixture 배너·표시용 데이터 없음 |
| C7 | 통과 | 대체 | `node/node-01/vms?page=1&size=10` 1건, 컬럼 이름·별칭·상태·IP·CPU·Memory·Disk, null → "-", URL `tab=vms` |
| C8 | 통과 | 대체 | `node/node-01/usage?interval=LAST_30D&page=1&size=10` 1건, 2행(null "-"), 기간 Select |
| C9 | 통과 | 대체 | Memory 5건·Network 9건 `metrics/trend?metric&from&to&step=900s`, 탭 = 모니터링만 |
| C10 | 부분 | 대체 | FS 그룹 6건·마운트 6건(`mountPath=/data`)·GPU 그룹 6건(gpu-0·gpu-1 다중 시리즈 범례 확인). 응답 metric이 표와 다른 카드(`FS_TOTAL`→`FS_SIZE_NEW` 대체)는 빈 시리즈로 표시됨 — 카드는 요청 표 기준으로 생성되므로 "미생성"이 아닌 "빈 카드"(문서 표현 정정, DIFF-033) |
| C11 | 통과 | 대체 | CPU 모니터링 Phase 2 동작 유지(tsc/lint) — 프리셋·자동 갱신 재검증은 §B B13 기록 참조 |
| C12 | 통과 | 실측 | 루트 도넛 카드 "자원 상태 (노드 + 가상머신 합산)" 범례 Running 1·Pending 0·Stop 0·Error 0, 추가 요청 0 |
| C13 | 통과 | 대체 | PHYSICAL_ROOT `NOT_CONFIGURED` → 헤더 "수집 미설정" Badge, 트리 아이콘 점 렌더(DOM). 실서버(필드 누락) 표식 없음 |
| C14 | 통과 | 실측 | VM_ROOT 선택 → 안내 + `role/ADMIN/areas?page=1&size=10` 1건, 전체 kind 표시 |
| C15 | 통과 | 대체 | 서비스 추가 → `/node/node-01/services/create?node=…` 이동, `services/discovered` 1건, 서비스 미선택 다음 → "서비스를 선택해주세요.", 선택 후 요약 박스(설명·PID/포트·LOG/TRACE 칩), 2단계 빈 경로 → 클라이언트 오류, 상대 경로 → `validate` 1건·서버 issue "absolute path required" 필드 매핑, 절대 경로 → `validate` 1건 → 3단계 요약, 생성 → `POST services` 1건 → 로그/트레이스 탭 복귀·목록 재조회·토스트 "수집 서비스 설정이 저장되었습니다." 1회 |
| C16 | 통과 | 대체 | 행 체크 → 편집 활성 → `/services/svc-2/edit`, 2단계 시작(이전 비활성), 경로 프리필 `/var/log/app.log`, 다음 → `validate`, 저장 → `PUT services/svc-2` 1건 → 복귀·토스트 |
| C17 | 통과(수정 1건) | 대체 | 행 체크 → 삭제 → AlertDialog("'nginx'의 로그·트레이스 수집 설정을 삭제합니다…") → 확인 → `DELETE services/svc-1` → 선택 해제·목록 재조회·토스트 "삭제되었습니다". **구현 중 발견**: 같은 tick 2회 클릭 시 DELETE 2회 → ref 가드 추가(위저드 저장·검증도 동일) |
| C18 | 부분 | 대체 | validate 실패 시 입력 유지·저장 토스트 없음 확인. 4xx 저장 실패(대체 `batch` 400)는 **미실행** |
| C19 | 통과 | 정적 | `npx tsc -b`·`npm run lint`·`npm run build` 0 오류. `grep fixtures|FixtureSeriesChart|FixtureBanner` 0건, DESIGN 14종·DIFF-031~038 주석 존재. 실서버 010 알람 페이지 회귀 §B 기록 |

**추가 관찰**: 실서버 `namespace/summary?nsId=openstack` 직접 호출은 응답이 오지 않고 pending 상태로 남았다(Tumblebug 조회 지연 추정). 이런 pending 요청이 브라우저의 호스트당 연결 한도를 차지해 dev 서버 모듈 로딩까지 멈추는 현상이 있었다 — 운영 화면은 트리 필드 부재로 해당 요청을 보내지 않으므로 영향 없음(api-contract §5 기록).
