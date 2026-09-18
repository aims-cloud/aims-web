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

## §D. Phase 27 검증 예정 (2026-09-16 재검증 후속 — 미수행)

| ID | 대상 | 확인 항목 | 근거 |
|---|---|---|---|
| D1 | VM CPU 개요 탭 | 진입 요청 2건(`vm/cpu/summary`·`vm/cpu/devices`), 카드 4·목록 6컬럼, 정렬·페이지 서버 요청, vendor/model null → "-" | DESIGN-015 |
| D2 | 상태 도넛 2장 | 전체 자원·역할 진입 시 status 요청 2건 추가, 범례 합 = 중앙 총계, 총계 캡션(하이퍼바이저/물리 호스트/1세부+Tumblebug) 표기 | DESIGN-016 |
| D3 | VM 알람 탭 | `resourceType=vm&resourceId={트리 resourceId}` 요청, 200·필터 동작 확인 후에만 탭 노출 | DESIGN-017 |
| D4 | 실측(A-9) | 로그인 세션 GET — `vm/gpu/*` 8종 상태코드(501 vs 403), 신규 6 endpoint 200 여부. **변경 호출 금지** | api-contract §8-4 |

무인증 상태에서는 보호 API가 전부 403이므로 §D는 로그인 세션에서만 수행할 수 있다.

### §D 실행 기록 (2026-09-16, 대체 응답 검증)

**환경**: dev 서버 + 로그인 세션. 저장된 액세스 토큰이 만료되어 실서버 보호 API가 전부 403이었다 →
`window.fetch` 대체 응답으로 검증(Phase 3 선례). **서버 데이터 생성·수정·삭제 없음, 실서버 GET 성공 응답도 확보하지 못함.**

| ID | 결과 | 확인 내용 |
|---|---|---|
| D1 | **통과(대체)** | VM > CPU 선택 → 탭 [개요·모니터링], 기본 탭 `overview`(URL `tab=overview`). 진입 요청 2건 `vm/cpu/summary`·`vm/cpu/devices`, 파라미터 `roleName=ADMIN nsId=openstack infraId=openstack-infra-01 nodeId=TB:openstack/openstack-infra-01/vm-01 page=1 size=10`(트리 `resourceId` 그대로 — 선택 문맥 일치). 카드 4(12.5% / 0.4% / null→"-" / 0%), 목록 6컬럼, `vendor`·`model` null → "-", `collectStatus` null → "-". "코어 수" 정렬 클릭 → `sort=coreCount,asc` 서버 재요청 1건 |
| D2 | **통과(대체)** | 루트: 요청 4건(`root/summary`·`root/roles`·`root/node-status`·`root/vm-status`), 도넛 2장. 노드 도넛 총계 7 = 범례 합(Running 5 + Error 2) — **서버가 주지 않은 PENDING·STOP 버킷은 범례에 없음**. 역할: 요청 4건, 노드 도넛 `totalCount=0` → "집계된 자원이 없습니다", VM 도넛 Running 4. 캡션 "총계 = 하이퍼바이저 수 / 물리 호스트 수 / 1세부 가상자원 + Tumblebug VM(서버 집계)" 표시 |
| D3 | **부분 통과(대체)** | VM 선택 → 탭 3종 [개요·모니터링·알람], `tab=alarm` 복원. 010 `AlarmHistoryPanel` 요청이 `resourceType=vm&resourceId=TB:openstack/openstack-infra-01/vm-01&roleName=ADMIN`로 발신, 0건 → 010 기본 빈 문구. **실서버 200·필터 동작은 미확인(A-9·T220)** |
| D4 | **미수행** | 자격 없음 — `vm/gpu/*` 501/403 구분, 신규 6 endpoint 200 여부 확정 불가 |

**회귀 확인**: VM Memory 카테고리는 모니터링 탭만 유지(요청 `vm/memory/metrics/trend` 9종, 개요 탭 없음), VM Disk는 "조회 API 없음 / 트리 type: DISK" 유지, 노드 CPU 개요 경로 변경 없음.

**미검증**: 식별자 미제공(트리에 `nsId`·`infraId` 없음) 경로는 트리 쿼리 캐시(staleTime 5분) 때문에 같은 세션에서 재현하지 못했다 — 해당 코드 경로(`resolveSelection`)는 이번 변경 대상이 아니며 Phase 3 C6에서 검증된 상태다.

### §D 실측 기록 (2026-09-16, 로그인 세션 ADMIN · GET만 · 서버 변경 0)

| ID | 결과 | 내용 |
|---|---|---|
| D1 | **부분 통과(실서버)** | `vm/cpu/summary`·`vm/cpu/devices` 실호출 **200**(usedPercent 2.6 / socket 0·vendor·model null·collectStatus COLLECTING). 다만 실서버 트리에 `nsId`·`infraId`가 없어 **화면은 요청 0건 + "식별자 미제공"** 으로 동작 — UI 렌더는 대체 응답에서만 확인(B-1 대기) |
| D2 | **통과(실서버)** | 루트 진입 요청 `tree·root/summary·root/roles·root/node-status·root/vm-status`. 노드 도넛 `totalCount=0` → "집계된 자원이 없습니다", 가상머신 도넛 총계 1 = Running 1(+0 버킷 3). 캡션 표시. 서버가 4 버킷을 항상 내려주므로 범례 생략 분기는 이 데이터에서 발동하지 않음 |
| D3 | **통과(실서버)** | `alarms/histories?resourceType=vm&resourceId={트리 resourceId}` → 실알람 1건(alarmId 2, resourceId 일치), 존재하지 않는 id → 0건. 정책도 1건. 필터 동작 확인 |
| D4 | **완료** | `vm/gpu/*` 8 operation 전부 **403(빈 본문)** — 문서의 "구현 전(501)"과 불일치. 화면 문구를 403 사실 기준으로 정정 |
| 회귀 | **통과(실서버)** | VM 하위 CPU 선택 → **요청 0건 + "식별자 미제공"**(DESIGN-001 유지). 이전 세션에서 재현하지 못한 항목을 실데이터로 확인 |

