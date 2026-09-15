# API ↔ UI 차이 대응표: GPU 대시보드 (003-gpu-dashboard Phase 2)

**작성**: 2026-09-15 | **Figma**: 488:78069 (Section 8 — 프레임 1:14127 · 1:19119 · 1:20450 + 신규 386:75572, research R-007a) | **계약**: [contracts/api-contract.md](./contracts/api-contract.md) | **근거**: [research.md](./research.md) R-007~R-009

차이 ID: `GPU-DASHBOARD-API-UI-DIFF-001`부터 부여한다. 구현 단계에서 mapper·query·UI의 실제 처리 코드에 **동일 ID를 주석으로** 남긴다.

원칙: 계약은 Swagger를 기준으로 하고, 개발자 설명과 충돌하면 "확인 필요"로 남긴다. API가 지원하는 범위에서만 UI를 조정하며, **UI에 맞추려고 API 필드나 데이터를 만들어내지 않는다.** API가 없는 기능은 정상 동작하는 Mock으로 남기지 않는다(비활성·미표시·확인 요청으로 처리).

**실측 상태**: 미실측(인증 세션 미확보 — research R-009). "확인 필요"로 표시된 항목은 실측·백엔드 확인 전까지 구현을 확정하지 않는다.

---

## A. 데이터 소스 · 요청

| ID | Figma 요구사항 / 기존 FR | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| GPU-DASHBOARD-API-UI-DIFF-001 | FR-014 mock 공급 계층 `(filter, thresholds) => ViewModel` 동기 함수, FR-015 조건 변경 시 갱신 | 조회 11종(§1). 최초 로딩용 **통합 endpoint** `GET /dashboards/gpu`가 요약·분포 2·Top 4·임계치를 한 번에 준다 | 통합 endpoint로 최초·필터 변경 조회, 통합에 없는 Top5 ⑤⑥은 `rankings/gpus` 2회, 시계열은 카드 차트 전환 시 `trends/*` 지연 조회. `fixtures.ts`·`getGpuDashboardData.ts`·`getFilterOptions.ts`는 삭제하고 `api/*` + TanStack Query 훅으로 대체. **API 실패 시 fixture fallback 없음** | 통합 endpoint의 Swagger 설명 "대시보드 최초 로딩에 필요한 데이터를 통합 조회". 요청 수 최소화(3건)와 프로젝트 규칙(서버 상태 = TanStack Query) | `model/*`(삭제), `hooks/useGpuDashboardData.ts`(교체), 신규 `api/gpuDashboardApi.ts`·`gpuDashboardMapper.ts`·`gpuDashboardQueries.ts`, `pages/dashboard/GpuDashboardPage.tsx` |
| GPU-DASHBOARD-API-UI-DIFF-002 | FR-004 가상머신·유형 다중 선택 | `role`·`deploymentId`·`vmId`·`gpuTypes`가 **`string[]` query 파라미터**. 직렬화 방식 미서술 | 다중 값은 배열로 전달한다. 공통 client `QueryParams`가 배열을 받지 못하므로 **`string[]` 허용 + `URLSearchParams.append` 확장**을 023 공통 계층에 최소 추가(반복 키). 서버가 콤마만 받으면 join으로 전환 | 계약 타입이 array. Spring 기본 바인딩은 반복 키·콤마 모두 허용하지만 문면 근거가 없어 **확인 필요 A-2** | `src/shared/api/types.ts`·`httpClient.ts buildUrl`(공통 — 영향 범위 주의), `api/gpuDashboardApi.ts` |
| GPU-DASHBOARD-API-UI-DIFF-003 | FR-003 역할·배포영역·기간은 **단일** 선택 | `role`·`deploymentId`는 다중(array) | UI는 Figma대로 단일 선택을 유지하고 배열 원소 1개로 전달 | Figma 트리거가 단일값 표기, 다중으로 넓히는 것은 디자인 변경이라 하지 않음 | `DashboardFilterBar.tsx`, `api/gpuDashboardApi.ts` |
| GPU-DASHBOARD-API-UI-DIFF-004 | FR-003 배포영역 드롭다운(표시명) | `filter-options.deploymentIds: string[]` — **ID만**, 표시명 없음 | 옵션 라벨 = ID 문자열 그대로. 임의 표시명을 만들지 않는다 | 계약에 이름 필드 없음 | `api/gpuDashboardMapper.ts`(옵션 매핑) |
| GPU-DASHBOARD-API-UI-DIFF-005 | FR-004 유형 = PassThrough·MIG·vGPU(체크박스, "전체 유형") | 필터 파라미터는 `gpuTypes[]`, 옵션은 `gpuTypes[]`와 `allocationTypes[]` **둘 다** 존재, 순위 항목은 `gpuType`·`allocationType` 둘 다 보유. `allocationTypes`에 대응하는 **필터 파라미터는 없음** | **확정(Clarify 2026-09-15)**: 유형 필터 옵션은 `filter-options.gpuTypes`를 그대로 쓰고 `gpuTypes[]`로 전송, 라벨은 서버 값. Badge는 `allocationType`. 두 축의 실제 값 집합은 실측 후 기록(A-1) | 두 축의 의미가 Swagger 문면에 없음 — 추측 금지 | `DashboardFilterBar.tsx`, `TypeChip.tsx`, `DistributionSection.tsx` |
| GPU-DASHBOARD-API-UI-DIFF-006 | FR-003 기간 드롭다운(프리셋 1h·6h·24h·7d — mock 정의), FR-016 미선택 = 전체 | `from`/`to` ISO date-time. 통합·요약·분포·순위는 optional, **추이(trends)는 required** | 프리셋을 요청 시점 기준 `[now - preset, now]`로 변환해 전송. **확정(Clarify 2026-09-15)**: 기간은 **"최근 1시간" 프리셋이 선택된 상태로 시작**하여 요약·분포·순위·시계열이 같은 구간을 쓴다(trends 필수 파라미터 충족). 다른 4개 필터는 미선택 시작(FR-016 유지) | 계약 required 차이. Figma 차트 축(12:09~12:13)은 예시라 기간 근거가 아님 | `model/period.ts`(신규, 프리셋→from/to), `hooks/*`, `TopRankCard.tsx` |

