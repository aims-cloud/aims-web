# Query Contract: GPU 대시보드 API 연동 (003-gpu-dashboard Phase 2)

**작성**: 2026-09-15 | 계약: [api-contract.md](./api-contract.md) · 차이·결정: [../api-ui-differences.md](../api-ui-differences.md) · 판단 근거: [../research.md](../research.md) R-007~R-010

조회 계층(API 함수 · DTO/모델/변환 분리 · query key · 훅 · 필터→요청 변환 · 새로고침·자동 갱신 · 표시 상태 · 임계값 mutation · 오류·토스트 · DIFF 주석 위치)의 계약이다. **실측 미수행 항목**(api-contract §8)은 구현 착수 시 실측 후 이 문서를 먼저 갱신한다.

---

## §1. 계층 분리

```
api/gpuDashboardApi.ts      DTO(서버 키 그대로) + fetch 함수 9종 + PUT 1종 — apiClient만 사용
api/gpuDashboardMapper.ts   DTO → 화면 모델 (null 보존, 단위 변환 없음)
model/gpuDashboardFormat.ts 표시 변환 공통 계층 — MB→GB, 반올림, Unix초→HH:mm, %, '-' 규칙
api/gpuDashboardQueries.ts  query key factory, 필터 정규화, 기간 계산, retry·오류 분류·메시지
hooks/useGpuDashboardQueries.ts  조회 훅(통합·추가 순위·시계열·옵션·임계치)
hooks/useGpuThresholdMutation.ts PUT 임계치 mutation(공통 토스트)
```

- 화면 컴포넌트는 화면 모델만 안다(DTO 노출 금지). 변환·반올림은 `gpuDashboardFormat.ts`에서만 한다(표시 컴포넌트에 산술 금지).
- 삭제: `model/fixtures.ts`, `model/getGpuDashboardData.ts`, `model/getFilterOptions.ts`. fixture fallback 없음(DIFF-001).

## §2. API 함수 (`api/gpuDashboardApi.ts`)

| 함수 | 요청 | 비고 |
|---|---|---|
| `fetchDashboard(params, signal)` | `GET /api/v1/dashboards/gpu` + 공통 필터 + `from/to` | 통합(요약·분포 2·Top ①~④·임계치·dataSource) |
| `fetchGpuRankings(metric, params, signal)` | `GET /dashboards/gpu/rankings/gpus?metric&limit=5` + 필터 | ⑤ `VRAM_USED` · ⑥ `PEAK_VRAM` |
| `fetchVmTrends(metric, params, signal)` / `fetchGpuTrends(...)` | `GET /dashboards/gpu/trends/{vms\|gpus}?metric&limit=5&from&to` + 필터 | `from/to` 필수 |
| `fetchFilterOptions(signal)` | `GET /dashboards/gpu/filter-options` | |
| `fetchThresholds(signal)` | `GET /dashboards/gpu/thresholds` | |
| `updateThresholds(body)` | `PUT /dashboards/gpu/thresholds` body 3필드 전체 | 유일한 변경 API |

- **사용하지 않는 endpoint**: `/summary`, `/distributions/vms`, `/distributions/types`, `/rankings/vms`(통합 응답이 대체). 계약에 있어도 요청 수를 늘리므로 호출하지 않는다 — 통합 응답 필드가 비어 오는 경우만 실측 후 재검토.
- **배열 파라미터(DIFF-002)**: 공통 `QueryParams` 값 타입에 `readonly string[]`을 추가하고 `buildUrl`이 배열은 `append`로 반복 키(`?role=a&role=b`)를 만든다(빈 배열은 생략). 실측 2026-09-15: 반복 키·콤마 모두 200(데이터 없음) → **반복 키로 확정**(구현 `httpClient.buildUrl` append). 공통 계층 변경은 이 확장 하나로 한정한다.

## §3. 필터 정규화와 요청 파라미터 (`api/gpuDashboardQueries.ts`)

```ts
interface AppliedFilter {            // query key와 요청에 쓰는 정규형
  role: string | null
  deploymentId: string | null
  vmIds: readonly string[]           // 정렬(localeCompare)·중복 제거
  gpuTypes: readonly string[]        // 정렬·중복 제거
  period: PeriodPreset               // '1h' | '6h' | '24h' | '7d' — 기본 '1h'
}
interface AppliedRange { from: string; to: string }   // ISO 8601(UTC, `Z`), 새로고침 시점에 1회 계산
```