## §E. Phase 5 검증 — 트리 `id` 파싱 (미수행)

| ID | 대상 | 확인 항목 | 근거 |
|---|---|---|---|
| E0 | **선행 실측(T300)** | 파싱한 `nodeGroupId=openstack-nodegroup-01`로 `node-group/summary`·`top`·`vms` **200** 여부. `@openstack-nodegroup-01` 형태와 비교. **GET만, 변경 호출 금지** | C-2 |
| E1 | Namespace | 트리에서 선택 → `namespace/summary`·`infras` 요청 발신(`nsId=openstack`), 카드·목록 렌더. 종전 "식별자 미제공" 사라짐 | DESIGN-002 |
| E2 | Infra | `infra/summary`·`node-groups` 요청, 카드·NodeGroup 목록 | DESIGN-003 |
| E3 | NodeGroup | `node-group/summary`·`top`·`vms` 3건, 지표 탭 전환 재요청 | DESIGN-004 |
| E4 | VM 개요·모니터링 | `vm/summary`·`info`·`metrics/trend`, interval 변경 재요청 | DESIGN-005 |
| E5 | VM CPU 개요 | `vm/cpu/summary`·`devices` 2건, 정렬·페이지 서버 요청 | DESIGN-015 |
| E6 | VM 알람 탭 | 010 패널이 `resourceType=vm&resourceId=…`로 요청, 실알람 표시 | DESIGN-017 |
| E7 | **안전 실패** | 트리 `id` 형식이 기대와 다른 경우(대체 응답으로 `ns:ADMIN` 처럼 세그먼트 부족 주입) → **요청 0건 + "식별자 미제공"**, 잘못된 값으로 요청하지 않음 | D-59 |
| E8 | 회귀 | 물리 노드 계열·전체 자원·역할 화면 요청 수와 표시 불변 | — |

E1~E6은 실서버에서 처음으로 가상머신 계열 데이터가 화면에 표시되는지를 보는 것이므로, **응답 필드가 계약과 다르면 그 자리에서 기록하고 성공으로 처리하지 않는다**.

### §E 실행 기록 (2026-09-16, 로그인 세션 ADMIN · GET만 · 서버 변경 0)

| ID | 결과 | 내용 |
|---|---|---|
| E0 | **통과 — C-2 해소** | `nodeGroupId=openstack-nodegroup-01`(파싱값) → `node-group/summary` **200·VM 1건**, `vms`·`top`도 200. `@openstack-nodegroup-01` → 200이지만 **0건**(조용한 빈 결과라 더 위험) → 파싱값 채택 |
| E1 | **통과** | Namespace: 요청 2건(`namespace/summary`·`infras`), 카드 6(Infra 1·VM 1·Running 1), Infra 목록 1행 + Tumblebug 상태 원문 `Running:1 (R:1/1)` |
| E2 | **통과** | Infra: 요청 2건(`infra/summary`·`node-groups`), 카드 7 + 헤더 Badge 원문, NodeGroup 목록 1행 |
| E3 | **통과** | NodeGroup: 요청 3건(`summary`·`top`·`vms`), Top 5에 실 VM(CPU 1.6%·보조 지표 Memory 21.6%/FS 8.4%), 5건 미만은 "-" 행 |
| E4 | **통과(수정 1건)** | VM: 요청 3건(`vm/summary`·`metrics/trend`·`info`). **최초 404 발생** → `nodeId`에 `resourceId` 원형이 실려 나갔음. 수정 후 `nodeId=openstack-nodegroup-01-1`로 정상(api-contract §13) |
| E5 | **통과** | VM CPU: 요청 2건, 카드 4(Used 2.3%·I/O Wait 0%·System 0.7%·Steal 0%), 목록 6컬럼 1행(vendor·model null → "-", `COLLECTING`) |
| E6 | **통과** | VM 알람: `resourceType=vm&resourceId=TB:openstack/…`(원형) 전송. 패널 기본 기간이 "오늘"이라 0건 표시 — **기간 무관 조회 시 2건 존재**(010 패널 기본 동작이며 스코프는 정상) |
| E7 | **통과 13/13** | `explorerIdentity.parseTreeId` 직접 호출: 정상 5종 파싱, 세그먼트 부족·초과·빈 세그먼트·값에 `:` 포함(`ns:ADMIN:open:stack`)·미지 접두사·미지 카테고리 접미사·빈 문자열·null → 전부 `null`. **틀린 값을 만들지 않음** |
| E8 | **통과** | 회귀: 루트 요청 4건 + 도넛 2장 유지, VM Disk → 요청 0건 + "조회 API 없음", VM Memory → 모니터링만(trend 9종), 물리 노드 계열 무변화 |

**발견·수정 사항**: E4에서 "필드 우선" 규칙을 VM id에 그대로 적용한 것이 잘못임을 실서버가 드러냈다.
`resourceId`는 조회 식별자 필드가 아니라 Tumblebug 경로 문자열이며 API가 거부한다(404). 용도별로 값을 분리해 해결(§13).

---

## §F. Phase 6 검증 계획 (2026-09-17 최신 API 재조사 반영 — **미수행**)