## B. 요약 카드 · 임계값

| ID | Figma 요구사항 / 기존 FR | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| GPU-DASHBOARD-API-UI-DIFF-007 | FR-006 카드1 "활성 GPU 수" 보조 "GPU Util > 10%", FR-007 카드1 임계값 설정 아이콘, 1:22994 "활성 GPU 기준" 팝업 | `summary.allocatedGpuCount`(**할당** GPU 수). 임계치 API에 활성(active) 기준 **없음**(idle·high 2종만) | 카드1 제목을 **"할당 GPU 수"**, 보조 문구를 임계값 파생이 아닌 고정 설명(또는 미표시)으로 바꾸고 **설정 아이콘·"활성 GPU 기준" 팝업을 제거**한다. 활성 개념을 클라이언트에서 계산해 만들지 않는다(개별 GPU 사용률 목록 API 없음) | Swagger 요약 설명 "할당·유휴·고활용 GPU". 활성 임계치가 계약에 없어 팝업을 두면 동작하지 않는 Mock이 된다 | `SummaryCardRow.tsx`, `SummaryCard.tsx`, `ThresholdPopup` 호출부. **디자인 확인 요청**(카드 제목·보조 문구) |
| GPU-DASHBOARD-API-UI-DIFF-008 | FR-008 임계값 팝업 적용 → 카드 집계·규칙 문구 갱신, Assumptions "세션 내 유지, 서버 저장 범위 밖" | `GET/PUT /thresholds` — `idleGpuUtilization`·`highGpuUtilization`·`highVramUtilization`(%) **서버 저장**. 집계(idle/high 카운트)는 서버가 임계치로 계산 | 임계값은 **서버 값**을 초기값으로 표시하고 적용 시 `PUT`(3필드 전체 전송) → 성공 시 통합/요약 재조회. 취소는 draft 폐기. 025 공통 Mutation 토스트(`updated('임계값')`) 1회. 유휴 팝업 = idle 1슬라이더, 고활용 팝업 = high 2슬라이더. **Clarify 2026-09-15**: 사용자 구분 파라미터가 없어 공용 정책으로 취급 — 확인 다이얼로그 없이 바로 저장하고 팝업 안에 "이 설정은 모든 사용자에게 공통 적용됩니다" 안내 1줄 표시 | 계약이 영속 저장·서버 집계. 클라이언트 재집계는 개별 GPU 데이터가 없어 불가 | `hooks/useGpuThresholdMutation.ts`(신규), `ThresholdPopup.tsx`, `SummaryCardRow.tsx`, spec Assumptions 개정 |
| GPU-DASHBOARD-API-UI-DIFF-009 | FR-006 카드4 "사용량/전체 GB", 카드5 "Peak VRAM GB" | `vramUsedMb`·`vramTotalMb`·`peakVramMb` — **MB** | 표시 시 MB → GB 변환(`/1024`, 소수 1자리). 서버 값을 바꾸지 않고 표시 단위만 변환. 1000 vs 1024 판정은 백엔드 확인 필요(A-5)이며 잠정 1024 | Figma 단위 GB, 계약 단위 MB | `api/gpuDashboardMapper.ts`, `SummaryCardRow.tsx` |
| GPU-DASHBOARD-API-UI-DIFF-010 | FR-006 카드5 보조 "대상 VM"(Figma "VM 01") | `summary.peakVramMb`만 제공, 대상 VM 필드 **없음** | 카드5 보조 표기를 **표시하지 않는다**. 대안(`rankings/gpus?metric=PEAK_VRAM` 1위의 `vmId`를 VM 이름으로 변환)은 요약 Peak와 동일 집계인지 근거가 없어 채택하지 않음 — 확인 필요(Q-6) | 계약에 필드 없음, 다른 API로 유추하면 데이터 생성에 해당 | `SummaryCardRow.tsx` |