| 규칙 | 내용 |
|---|---|
| 정규화 | URL 상태(`role,zone,vms,types,period`) → `AppliedFilter`. 다중 선택은 **정렬 + 중복 제거** → 선택 순서만 달라도 key가 같아 재조회하지 않는다 |
| 기간 | `period`는 항상 값이 있다(기본 `1h`, Clarify). `AppliedRange`는 **새로고침 시점(진입·필터 변경·수동·자동 갱신)에 1회** 계산해 상태로 고정하고 모든 위젯이 같은 `from/to`를 공유한다. 렌더마다 `Date.now()`를 부르지 않는다 |
| 시간대 | `Date.prototype.toISOString()`(UTC `Z`). 실측 2026-09-15: `Z`·`+00:00` 모두 200 → `Z` 확정(A-3) |
| 생략 | `role/deploymentId`가 null, 배열이 빈 값이면 파라미터 생략(서버 전체 범위) |
| 클라이언트 필터링 | 없음. 응답을 클라이언트에서 다시 걸러내지 않는다 |
| 종속 | 필터 간 종속 없음(옵션이 flat 목록) — 어느 필터를 바꿔도 다른 필터 값을 초기화하지 않는다 |

## §4. Query Key

```ts
gpuDashboardKeys = {
  all: ['gpu-dashboard'],
  filterOptions: () => ['gpu-dashboard', 'filter-options'],
  thresholds: () => ['gpu-dashboard', 'thresholds'],
  dashboard: (f: AppliedFilter, r: AppliedRange) => ['gpu-dashboard', 'dashboard', f, r],
  gpuRanking: (metric, f, r) => ['gpu-dashboard', 'ranking', 'gpus', metric, f, r],
  trends: (scope: 'vms'|'gpus', metric, f, r) => ['gpu-dashboard', 'trends', scope, metric, f, r],
}
```

- `f`는 정규형(§3)이라 순서 무관. `r`이 key에 들어가므로 새로고침(새 `to`)마다 새 key → **이전 응답이 최신 화면을 덮어쓰지 않는다**(구 key의 늦은 응답은 구 key 캐시에만 기록됨). 빠른 필터 변경도 동일하게 격리된다.
- 요약·분포·순위는 `from/to`를 받되 서버 집계 시점 의미(A-4)는 확인 대기 — key에 `r`을 넣는 결정은 그 결과와 무관하게 유효(요청 파라미터에 포함되므로).

## §5. 조회 훅 (`hooks/useGpuDashboardQueries.ts`)

| 훅 | key | 옵션 | 활성 조건 |
|---|---|---|---|
| `useGpuFilterOptionsQuery()` | filterOptions | `staleTime: 5min`, retry 규칙 | 진입 시 |
| `useGpuThresholdsQuery()` | thresholds | `staleTime: 0` | 진입 시 |
| `useGpuDashboardQuery(f, r, auto)` | dashboard | `staleTime: 0`, `refetchInterval: auto ? 60_000 : false`, `refetchIntervalInBackground: false` | 진입 시 |
| `useGpuRankingQuery(metric, f, r, auto)` ×2 | gpuRanking | 동일 | 진입 시(⑤⑥) |
| `useGpuTrendsQuery(scope, metric, f, r, auto, enabled)` | trends | 동일 + `enabled: 카드가 차트 보기` | 카드 차트 전환 시 |

공통: `refetchOnWindowFocus: false`, `refetchOnReconnect: false`, `retry: shouldRetry`(401·403·MappingError 미재시도, 그 외 1회). TanStack가 in-flight 요청을 dedupe하므로 자동 갱신과 수동 새로고침이 겹쳐도 중복 요청이 나가지 않는다.

**자동 갱신(DIFF-018, Clarify 60초)**

| 규칙 | 구현 |
|---|---|
| 주기 | `60_000ms` 상수 `AUTO_REFRESH_INTERVAL_MS` 1곳 — 임의 변경 금지, Clarify 근거 주석 |
| ON/OFF | 토글 상태(페이지 useState, 기본 `true`) → 모든 활성 훅의 `refetchInterval`. OFF면 `false` |
| 비활성 탭 | `refetchIntervalInBackground: false` → hidden 동안 타이머 정지, 복귀 시 재개(즉시 refetch 없음 — focus 재조회 off) |
| 화면 이탈 | 컴포넌트 언마운트로 관찰자가 사라지면 interval도 함께 정리(TanStack 내장). 별도 `setInterval` 금지 |
| 갱신 시각 | 자동 갱신 tick마다 `AppliedRange`를 새로 계산해야 상대 기간이 이동한다 → 자동 갱신은 `refetchInterval`이 아니라 **페이지 레벨 타이머 1개가 `applyRange(now)`를 호출**해 key를 갱신하는 방식으로 구현한다(§9 결정). 타이머는 `useEffect` cleanup으로 정리, `document.visibilityState === 'hidden'`이면 tick을 건너뛴다 |