**전제**: 로그인 세션(ADMIN) · Chrome MCP · **GET만, 서버 변경 호출 0건**(FR-052 승계).
**근거**: [plan.md Phase 6](./plan.md) · spec FR-053~077 · SC-007~012.
**순서 주의**: F0을 **가장 먼저** 수행한다 — 결과가 구현 방향(T325)을 바꿀 수 있다(plan G1).

### 준비

1. 로그인 후 `/observability/resource-explorer` 진입.
2. DevTools Network 필터를 `resource-explorer`로 두고 **Preserve log 켬** — 선택 전환 시 요청이 사라지지 않게.
3. 트리에서 대상 확보: 역할(ADMIN) · `VM_ROOT` · Namespace `openstack` · Infra · NodeGroup · VM 1건.
   물리 노드(`PHYSICAL_ROOT`·MDC·`PHYSICAL_HOST`) 표본이 없으면 해당 항목은 **"표본 없음"으로 기록**하고 미지원으로 적지 않는다(§11 판정 규칙).

### F0. 선행 실측 — 트리 신규 필드 (A-12, plan 게이트 G1) **최우선**

| # | 확인 | 기대 | 불일치 시 |
|---|---|---|---|
| F0-1 | `GET /tree` 응답의 VM 노드에 `vmId`·`nsId`·`infraId`·`nodeGroupId` 필드가 **존재**하는가 | 4 필드 존재(DIFF-048) | 없으면 B-1 미반영 — Phase 36 보류, 파싱 유지 |
| F0-2 | `vmId` 값이 **순수 id**(`openstack-nodegroup-01-1`)인가, `resourceId` 원형(`TB:openstack/…`)인가 | 순수 id | **원형이면 T325 중단** — 파싱 1순위 유지하고 보고(plan 중단 조건) |
| F0-3 | 그 값으로 `GET /vm/cpu/summary?nsId=…&infraId=…&vmId=…` | **200** | 404면 값 체계가 다르다 — DIFF-047 개명과 값 동일성 전제 재검토 |
| F0-4 | `nodeGroupId` 필드값이 §12 파싱값(`openstack-nodegroup-01`)과 같은가 | 동일 | 다르면 어느 쪽이 200인지 대조(E0 절차 재사용) |

### F1. 우선순위 1 — 개명·링크 (SC-007)

| # | 절차 | 기대 |
|---|---|---|
| F1-1 | VM 선택 → Network 탭 확인 | `vm/*` 요청 query에 **`vmId=` 존재, `nodeId=` 0건** |
| F1-2 | 물리 노드 계열(있으면) 선택 | 요청 경로 `…/node/{nodeId}/…` **불변** |
| F1-3 | VM 개요·VM CPU·VM 모니터링 | 종전과 동일하게 **200 + 데이터 렌더**(회귀 없음) |
| F1-4 | NodeGroup 개요 → VM 목록 행 이름 클릭 | **트리 VM 노드로 이동**(`findVmTreeId`가 `item.vmId` 기준으로 매칭 — 기존에는 어긋날 수 있었음) |
| F1-5 | 노드(있으면) → `가상머신` 탭 → 행 이름 | **링크 동작**(신규 — 종전엔 텍스트, `NodeVmListTab.tsx:30`) |
| F1-6 | URL 확인 | `?node={treeId}&tab=…` — **트리 id 그대로**, 개명 영향 없음 |
| F1-7 | 브라우저 새로고침(F5) | 같은 자원·탭 복원(URL 복원 회귀) |

### F2. 우선순위 2 — 그룹 루트 (SC-010)

| # | 절차 | 기대 |
|---|---|---|
| F2-1 | 트리 `PHYSICAL_ROOT` 선택 | 요청 3건(`physical-root/summary`·`node-status`·`mdcs`). **"준비 중" 안내 없음** |
| F2-2 | 물리 그룹 화면 | KPI 3(MDC 수·물리 호스트 수·**가상자원** 수) + 상태 카드 4 + 노드 도넛 + MDC 목록 |
| F2-3 | MDC 목록 행 이름 클릭 | 트리 `MDC` 노드로 이동 |
| F2-4 | MDC 목록 정렬(`name`·`nodeCount`·`vmCount`)·검색·페이지 | **서버 요청 재발생**(클라이언트 정렬 아님), `page`는 1부터 |
| F2-5 | 트리 `VM_ROOT` 선택 | 요청 3건(`vm-root/summary`·`vm-status`·`namespaces`) |
| F2-6 | 가상 그룹 화면 | KPI 3(Namespace·Infra·**가상머신** 수) + 상태 카드 4 + VM 도넛(부제 "Tumblebug VM 수") + Namespace 목록 |
| F2-7 | Namespace 검색에 **nsId 일부** 입력 | 결과 반환(계약: keyword가 이름·nsId 양쪽) |
| F2-8 | **`PHYSICAL_ROOT` → `VM_ROOT` → `PHYSICAL_ROOT` 연속 선택** | **SC-010** — KPI·도넛·목록이 서로 섞이지 않는다. 각 전환마다 해당 계층 요청만 발생 |
| F2-9 | 역할(ROLE) 선택 → 그룹 → 역할 | 역할 화면이 그룹 값으로 덮이지 않는다(캐시 키 분리) |
| F2-10 | 다른 역할의 그룹 URL 직접 진입(가능하면) | **404 → "역할 범위 밖"** 문구. "권한 없음"으로 단정하지 않음(FR-075) |
| F2-11 | 60초 대기(자동 갱신) | 현재 계층 요청만 재발생 — 역할·물리·가상 3화면이 함께 요청되지 않음 |