## C. 분포 차트

| ID | Figma 요구사항 / 기존 FR | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| GPU-DASHBOARD-API-UI-DIFF-011 | FR-010·US5 VM 툴팁 "GPU: 4개 (PassThrough 3 / MIG 1)" | `GpuDistributionResponse.gpuCount`만 있고 유형별 개수 없음 | 툴팁은 "GPU: N개"까지만 표시, 괄호 세부는 제거 | 계약에 유형별 개수 없음 | `DistributionSection.tsx` 툴팁 formatter, `types/dashboard.ts`(`gpuCountByType` 삭제) |
| GPU-DASHBOARD-API-UI-DIFF-012 | FR-009 카드2 "GPU 할당 단위 기준 분포" — 개별 GPU 포인트, 계열 PassThrough·MIG·vGPU, US5 툴팁 "gpu 01 (MIG) / 가상머신: vm01" | `distributions/types` = **GPU 유형별 집계**(항목당 `gpuCount`). 개별 GPU 단위 사용률 목록 endpoint **없음** | 카드2는 **유형별 집계 분포**로 재정의: 점 1개 = 유형 1개(id/name), 색 = 유형, 툴팁 = 유형명·GPU N개·GPU/VRAM Util. 개별 GPU 포인트·소속 VM 툴팁은 제거. 카드 제목·범례는 유형 이름을 서버 값으로. **확인 필요(Q-4)**: 개별 GPU 단위 분포 API 제공 계획 | 개별 단위 데이터를 만들어낼 수 없음. Top N 순위로 산점도를 대신 채우면 "전체 분포"가 아니라 거짓 표현 | `DistributionSection.tsx`, `types/dashboard.ts`(`GpuDistributionPoint` 재정의), **디자인 확인 요청** |

## D. Top5 카드

| ID | Figma 요구사항 / 기존 FR | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| GPU-DASHBOARD-API-UI-DIFF-013 | FR-011 Top5 6장(vm 2 · gpu 4), FR-012 값 단위 %/GB | `metric` enum 4종 × vm/gpu. 통합 응답에 ①②③④, ⑤ VRAM_USED·⑥ PEAK_VRAM은 `rankings/gpus` 별도. `unit`은 **서버 문자열** | 카드 ↔ metric 매핑을 고정(①vm GPU_UTILIZATION ②vm VRAM_UTILIZATION ③gpu GPU_UTILIZATION ④gpu VRAM_UTILIZATION ⑤gpu VRAM_USED ⑥gpu PEAK_VRAM). 단위는 UI 고정값이 아니라 **서버 `unit`을 표시**. `limit=5` | 계약 enum·통합 응답 필드 구성 | `api/gpuDashboardQueries.ts`(카드→metric), `TopRankList.tsx` |
| GPU-DASHBOARD-API-UI-DIFF-014 | FR-012 메타 "역할: … | 배포영역: … | 가상머신: vm1"(이름) | `projectName`·`credentialName`·`vmId`(**ID**) | 역할 ← `projectName`, 배포영역 ← `credentialName`, 가상머신 ← `vmId`를 `filter-options.vms`로 **이름 조회**, 매핑 실패 시 ID 그대로 표시(값 생성 없음) | Figma 예시 값(projectA/credentialA)이 계약 필드명과 대응. VM 이름은 옵션 API에 존재하므로 조회는 데이터 생성이 아님 | `api/gpuDashboardMapper.ts`, `TopRankList.tsx` |
| GPU-DASHBOARD-API-UI-DIFF-015 | US2-AS3 GPU 단위 카드 항목 옆 유형 Badge(PassThrough/MIG/vGPU) | 순위 항목에 `gpuType`·`allocationType` 두 필드 | Badge에는 **`allocationType`** 을 쓴다(잠정 — Figma 3종이 할당 유형 명칭). 값이 없으면 Badge 미표시. 색 매핑은 서버 값 기반, 미지 값은 기본색 | Figma 명칭과 필드명 일치. 단 A-1과 연동해 확인 필요 | `TypeChip.tsx`, `TopRankList.tsx` |
| GPU-DASHBOARD-API-UI-DIFF-016 | US2 차트 보기(시간축 라인 + 범례), mock은 순위 항목명으로 시계열 생성 | `trends/{vms\|gpus}` — `metric`·`limit`·**`from`·`to` 필수**, `dataPoints[{timestamp(초), value}]` | 차트 보기 전환 시 해당 카드만 `trends` 조회(지연). X축은 timestamp(초)→로컬 `HH:mm`. 계열·범례는 **trends 응답의 name**(순위 항목과 일치 보장이 없음). from/to는 DIFF-006 규칙 | 계약 필수 파라미터·응답 구조 | `hooks/useGpuTrendsQuery.ts`(신규), `TopRankChart.tsx`, `TopRankCard.tsx` |
| GPU-DASHBOARD-API-UI-DIFF-017 | FR-013 "미수집" 패딩 행, fixture `collected` 플래그 | 서버는 상위 N만 반환(수집 여부 필드 없음) | **Clarify 2026-09-15**: 5개 미만이면 남는 자리는 **"-" 표기의 빈 행**으로 유지(대상이 그만큼만 존재 — 미수집 아님). "미수집" 라벨은 항목이 있으나 `value`가 null인 행에만. 0은 0으로 표시 | 계약에 필드 없음, 기존 빈 상태 표현 유지 | `TopRankList.tsx`(변경 없음) |