> 위 두 방식 중 **페이지 타이머 방식**을 채택한다(상대 기간 이동 필요). `refetchInterval`은 쓰지 않는다. 표의 `refetchInterval` 열은 기각 대안으로 남긴다.

**수동 새로고침**: 필터 유지 + `applyRange(now)` → 새 key로 활성 쿼리 재조회. 차트 보기 중인 시계열도 새 key로 재조회. 성공 토스트 없음.

## §6. 표시 상태 계약 (위젯별)

| 상태 | 판정 | 요약 카드 | 분포 카드 | Top5 리스트 | Top5 차트 |
|---|---|---|---|---|---|
| 로딩(최초) | `isPending` | 값 영역 `Skeleton` | 빈 축 + "불러오는 중" | 5행 `Skeleton` | 빈 축 + "불러오는 중" |
| 갱신 중(이전 데이터 있음) | `isFetching && data` | 값 유지, 헤더 우측 작은 `Loading` 없음(깜빡임 방지) — 새로고침 아이콘만 disabled | 동일 | 동일 | 동일 |
| 유효한 0 | 값 `0` | `0` | 점(0,0) | `0` | 0 라인 |
| 미수집 | 항목 존재 + 값 `null` | `-` | 포인트 제외(축·범례 유지) | 행 표시 + 값 `-` + 라벨 "미수집" | 결측 구간 끊김(연결 안 함) |
| 조회 결과 없음 | 빈 배열 | `-` | 빈 축·범례 | 5행 모두 `-` 빈 행(미수집 아님) | 빈 축 + "표시할 데이터가 없습니다" |
| 오류(데이터 없음) | `isError && !data` | 카드 값 `-` + 섹션 상단 오류 문구 + "다시 시도" | 카드 안 오류 문구 + 다시 시도 | 카드 안 오류 문구 + 다시 시도 | 카드 안 오류 문구 + 다시 시도 |
| 갱신 실패(이전 데이터 있음) | `isError && 이전 성공 데이터 있음` — 구현 주석: key(range)가 바뀌면 TanStack은 새 key에 데이터가 없고 placeholder도 error 시 사라지므로 `hooks/useWidgetQuery.ts`가 마지막 성공 데이터·시각을 기억해 유지한다 | **이전 값 유지 + 섹션 헤더에 "마지막 갱신 HH:mm · 갱신 실패" 배지(`Badge neutral`)** | 동일 | 동일 | 동일 |

- "다시 시도" = 해당 위젯 쿼리만 `refetch()`(innogrid `Button size=small`).
- Top5 항목 수 < 5 → 남는 행은 `-` 빈 행. "미수집"은 `value === null`인 행에만(DIFF-017·022).
- 시계열: `dataPoints`를 `timestamp` 오름차순 정렬 후 사용, 서버가 준 포인트만 그린다(보간·집계값으로 채우기 금지, DIFF-016). LineChart의 `connectNulls`는 false.
- 통합 응답의 `thresholds`는 임계치 쿼리 초기값으로 `setQueryData` 하지 않는다(단일 출처 = `/thresholds` 쿼리). 통합 값은 카드 보조 문구에만 사용.

## §7. 임계값 (`hooks/useGpuThresholdMutation.ts`)

| 항목 | 규칙 |
|---|---|
| 성격 | 서버 저장 공용 정책(Clarify). 조회 조건도, 로컬 표시 설정도 아니다 |
| 초기값 | `useGpuThresholdsQuery` 데이터. 로딩 중 팝업 열기 비활성 |
| draft | 팝업 내부 상태. 슬라이더 변경은 draft만 바꾸고 카드는 그대로 |
| 적용 | `mutate({ idleGpuUtilization, highGpuUtilization, highVramUtilization })` — **3필드 전체 전송**(부분 갱신 계약 없음). 성공 → 팝업 닫기, `thresholds`·`dashboard` invalidate(서버 재집계). 실패 → 팝업·draft 유지 |
| 취소/닫기 | draft 폐기, 요청 없음 |
| 토스트 | `meta: mutationToast({ success: toastMessages.updated('임계값'), failure: toastMessages.failed('임계값 저장') })` — 서버 성공 후 1회 |
| 재계산 금지 | 클라이언트가 집계값(활성·유휴·고활용 수)을 임계치로 다시 계산하지 않는다(개별 GPU 데이터 없음) |
| 공용 안내 | 팝업 본문 하단 1줄 "이 설정은 모든 사용자에게 공통 적용됩니다." |
| 활성 카드 | 임계치 없음 → 팝업 자체 없음(DIFF-007) |