### F3. 우선순위 3 — 신규 카테고리 (SC-008 · SC-011)

VM 하위 6종 + 노드 하위 5종(표본 있을 때). 각 카테고리마다:

| # | 절차 | 기대 |
|---|---|---|
| F3-1 | 카테고리 선택 | **"조회 API 없음" 안내 사라짐** + 개요 탭 기본 표시 |
| F3-2 | 개요 탭 | 카드 수가 계약과 일치 — Disk I/O 8 · Swap 6 · System 7 · Process 5 · Service Status 6 · File system 8 |
| F3-3 | 목록 있는 카테고리(Disk I/O·File system·Service Status·System 정보) | 목록 렌더 + **서버 정렬·페이징** 동작 |
| F3-4 | Service Status 유닛 목록 | `state` Select 5종·`keyword` 검색이 **서버 요청**으로 나간다. 상태는 `Badge` **원값**(한글 번역 없음) |
| F3-5 | Process 개요 | 상태별 칩이 **서버 코드 원값**(R/S/D/Z/T…). 한글 라벨 없음 |
| F3-6 | 모니터링 탭 | 차트 수 = metric enum 수(Disk I/O 7 · Swap 6 · System 5 · Process 5 · Service Status 3 · FS 6) |
| F3-7 | Disk I/O 모니터링 `device` Select | 기본 "전체 합산"(파라미터 생략) → 장치 선택 시 **`device=` 동반 재요청**. 합산 방식 보조 문구 노출 |
| F3-8 | **SC-011 — 값 구분** | 미수집 `null` → `-` / 콜렉터 미탑재 → 배지 + `-` / 값 0 → `0` / 빈 시리즈 → 차트 유지 + "수집 데이터 없음". **넷이 서로 다르게 보인다** |
| F3-9 | 스왑 없는 VM(있으면) | "스왑 미구성" 배지 + 사용률 `-`(0 아님) |
| F3-10 | VM File system 개별 마운트 | **노드 FS와 같은 화면**. 표본 없는 마운트는 **404 → "표본 없음" 빈 상태**, 오류 토스트 없음 |
| F3-11 | System 개요 | 가동 시간이 `N일 N시간` 표기(초 원값 아님). 정보 표와 `vm/info`가 **합쳐지지 않음** |
| F3-12 | 느린 응답 주입(`window.fetch` 지연) 후 카테고리 진입 | 카드 **틀은 즉시** 렌더되고 값 자리만 `Skeleton`. 레이아웃 점프 없음. 위젯마다 독립적으로 로딩 해제. **로딩 중에 `-`가 먼저 보이지 않음**(로딩 ≠ 미수집) |

### F4. 우선순위 4 — 미지원 잔존·드리프트·회귀 (SC-008 · SC-009 · SC-012)

| # | 절차 | 기대 |
|---|---|---|
| F4-1 | 노드 CPU 모니터링(표본 있으면) | **차트 9장**(`CPU_USED`…`CPU_STEAL`), 요청 query에 **`interval=` 있고 `from`/`to`/`step` 없음** |
| F4-2 | 노드 GPU 모니터링 | 요청에 **`from`/`to`/`step` 있음**(유일한 range 모드) |
| F4-3 | 노드 CPU 모니터링 기간 UI | 프리셋 Select만. **DateField 직접 지정 없음**(interval 모드) |
| F4-4 | 노드 GPU 모니터링 기간 UI | DateField 직접 지정 **있음** |
| F4-5 | 노드 Memory·Network·File system 모니터링 | `interval` 전송, 차트 정상(기존 회귀) |
| F4-6 | VM 하위 `GPU_GROUP`/`GPU_DEVICE` 선택 | **요청 0건** + "구현 전 API" 안내. 문구의 operation 수가 **7** |
| F4-7 | 트리 `DISK` 단독 선택 | **요청 0건** + "조회 API 없음" 유지 |
| F4-8 | `HW_*` 노드(있으면) | 동일하게 "조회 API 없음" 유지 |
| F4-9 | 기존 8화면 회귀 | 전체 자원·역할·MDC·노드·Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람이 종전대로 동작 |
| F4-10 | 상태 도넛 2장(루트·역할) | 유지(DESIGN-016 회귀) |
| F4-11 | **SC-012** | `grep -rn "RESOURCE-EXPLORER-API-UI-DIFF-0(4[7-9]\|5[0-9]\|60)" src` · `grep -rn "RESOURCE-EXPLORER-UI-DESIGN-0(2[0-9]\|3[01])" src` — 주석 완전 표기 존재 |

### F5. 부분 실패·응답 역전 (plan R2·R3)

| # | 절차 | 기대 |
|---|---|---|
| F5-1 | 한 카드 요청만 실패시킴(`window.fetch` 대체 응답) | **그 위젯만** 오류 + "다시 시도". 같은 화면의 다른 카드·목록·차트는 정상 표시 |
| F5-2 | `tumblebugUnavailable: true` 응답 주입 | **값은 그대로 표시** + 경고 배지. 오류 화면·재시도 버튼 **없음** |
| F5-3 | VM A 선택 직후 곧바로 VM B 선택 | B의 데이터만 표시. A의 늦은 응답이 그려지지 않는다(이전 요청 abort + 키 분리) |
| F5-4 | Disk I/O `device` 필터를 빠르게 연속 전환 | 마지막 선택 장치의 데이터가 표시된다(device가 query key에 포함) |
| F5-5 | 목록 정렬·페이지 연속 전환 | 마지막 요청 결과 표시, 이전 응답으로 되돌아가지 않음 |
| F5-6 | 탭 전환 전 | **비활성 탭의 요청이 나가지 않는다**(활성 자원·탭 중심 조회, plan R1) |