## E. 갱신 · 상태 · 알림

| ID | Figma 요구사항 / 기존 FR | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| GPU-DASHBOARD-API-UI-DIFF-018 | FR-005 자동 갱신 토글(기본 켜짐) + 새로고침, Assumptions "주기는 API 연동 시 정의" | 자동 갱신 관련 파라미터·주기 서술 **없음** | 수동 새로고침 = 활성 쿼리 전체 `refetch`. **확정(Clarify 2026-09-15)**: 자동 갱신 **60초**, 기본 켜짐. 토글 ON일 때만 `refetchInterval: 60000`, `refetchIntervalInBackground: false`(hidden 탭 미요청). 차트 보기 중인 시계열도 같은 주기로 갱신 | 주기 근거 없음(Figma·API·개발자 안내 모두 침묵) | `DashboardFilterBar.tsx`, `hooks/*`(`refetchInterval` 조건부) |
| GPU-DASHBOARD-API-UI-DIFF-019 | Assumptions "로딩/오류 UI 없음(Figma 미정의)", Edge "미수집·빈 차트만" | 실서버 조회는 로딩·실패가 발생 | 로딩: innogrid `Skeleton`(카드 값 영역)·차트 영역 빈 축 유지. 오류: 섹션 단위 문구 + 새로고침 유도, 이전 데이터를 정상처럼 남기지 않음. 조회 성공·실패 토스트 없음(공통 인증 토스트와 중복 금지). **디자인 확인 요청** | Figma 미정의 상태를 임의 디자인하지 않되 실패 은폐 금지(프로젝트 오류 처리 규칙) | 카드·섹션 컴포넌트, `api/gpuDashboardQueries.ts`(오류 분류) |
| GPU-DASHBOARD-API-UI-DIFF-020 | — | `GpuDashboardResponse.dataSource: string`(의미·값 집합 미기재) | 화면에 표시하지 않고 도메인 모델에도 넣지 않는다(A-6 해소 후 재검토) | 근거 없는 표시 금지 | `api/gpuDashboardApi.ts`(DTO 선언만) |
| GPU-DASHBOARD-API-UI-DIFF-021 | FR-003 옵션은 mock 상수 | `filter-options` 1 endpoint | 진입 시 1회 조회(staleTime 5분), 새로고침 시 재조회. 옵션 조회 실패 시 드롭다운 비활성 + 오류 문구(선택지를 만들어내지 않음) | 계약 | `hooks/useGpuFilterOptionsQuery.ts`(신규), `DashboardFilterBar.tsx` |

---

## 확인 필요 (질문 — 근거 없이 확정하지 않음)