## §8. 오류 · 토스트

| 상황 | 처리 |
|---|---|
| 401·403 | 공통 client가 갱신·재시도·로그아웃 처리. 화면은 그 결과(`ApiError`)를 오류 상태로만 표시, 별도 토스트 없음 |
| 4xx message 있음 | 위젯 오류 문구에 서버 message |
| 5xx·네트워크 | "GPU 대시보드 데이터를 불러오지 못했습니다." / "네트워크 오류가 발생했습니다." |
| MappingError | "응답 형식을 해석할 수 없습니다. (field)" — 재시도 없음 |
| 조회 성공·자동 갱신 성공 | 토스트 없음 |
| 임계치 PUT | 성공·실패 공통 토스트 1회(위 §7). 화면 인라인 오류 문구는 두지 않아 중복을 피한다 |

## §9. 결정 요약 (research R-010)

- 자동 갱신은 **페이지 레벨 타이머 1개**(60초)가 `AppliedRange`를 갱신 → 모든 쿼리 key가 함께 바뀌어 상대 기간이 이동한다. `refetchInterval`은 `from/to`가 고정되어 기각.
- 갱신 실패 시 이전 데이터 유지 + "마지막 갱신 HH:mm · 갱신 실패" 배지 표시(오래된 데이터 명시).
- 통합 endpoint 사용, 개별 요약/분포/VM 순위 endpoint 미사용.

## §10. DIFF 주석 위치 (구현 필수)

| DIFF | 파일 |
|---|---|
| 001 | `api/gpuDashboardApi.ts` 헤더, `hooks/useGpuDashboardQueries.ts`, `pages/dashboard/GpuDashboardPage.tsx` |
| 002 | `src/shared/api/types.ts`·`httpClient.ts`(배열 append), `api/gpuDashboardApi.ts` |
| 003·004 | `api/gpuDashboardMapper.ts`(옵션), `components/DashboardFilterBar.tsx` |
| 005·015 | `api/gpuDashboardMapper.ts`, `components/TypeChip.tsx`, `components/DashboardFilterBar.tsx` |
| 006 | `api/gpuDashboardQueries.ts`(기간 계산), `pages/dashboard/GpuDashboardPage.tsx`(기본 `1h`) |
| 007·008 | `components/SummaryCardRow.tsx`, `components/ThresholdPopup.tsx`, `hooks/useGpuThresholdMutation.ts` |
| 009 | `model/gpuDashboardFormat.ts`(MB→GB) |
| 010 | `components/SummaryCardRow.tsx`(Peak VRAM 보조 미표시) |
| 011·012 | `components/DistributionSection.tsx`, `api/gpuDashboardMapper.ts` |
| 013·014 | `api/gpuDashboardQueries.ts`(카드→metric), `api/gpuDashboardMapper.ts`, `components/TopRankList.tsx` |
| 016 | `hooks/useGpuDashboardQueries.ts`(trends), `components/TopRankChart.tsx`, `model/gpuDashboardFormat.ts`(HH:mm) |
| 017·022 | `components/TopRankList.tsx`, `components/SummaryCardRow.tsx`, `components/DistributionSection.tsx` |
| 018 | `pages/dashboard/GpuDashboardPage.tsx`(타이머), `components/DashboardFilterBar.tsx` |
| 019 | 각 위젯 컴포넌트(상태 표시), `api/gpuDashboardQueries.ts`(오류 분류) |
| 020 | `api/gpuDashboardApi.ts`(DTO 미사용 주석) |
| 021 | `hooks/useGpuDashboardQueries.ts`(옵션), `components/DashboardFilterBar.tsx` |

주석 형식: `// GPU-DASHBOARD-API-UI-DIFF-0NN: <화면 요구> ↔ <API 근거> → <결정·제한>`