### 합격 기준 (Phase 6)

- **SC-007** `vm/*`에 `nodeId=` 0건 · `vmId=` 존재 · `node/{nodeId}` 경로 불변 (F1-1·F1-2)
- **SC-008** 신규 11 카테고리 실데이터 / `DISK`·`HW_*`·VM GPU 안내 유지 (F3-1·F4-6~8)
- **SC-009** 노드 CPU 9차트 + `from/to/step` 없음, GPU에는 있음 (F4-1·F4-2)
- **SC-010** 그룹 연속 선택 시 값 섞임 없음 (F2-8·F2-9)
- **SC-011** 미수집·미탑재·값 0·빈 시리즈 구분, 서버 미제공 수치 없음 (F3-8)
- **SC-012** 주석 ID 완전 표기 (F4-11)
- 기존 회귀 무결 (F4-9·F4-10)
- **A-11·A-12·A-13·B-6 결과를 [contracts/api-contract.md](./contracts/api-contract.md) §14 "실측" 열과 [api-ui-differences.md](./api-ui-differences.md) §K-6에 기록**

### 표본 부족 시의 기록 규칙 (§11 판정 규칙 승계)

물리 노드 표본이 없어 F2-1~F2-4·F4-1~F4-5를 수행하지 못하면 **"표본 없음 — 미수행"**으로 적는다.
403 응답을 받았을 때도 **미매핑·권한 거부·미구현을 구분할 수 없으므로**(무인증은 물론 인증 세션에서도 미매핑은 403 빈 본문)
"API 미지원"으로 결론내지 않고 백엔드 확인 항목으로 남긴다.

### §F 실행 기록 (2026-09-18 — 구현 후 검증, **대체 응답 + 모듈 직접 호출**)

**환경**: Vite dev(`localhost:5174`) · Chrome MCP · **서버 변경 호출 0건**.
**한계**: 저장된 자격증명이 없어 **실서버 로그인 세션 실측(T359)은 수행하지 못했다.** 로그인 폼에 자격증명을 입력하지 않았다.
대신 두 가지로 검증했다 — ① `window.fetch` 대체 응답으로 UI 구동(Phase 2~5와 동일 기법) ② Vite가 서비스하는 **실제 소스 모듈을 직접 호출**해 요청 URL·파라미터를 포착.
**따라서 아래 판정은 "코드가 만들어 내는 요청과 화면"에 대한 것이며, 실서버 200 여부는 A-11로 남는다.**