| ID | 질문 | 잠정 처리 | 확인 대상 |
|----|------|-----------|-----------|
| ~~Q-1~~ | 유형 필터 파라미터 — **해소(Clarify 2026-09-15)**: `gpuTypes` 옵션 그대로 전송 | — | 값 집합은 실측(A-1) |
| ~~Q-2~~ | 기간 기본 구간 — **해소**: "최근 1시간" 선택 상태로 시작 | — | 서버 기본 구간(A-4)은 참고용 확인 |
| ~~Q-3~~ | 자동 갱신 주기 — **해소**: 60초, 기본 켜짐 | — | — |
| Q-4 | 개별 GPU 할당 단위 분포(산점도) API 제공 계획이 있는가? 없으면 카드2를 유형별 집계로 확정해도 되는가? | 유형별 집계로 구현 | 백엔드 + 디자인 |
| ~~Q-5~~ | 배열 파라미터는 반복 키(`role=a&role=b`)와 콤마 중 무엇을 받는가? | **해소(2026-09-15 실측)**: 둘 다 200 → 반복 키 채택 | 실측 |
| Q-6 | 요약 Peak VRAM의 대상 VM을 표시할 근거(필드 추가 또는 `rankings PEAK_VRAM` 1위와 동일 집계 보장)가 있는가? | 보조 표기 미표시 | 백엔드 |
| Q-7 | 요약 카드1 "할당 GPU 수"로 명칭·보조 문구 변경, 카드2 유형별 집계 분포, 로딩·오류 표현 | DIFF-007·012·019대로 구현 | 디자인 |

## 실측 결과 (2026-09-15, T032 — GET만)

contracts/api-contract.md §7 참조. 요약: 서버에 GPU 데이터가 없어(옵션 전부 `[]`, summary 전부 `0`, Top·분포 `[]`) **값 집합·null 분포·`unit`은 미확인**. 확정: 배열 = 반복 키(DIFF-002), `from/to` = UTC `Z`(DIFF-006), `dataSource = "THANOS"`(미표시). **요청 검증 실패(미지 metric·from/to 누락)는 403 빈 body** — 권한 오류와 구분 불가하므로 요청은 항상 계약대로 구성한다(B-9).

## 구현 반영 확인 (2026-09-15, /speckit-implement)

- DIFF-001~022 전부 코드 주석으로 반영(`grep -rn "GPU-DASHBOARD-API-UI-DIFF" src` 25파일). 매트릭스(query contract §10) 파일 전부 포함 + `hooks/useWidgetQuery.ts`·`components/WidgetStateNotice.tsx`·`model/widgetStatus.ts`·`components/FilterDropdown.tsx` 추가.
- DIFF-019 구현 보정: 새로고침·자동 갱신이 key(range)를 바꾸므로 실패 시 TanStack 새 key에 데이터가 없다 → `useWidgetQuery`가 마지막 성공 데이터·시각을 보관해 "이전 값 유지 + 마지막 갱신 HH:mm · 갱신 실패" 배지를 만든다(브라우저 검증 B14).
- Q-5 해소(반복 키). Q-4·Q-6·Q-7, B-1~B-8은 **미확정 유지**. 신규 **B-9**: 요청 검증 실패의 403 빈 body(400 + message 가능 여부).

## F. 상태 구분 (Clarify 2026-09-15 추가)

| ID | Figma 요구사항 / 기존 FR | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| GPU-DASHBOARD-API-UI-DIFF-022 | Edge Cases "미수집·빈 차트만 빈 상태", FR-013 미수집 패딩, mock `collected` 플래그 | 응답에 수집 여부 필드 없음. 값은 number 또는 null, 목록은 배열(빈 배열 가능), 오류는 200 외 미선언 | 네 상태를 구분한다 — **유효한 0**: `0` 표시 / **미수집**: 항목 존재·`value === null` → `-`(Top5 행 라벨 "미수집") / **조회 결과 없음**: 빈 배열 → 빈 축·"-" 빈 행·요약 `-` / **API 오류**: 섹션 오류 문구, 이전 값 미유지. Top5 항목 수 < 5는 "조회 결과 없음"의 부분이며 미수집으로 표시하지 않는다 | 사용자 지시("유효한 0, 미수집, 조회 결과 없음, API 오류를 구분"), 계약에 수집 플래그 없음 | mapper(null 보존), `TopRankList.tsx`, `SummaryCardRow.tsx`, `DistributionSection.tsx`, 오류 분류 |

**Clarify 2026-09-15 반영 요약**: Q-1(유형=gpuTypes 그대로), Q-2(기간 기본 "최근 1시간" 선택 시작), Q-3(60초, 기본 켜짐), Q-11(공용 정책 — 바로 저장 + 안내 문구), Top5 5개 미만 = "-" 빈 행. 백엔드 확인 목록 B-1~B-8은 spec.md Clarifications 참조.