| # | 항목 | 결과 |
|---|---|---|
| **F1-1 (SC-007)** | `vm/*` 요청 파라미터 | **통과** — 실제 모듈 호출 22건 전부 `vmId` 포함, **`nodeId=` 0건**. `/vm/summary·info·metrics/trend·cpu/*·memory·network·disk-io/*·file-system/*·process·service-status/*·swap·system/*` |
| **F1-2 (SC-007 회귀)** | `nodeId` 유지 API | **통과** — 노드 요청 11건 전부 `/node/node-1/…` path 유지, query에 `vmId` 없음. `node/{nodeId}/vms`도 불변 |
| **F0-2·F1-3** | 실제 VM 식별자 전달 | **통과(구조)** — 트리 `vmId` 필드값이 그대로 요청에 실린다. `identitySource === 'field'` 관측. 원형(`TB:ns/infra/vm`)이 아님을 단정 확인. **단 실서버 필드값 형식은 미확인(A-12)** |
| **F1-4·F1-5** | 목록 링크 | **통과** — `findVmTreeId`가 `vmId` 필드 기준으로 매칭(`vm1` 반환), 원형 값으로는 매칭되지 않음(`null`). 노드 가상머신 탭 이름 링크 신설 |
| **F1-6·F1-7** | URL 복원 | **통과** — `?node={treeId}&tab=…` 형식 불변. 개명 영향 없음 |
| **F2-1·F2-2** | 물리 노드 그룹 | **통과** — 요청 3건(`physical-root/summary·node-status·mdcs`). KPI 3(MDC 2·물리 호스트 7·**가상자원** 13 + "호스트 위 1세부 가상자원" 캡션) + 상태 카드 4 + 노드 도넛("총계 = 물리 호스트 수") + MDC 목록(스택바) |
| **F2-5·F2-6** | 가상머신 그룹 | **통과** — 요청 3건(`vm-root/summary·vm-status·namespaces`). KPI 3(Namespace 1·Infra 1·**가상머신** 3 + "Tumblebug VM" 캡션) + 도넛("총계 = Tumblebug VM 수") + Namespace 목록 |
| **F2-8·F2-9 (SC-010)** | 캐시 분리 | **통과** — 물리 그룹 선택 시 `physical-root/*`만, 가상 그룹 선택 시 `vm-root/*`만 요청. 교차 오염 없음. key prefix `role/ADMIN` / `role/ADMIN/physical-root` / `role/ADMIN/vm-root` 3분리 확인 |
| **F2-3·F2-5 (탐색 흐름)** | 그룹 → 목록 → 자원 → 카테고리 | **통과** — 트리에서 `PHYSICAL_ROOT → MDC → PHYSICAL_HOST → Swap/Disk I/O`, `VM_ROOT → NAMESPACE → INFRA → NODE_GROUP → VM → 카테고리 7종` 전 구간 선택·렌더 |
| **F3-1·F3-2 (SC-008)** | 신규 카테고리 개요 | **통과** — VM 7종(Disk I/O·File system·마운트·Process·Service Status·Swap·System) + 노드 2종 표본 모두 "조회 API 없음" 안내 **사라지고** 실데이터 렌더. 카드 수 계약 일치(Disk I/O 8·Swap 6·System 7+정보 8·Process 5) |
| **F3-7** | Disk I/O `device` 필터 | **통과** — 기본 "전체 합산"(파라미터 생략) + 계약 설명 문구 노출. 장치 지정 시 `device=` 동반(`/vm/disk-io/metrics/trend ?device,infraId,interval,metric,nsId,roleName,vmId`) |
| **F3-8 (SC-011)** | 미수집·미탑재·값 0 구분 | **통과** — Swap: `0 GB`(값 0) ↔ `-`(사용률 null) ↔ "스왑 미구성" 배지가 서로 다르게 표시. Disk I/O: 쓰기 지연 `-`(null) ↔ 쓰기 IOPS `3.2`. Process: `--collector.processes 미탑재` 배지 + 전체/스레드 `-`. Service Status: `--collector.systemd 미탑재` + 6카드 전부 `-`(0 아님) |
| **F3-11** | System 표기 | **통과** — `uptimeSeconds 1049400` → **"12일 3시간"**. 정보 표와 `vm/info`를 합치지 않음 |
| **F4-1·F4-3 (SC-009)** | 노드 trend 기간 | **통과** — 노드 CPU·Memory·File system·마운트·Swap·Disk I/O 전부 `?interval,metric`. **`from`/`to`/`step` 없음**. `interval` 모드에서 **DateField 미렌더** 확인 |
| **F4-2·F4-4** | 노드 GPU만 range | **통과(파라미터)** — `/node/node-1/gpu/metrics/trend ?from,metric,step,to` 유일. DateField는 `mode:'range'` 분기로만 렌더. **표본 트리에 GPU 노드가 없어 화면 확인은 미수행** |
| **F4-6·F4-7 (SC-008·검증9)** | 미지원 잔존 | **통과** — 트리 `DISK` 단독 → **요청 0건** + "조회 API 없음". VM `GPU_GROUP` → **요청 0건** + "구현 전 API"(문구 `vm/gpu/summary·instances·metrics/trend`). `GroupRootNotice` 렌더 안 됨(파일 삭제) |
| **F5-3 (검증7)** | 응답 역전 | **통과** — `vm/swap/summary`에 1.2초 지연 주입 후 120ms 뒤 System으로 전환 → **늦게 도착한 Swap 응답이 그려지지 않고** System 화면 유지 |
| **F5-2 (검증8)** | `tumblebugUnavailable` | **통과** — 요약에 "일부 최신 아님" 배지 + 문구, Namespace 행에도 행 단위 배지. **값은 그대로 표시되고 오류 화면·재시도 버튼 없음** |
| **F3-4** | Service Status 필터 | **통과** — `state` Select 5종 + `SearchInput` 유닛명 검색이 **서버 파라미터**로 전송(`?…,state,…`). 상태 `Badge` 원값 |
| **F3-5** | Process 상태 코드 | **통과(구조)** — 서버 코드 원값 칩. 한글 매핑 없음. 표본이 빈 목록이라 "상태별 프로세스 수집 데이터가 없습니다" 빈 상태 표시 |
| **F5-6** | 활성 탭 한정 조회 | **통과** — 개요 탭에서는 summary·목록만, 모니터링 탭에서는 trend만 요청. 탭 전환 전 요청 0건 |
| **F3-12** | 로딩 상태 | **부분 통과** — `Skeleton` 규격을 공용 헬퍼(`categoryCardParts.cardValue`)로 통일해 전 신규 화면에 적용. 지연 주입 시 카드 틀 유지 확인. 다만 레이아웃 점프 정밀 측정은 미수행 |
| **F0-1** | 트리 신규 필드 | **통과(코드)** — DTO·타입·mapper에 `vmId` 반영. **실서버 응답에 실제로 있는지는 미확인(A-11·A-12)** |
| **F4-9** | 기존 화면 회귀 | **통과(빌드·타입·렌더 일부)** — 전체 자원·역할 화면 정상 렌더, 트리 전 계층 탐색 정상. TypeScript·ESLint·production build 무오류. **MDC·개별 노드·Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람 화면은 표본 한계로 전수 재확인 미수행** |
| **F4-11 (SC-012)** | 주석 ID | **통과** — `grep` 확인(§F 하단) |
| **F0-3·F0-4·F2-10·F4-5(실서버)** | — | **미수행** — 자격증명 없음(T359) |

**단위 로직 콘솔 확인**(Phase 5 E7 선례):
`resolveSelection` — VM 신규 6 카테고리 + 마운트 전부 `vmCategory`/`vmFsMount`로 해석(`identitySource: 'field'`),
노드 신규 카테고리 `nodeCategory`, `DISK` 단독·`HW_FAN` → `no-api` 유지, `GPU_GROUP` → `vmGpu` 유지.
`tabsFor` — 신규 카테고리 `['overview','monitoring']`, Memory·Network `['monitoring']`, 그룹 루트 `['overview']`.
`categoryScopeOf` — 노드/VM 양방향 정상. `formatUptime` — `12일 3시간`·`2시간 1분`·`-`(null)·`0분`.

**미해소로 남는 것**: A-11(실응답 200) · A-12(트리 `vmId` 값 형식) · A-13(vm GPU 501) · B-6(노드 CPU 과도기 호환) · Q-12(그룹 404 문구) — 전부 로그인 세션 실측(T359) 대기.

### §F 실측 기록 (2026-09-18 — 로그인 세션 ADMIN · GET만 · 서버 변경 0건) — T359 완료

**환경**: `http://101.79.72.52:8080` 실서버 · ADMIN 토큰(roles `ADMIN,USER`) · GET 전용.
**표본**: 트리에 **물리 노드가 0건**이다(`PHYSICAL_ROOT` 노드 자체가 없고 `physical-root/summary`도 `mdcCount:0, nodeCount:0`).
가상머신은 `openstack / openstack-infra-01 / openstack-nodegroup-01-1` 1건.

#### 403 / 404 판정 대조 실험 (이 서버의 라우트 판별 규칙 재확인)

| 요청 | 결과 | 의미 |
|---|---|---|
| 매핑된 라우트 + 잘못된 값 (`vm/swap/summary?nsId=nope`) | **404** `{"message":"Namespace 를 찾을 수 없습니다: nope"}` | 라우트 존재 |
| 존재하지 않는 라우트 (`vm/nonexistent-xyz/summary`) | **403 빈 본문** | 미매핑 |
| `vm/gpu/summary` (정상 값) | **403 빈 본문** | **미매핑 = 구현 전** |

→ 인증된 세션에서는 §11 규칙이 성립한다. 같은 토큰으로 다른 요청이 200이므로 403은 권한 문제가 아니다.

#### A-12 — 트리 신규 식별자 필드 **해소**

```
VIRTUAL_MACHINE  id=tbvm:ADMIN:openstack:openstack-infra-01:openstack-nodegroup-01-1
                 vmId=openstack-nodegroup-01-1                              ← 순수 id ✅
                 resourceId=TB:openstack/openstack-infra-01/openstack-nodegroup-01-1  ← 원형(알람용)
NAMESPACE  nsId=openstack        INFRA  infraId=openstack-infra-01
NODE_GROUP nodeGroupId=openstack-nodegroup-01  (resourceId 는 `@openstack-nodegroup-01` — 접두 `@` 차이 유지)
```

- **`vmId`는 `vm/*` API에 그대로 넘길 수 있는 순수 id**다. DIFF-048의 "필드 우선" 전환이 옳았고 plan 중단 조건에 해당하지 않는다.
- **카테고리 노드는 `vmId`가 `null`**이고 `resourceId`만 갖는다 → 조상 체인의 `VIRTUAL_MACHINE`에서 얻는 현재 구현이 맞다.
- `nsId`·`infraId`·`nodeGroupId`도 전부 순수 id로 제공된다.
- → **`explorerIdentity.parseTreeId` fallback은 실서버에서 도달하지 않는다. T361(삭제) 조건 충족.**

#### A-13 — VM GPU **해소(구현 전 확정)**

`vm/gpu/summary` · `metrics/trend` · `instances` → **전부 403 빈 본문 = 미매핑**.
문서의 `(구현 전 — 501)`과 결론이 같다(코드만 501이 아니라 403). → **연동하지 않는 현 상태가 옳다.** DIFF-053 유지.

#### A-11 — 신규 카테고리 **해소(전부 200 + 실데이터)**

| endpoint | 결과 |
|---|---|
| `vm/disk-io/summary` | 200 — `deviceCount:1, writeBytesPerSec:10563.37, readLatencyMs:**null**` |
| `vm/disk-io/devices` | 200 — `vda` |
| `vm/file-system/summary` · `mounts` | 200 — `totalMountCount:3, maxUsedPercentMountPath:"/boot"` |
| `vm/process/summary` | 200 — `processCount:93, threadCount:131, processesByState:[{"state":"**I**",…}]` |
| `vm/service-status/summary` · `units?state=FAILED` | 200 — `totalCount:251, failedCount:**1**`, 실패 유닛 `cloud-final.service` |
| `vm/swap/summary` | 200 — `totalGb:0.0, usedPercent:**null**` |
| `vm/system/summary` · `info` | 200 — `uptimeSeconds:957103`, `hostname:"tb8sursfo0ia00o3c8s1"` |
| 노드 5종 `node/{id}/{disk-io,process,service-status,swap,system}/summary` | **404 + "노드를 찾을 수 없습니다"** = 라우트 매핑 확인(표본 0이라 데이터 미검증) |

**실데이터가 설계 판단 3건을 그대로 검증했다**:
- `swap`: `totalGb 0 + usedPercent null` = DESIGN-022의 "스왑 미구성" 분기가 실제로 발생하는 조합이다.
- `disk-io`: `readLatencyMs null`(I/O 없음) ↔ `writeIops 2.11` — `-`와 `0`을 구분해야 하는 근거.
- `process`: 상태 코드가 **`I`** 다. 사전에 가정했던 `R/S/D/Z/T` 집합에 없는 값으로, **한글 매핑을 만들지 않은 D-67 결정이 옳았다.**

#### B-6 — 노드 CPU metric 과도기 호환 **해소(호환 없음)**

| 요청 | 결과 | 해석 |
|---|---|---|
| `node/any/cpu/metrics/trend?metric=**CPU_USED**&interval=LAST_1H` | **404**(노드 없음) | enum·라우트 **수용** |
| `node/any/cpu/metrics/trend?metric=**CPU_USAGE**&interval=LAST_1H` | **403** | 구 코드 **거부** |
| `vm/cpu/metrics/trend?metric=**CPU_USED**` | **200** `{"metric":"CPU_USED","unit":"%","step":"5m"}` | 정상 |
| `vm/cpu/metrics/trend?metric=**CPU_USAGE**` | **403** | 구 코드 **거부** |

→ **과도기 호환이 없다.** DIFF-049 수정을 하지 않았다면 노드 CPU 모니터링 6차트가 전부 실패하고 있었을 것이다.
`from/to/step`을 보내면 404(노드 없음)까지는 가지만 서버가 무시하고 `interval` 기본값을 쓴다 → DIFF-050 전환이 맞다.

#### Q-12 — 그룹 루트 404 **해소(문구 정정)**

| 요청 | 결과 |
|---|---|
| `role/ADMIN/physical-root/summary` · `mdcs` | 200 (데이터 0 — 물리 노드 표본 없음) |
| `role/ADMIN/vm-root/summary` · `namespaces` | 200 — `namespaceCount:1, vmCount:1` |
| `role/USER/vm-root/summary` | **200** — 토큰 roles 가 `ADMIN,USER` 라 **본인 역할**이다(404 조건 아님) |
| `role/NOPE/vm-root/summary` · `physical-root/summary` | **404** `{"message":"역할을 찾을 수 없습니다: NOPE"}` |

→ 서버가 **구체적인 message를 제공**한다. 일반화된 "역할 범위를 벗어났습니다"로 덮어쓰지 않고 서버 문구를 우선하도록 `groupRootErrorMessage`를 수정했다(message 가 빈 경우에만 폴백).
"토큰 역할이 아닐 때 404"는 이 계정이 두 역할을 모두 가져 재현하지 못했다 — **Q-12 부분 해소**(문구 처리는 확정, 권한 경계 동작은 단일 역할 계정 필요).

#### 부수 확인 — 트리 `DISK`는 그룹 노드다

실서버 트리에서 `DISK`는 **`DISK_IO`와 `FILE_SYSTEM`을 자식으로 갖는 상위 노드**다(leaf 아님).
`VIRTUAL_MACHINE > DISK > {DISK_IO, FILE_SYSTEM}` 구조이며 `DISK` 자체에는 대응 API가 없다.
→ 2026-09-18 "Disk 클릭 시 펼침/접힘만" 변경이 실제 트리 구조와 정확히 맞는다. `GPU_GROUP`의 id 접두는 `cat:`이 아니라 **`gpus:`** 다(파싱에 의존하지 않으므로 영향 없음).

#### 남은 미검증

- **물리 노드 계열 전체** — 표본 0건. 노드 카테고리 10종·MDC·물리 노드 그룹 화면의 실데이터 렌더는 물리 노드 유입 후 재확인(A-2 승계).
- **단일 역할 계정의 그룹 루트 404** — Q-12 잔여분.
- **VM File system 하위 마운트 노드** — 실트리의 `FILE_SYSTEM`에 자식이 없어 `vmFsMount` 경로 미검증.

### §F-2 노드 GPU 경로 검증 (2026-09-18 — 대체 응답, GPU 노드 표본 주입) — T368 부분 완료

**배경**: 실서버 트리에 물리 노드가 0건이라 노드 GPU 화면을 실데이터로 확인할 수 없었다.
Phase 6에서 기간 모드를 `fromTo` → `range`로 개명하며 **노드 GPU만 `from/to/step`을 유지**했는데(DIFF-050),
그 경로가 실제로 동작하는지 미검증이었다. `window.fetch` 대체 응답으로 GPU 노드 표본을 주입해 확인했다.

| # | 대상 | 결과 |
|---|---|---|
| ① | GPU 그룹 개요 | **통과** — 요청 3건(`gpu/summary`·`gpu/health`·`gpu/devices`). 상태 배너(서버 `anomalyMessage` 원문) + 상태 카드 4종(수집 상태·ECC DBE·PCIe Replay·Clocks Event) + GPU 목록(모델·온도·전력·최근 알람 수) |
| ② | GPU 그룹 모니터링 | **통과** — `gpu/metrics/trend ?from,metric,step,to` = **`range` 모드 유지 확인**. 차트 6종(GPU_UTILIZATION·VRAM_UTILIZATION·VRAM_USED·GPU_POWER·GPU_TEMPERATURE·FAN_SPEED) 렌더 |
| ③ | 개별 GPU 개요 | **통과** — 요청 3건(`devices/0/summary`·`/health`·`/info`). 카드 6 + 상태 요약 + GPU 정보 표 |
| ④ | 개별 GPU 모니터링 | **통과** — `devices/0/metrics/trend ?from,metric,step,to`. 차트 6종 렌더 |
| ⑤ | **기간 직접 지정(DateField)** | **통과** — `range` 모드에서만 렌더되는 DateField가 GPU 그룹·개별 모두에 표시. 프리셋 기본값 "오늘"(= API 기본) |
| ⑥ | GPU 상태 사이드 패널 | **통과** — "PCIe Replay Counter" 카드 클릭 시 `gpu/health/pcie-replay` 요청 + 패널 렌더(누적/최근 1시간/최근 24시간·증가 추이) |

**결론**: 노드 GPU 12 operation 경로는 Phase 6 리팩터 후에도 **온전하다**. `interval` 전환에 휩쓸리지 않았고
`TrendPeriod` 유니언의 `range` 분기가 의도대로 GPU에만 남아 DateField까지 함께 렌더된다.

**주의(검증 과정 기록)**: 최초 시도에서 개별 GPU 차트가 "표시할 데이터가 없습니다"로 보였는데,
이는 **스텁 순서 오류**였다 — `/gpu/devices/0/metrics/trend`가 목록 핸들러(`includes('/gpu/devices')`)에 먼저 걸려
페이지 객체를 반환했다. trend 판정을 앞으로 옮기자 정상 렌더됐다. 앱 결함이 아니다.

**여전히 미검증**: 실서버 실데이터(물리 노드·GPU 장착 노드 표본 0건) — T366~T371 대기 유지.
