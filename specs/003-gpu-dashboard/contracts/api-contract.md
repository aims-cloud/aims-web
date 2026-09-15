# API Contract: GPU 대시보드 (003-gpu-dashboard Phase 2)

**작성**: 2026-09-15 | **근거**: `/v3/api-docs` 직접 재조회(백엔드 `http://101.79.72.52:8080`, 태그 `GPU 대시보드` 12 endpoint) · Figma 488:78069 · 현재 구현(`src/features/gpu-dashboard/**`)
**실측 상태**: **미실측** — 조사 시점에 인증 세션을 가진 브라우저 탭이 응답하지 않아 실서버 GET을 수행하지 못했다(§9). 아래 nullable·값 집합·직렬화 항목은 Swagger 문면만 반영한다.

이 문서는 **실제 계약(Swagger)** 만 기록한다. UI와의 차이·결정은 [../api-ui-differences.md](../api-ui-differences.md), 판단 근거는 [../research.md](../research.md) R-007~R-009를 참조한다.

---

## §0. 공통

| 항목 | 값 |
|------|----|
| Base URL | 동일 출처(`/api/v1/...`) — 개발 Vite proxy, 운영 nginx |
| 인증 | `Bearer Token` — 공통 client `src/shared/api`가 주입. 미인증·권한 부족은 403 빈 body(기존 인증 계약 실측) |
| envelope | `ApiResponse*` `{ success, data, message }` — `apiClient.get/put`이 `data`만 반환, `success === false`는 `ApiError` |
| 태그 | `GPU 대시보드` |
| 오류 응답 | Swagger `responses`에 **200만 선언** — 오류 스키마 추측 금지, 공통 client 분류(403·0·MappingError·그 외) 사용 |

### 공통 필터 파라미터 (조회 endpoint 9종이 동일하게 받음)

| 파라미터 | 타입 | required | 의미(Swagger) | UI 대응 |
|---|---|---|---|---|
| `role` | `string[]` (query) | ✗ | 역할 | 역할 Select(단일) → 1개 원소 |
| `deploymentId` | `string[]` | ✗ | 배포 ID | 배포영역 Select(단일) → 1개 원소 |
| `vmId` | `string[]` | ✗ | VM ID | 가상머신 다중 선택 |
| `gpuTypes` | `string[]` | ✗ | GPU 유형 | 유형 다중 선택 — **의미 확인 필요(§8 A-1)** |
| `from` / `to` | `string` date-time | 통합·요약·분포·순위: ✗ / **추이: ✓** | 조회 구간 | 기간 프리셋 → ISO 8601 변환 |

- **배열 파라미터 직렬화 방식(반복 키 `?role=a&role=b` vs 콤마 `?role=a,b`)은 Swagger에 서술 없음** — 실측 필요(§8 A-2). 공통 client `QueryParams`는 현재 `string | number | boolean | undefined`만 허용해 배열을 보낼 수 없다(차이 DIFF-002).
- `from`/`to`의 시간대 표기 규칙(UTC `Z` / 오프셋)은 서술 없음 — 실측 필요(§8 A-3).

---

## §1. Endpoint 목록

| # | Method | Path | operationId | 요약 | 파라미터 |
|---|--------|------|-------------|------|----------|
| 1 | GET | `/api/v1/dashboards/gpu` | `getGpuDashboard` | 통합 조회(최초 로딩용) | 공통 필터 + `from?` `to?` |
| 2 | GET | `/api/v1/dashboards/gpu/summary` | `getSummary` | 요약(할당·유휴·고활용·VRAM·Peak) | 공통 필터 |
| 3 | GET | `/api/v1/dashboards/gpu/distributions/vms` | `getVmDistribution` | VM 기준 GPU 사용률 분포 | 공통 필터 |
| 4 | GET | `/api/v1/dashboards/gpu/distributions/types` | `getGpuTypeDistribution` | **GPU 유형별** 사용률 분포 | 공통 필터 |
| 5 | GET | `/api/v1/dashboards/gpu/filter-options` | `getFilterOptions` | 필터 목록 | 없음 |
| 6 | GET | `/api/v1/dashboards/gpu/rankings/vms` | `getVmRankings` | VM Top N | `metric*` `limit?=5` + 공통 필터 |
| 7 | GET | `/api/v1/dashboards/gpu/rankings/gpus` | `getGpuRankings` | GPU 할당 단위 Top N | `metric*` `limit?=5` + 공통 필터 |
| 8 | GET | `/api/v1/dashboards/gpu/trends/vms` | `getVmTrends` | VM Top N 시계열 | `metric*` `limit?=5` `from*` `to*` + 공통 필터 |
| 9 | GET | `/api/v1/dashboards/gpu/trends/gpus` | `getGpuTrends` | GPU 할당 단위 Top N 시계열 | `metric*` `limit?=5` `from*` `to*` + 공통 필터 |
| 10 | GET | `/api/v1/dashboards/gpu/thresholds` | `getThresholds` | 판정 임계치 조회 | 없음 |
| 11 | PUT | `/api/v1/dashboards/gpu/thresholds` | `updateThresholds` | 판정 임계치 변경 | body `UpdateGpuThresholdRequest` |

`metric` enum(6·7·8·9 공통): `GPU_UTILIZATION` · `VRAM_UTILIZATION` · `VRAM_USED` · `PEAK_VRAM`. `limit` 기본 5.

**변경 API는 #11 하나뿐**이며 그 외는 전부 조회다. Swagger에 `required`·`nullable` 표기가 없어 응답 전 필드를 optional/nullable로 다룬다.

---

## §2. 스키마

### GpuDashboardResponse (#1 `data`)

| 필드 | 타입 | 내용 | UI 대응 |
|---|---|---|---|
| summary | `GpuSummaryResponse` | §2 요약 | 요약 카드 5종 |
| vmDistribution | `GpuDistributionResponse[]` | VM 기준 분포 | 분포 카드 1 |
| gpuTypeDistribution | `GpuDistributionResponse[]` | 유형별 분포 | 분포 카드 2 (DIFF-012) |
| vmGpuUtilizationTop | `GpuRankingResponse[]` | VM Top N (GPU Util) | Top5 카드 ① |
| vmVramUtilizationTop | `GpuRankingResponse[]` | VM Top N (VRAM Util) | Top5 카드 ② |
| gpuUtilizationTop | `GpuRankingResponse[]` | GPU 단위 Top N (GPU Util) | Top5 카드 ③ |
| gpuVramUtilizationTop | `GpuRankingResponse[]` | GPU 단위 Top N (VRAM Util) | Top5 카드 ④ |
| thresholds | `GpuThresholdResponse` | 현재 임계치 | 임계값 팝업 초기값·카드 보조 문구 |
| dataSource | `string` | 데이터 출처(값 집합 미기재) | 미표시 — 의미 확인 필요(§8 A-6) |

통합 응답에는 **Top5 카드 ⑤(VRAM Used)·⑥(Peak VRAM)과 시계열이 없다** → #7 2회 + 차트 보기 시 #8/#9.

### GpuSummaryResponse (#1.summary, #2)

| 필드 | 타입 | 단위 | UI 대응 |
|---|---|---|---|
| allocatedGpuCount | integer int64 | 개 | 카드1 — Figma "활성 GPU 수(GPU Util > 10%)" ↔ **할당 GPU 수**(임계값 없음) DIFF-007 |
| idleGpuCount | integer int64 | 개 | 카드2 유휴 GPU 수(임계치 `idleGpuUtilization`) |
| highUtilizationGpuCount | integer int64 | 개 | 카드3 고활용 GPU 수(`highGpuUtilization` & `highVramUtilization`) |
| vramUtilization | number double | % | 카드4 값 |
| vramUsedMb / vramTotalMb | number double | **MB** | 카드4 보조 "사용량/전체" — GB 변환 표시 DIFF-009 |
| peakVramMb | number double | **MB** | 카드5 값 — GB 변환. **대상 VM 필드 없음** DIFF-010 |

집계 대상·기간: 요약은 `from/to`를 받지 않으므로 **현재 시점(최신) 집계**로 해석한다 — 서술이 없어 확인 필요(§8 A-4).

### GpuDistributionResponse (#3 · #4 · #1.vmDistribution/gpuTypeDistribution)

| 필드 | 타입 | UI 대응 |
|---|---|---|
| id | string | 포인트 식별자(VM id / 유형 코드) |
| name | string | 툴팁 제목 |
| gpuUtilization | number double (%) | X축 |
| vramUtilization | number double (%) | Y축 |
| gpuCount | integer int32 | 툴팁 "GPU: N개" — **유형별 세부(PassThrough 3 / MIG 1) 없음** DIFF-011 |

#4는 "GPU **유형별**" 분포다 — 항목 1개가 유형 하나의 집계(gpuCount 포함)로 읽힌다. Figma 카드 2(개별 GPU 할당 단위 산점도)와 **단위가 다르다**(DIFF-012). 개별 GPU 단위 사용률 목록을 주는 endpoint는 태그 안에 없다(순위 Top N만 존재).

### GpuRankingResponse (#6 · #7 · #1.*Top)

| 필드 | 타입 | UI 대응 |
|---|---|---|
| id | string | 행 키 |
| name | string | 항목명(vm/gpu 이름) |
| value | number double | 우측 대형 값 |
| unit | string | 단위 — **서버 값 사용**(`%`·`GB`·`MB` 등 값 집합 미기재, 확인 필요 §8 A-5) |
| projectName | string | 메타 "역할" |
| credentialName | string | 메타 "배포영역" |
| vmId | string | 메타 "가상머신" — **이름이 아니라 ID** → filter-options `vms`로 이름 조회 DIFF-014 |
| gpuType | string | GPU 유형(모델? — A-1) |
| allocationType | string | 할당 유형(PassThrough/MIG/vGPU? — A-1) → Badge DIFF-015 |

정렬·상위 N 판정은 서버 책임(`metric`·`limit`). 5개 미만이면 UI가 "미수집" 패딩(FR-013 유지).

### GpuTrendResponse / DataPoint (#8 · #9)

| 필드 | 타입 | UI 대응 |
|---|---|---|
| id / name | string | 계열 키·범례 라벨 |
| dataPoints[] | `DataPoint[]` | 라인 차트 |
| DataPoint.timestamp | integer int64 — **Unix 초** | X축 `HH:mm`(로컬 변환) |
| DataPoint.value | number double | Y |

계열 수 = `limit`(기본 5). 시계열 항목 집합이 순위(#6/#7) 항목과 같다는 보장은 문면에 없다 → 차트 범례는 **trends 응답의 name**을 쓴다(DIFF-016).

### GpuFilterOptionsResponse (#5)

| 필드 | 타입 | UI 대응 |
|---|---|---|
| roles | string[] | 역할 옵션(value=label) |
| deploymentIds | string[] | 배포영역 옵션 — **표시명 없음, ID 그대로** DIFF-004 |
| vms | `VmOption{ id, name }[]` | 가상머신 옵션 |
| gpuTypes | string[] | 유형 필터 옵션(`gpuTypes` 파라미터와 짝) |
| allocationTypes | string[] | 할당 유형 목록 — **대응 필터 파라미터 없음** (A-1) |

### GpuThresholdResponse / UpdateGpuThresholdRequest (#10 · #11)

| 필드 | 타입 | 설명(Swagger) | UI 대응 |
|---|---|---|---|
| idleGpuUtilization | number double | 유휴 GPU 판정 사용률(%) | 유휴 GPU 기준 팝업 슬라이더 |
| highGpuUtilization | number double | 고활용 GPU 판정 사용률(%) | 고활용 팝업 슬라이더 1 |
| highVramUtilization | number double | 고활용 GPU 판정 VRAM 사용률(%) | 고활용 팝업 슬라이더 2 |

**활성(active) GPU 임계치는 없다** — Figma "활성 GPU 기준" 팝업(1:22994)은 계약상 대응 항목이 없다(DIFF-007·008). PUT은 3필드 전체 교체로 읽힌다(부분 갱신 서술 없음) → 항상 3필드 모두 전송.

---

## §3. 화면 항목 ↔ API 매핑 요약

| 화면 항목 | endpoint | 비고 |
|---|---|---|
| 역할·배포영역·가상서버·GPU 유형 필터 옵션 | #5 filter-options | 진입 시 1회 + 새로고침 시 |
| 기간 필터 | (파라미터) `from`/`to` | 프리셋 → ISO 변환. 미선택 기본 범위 확인 필요(A-4) |
| 요약 카드 5종 | #1.summary (초기·필터 변경) / #2 | 카드1 = 할당 GPU 수 |
| VM 기준 분포 | #1.vmDistribution / #3 | |
| GPU 할당 단위 분포 | #1.gpuTypeDistribution / #4 | **유형별 집계**(DIFF-012) |
| Top5 ①~④ | #1.*Top | 통합 응답 |
| Top5 ⑤ VRAM Used · ⑥ Peak VRAM | #7 `metric=VRAM_USED` / `PEAK_VRAM` | 통합에 없음 → 2회 추가 |
| Top5 차트 보기 | #8 (vm 카드) / #9 (gpu 카드) | 차트 전환 시 지연 조회, `from/to` 필수 |
| 임계값 조회·변경 | #10 / #11 | 서버 저장(세션 한정 → 영속) |
| 수동 새로고침 | 위 조회 전체 refetch | |
| 자동 새로고침 | 파라미터·주기 없음 | 주기 확인 필요(A-7) |

---

## §7. 실측 기록 (2026-09-15, 로그인 세션 GET만 — PUT 미호출)

| 항목 | 결과 |
|---|---|
| `/v3/api-docs` | 200 — §1 12 endpoint·§2 스키마와 일치(재조회) |
| `filter-options` | 200 `{roles:[], deploymentIds:[], vms:[], gpuTypes:[], allocationTypes:[]}` — **서버에 GPU 데이터 없음**(A-1 값 집합 미확인) |
| `thresholds` | 200 `{idleGpuUtilization:10, highGpuUtilization:60, highVramUtilization:60}` |
| `dashboards/gpu` | 200. summary 7필드 모두 `0`, 분포·Top ①~④ 모두 `[]`, `thresholds` 동일, `dataSource: "THANOS"`(A-6) |
| `rankings/gpus?metric=VRAM_USED\|PEAK_VRAM` | 200 `[]`(A-5 `unit` 미확인) |
| `trends/gpus?metric&limit=5&from&to`(UTC `Z`) | 200 `[]`(A-3: `Z` 허용. `+00:00`도 200) |
| `trends/gpus` **`from/to` 누락** | **403 빈 body** |
| `rankings/gpus?metric=FOO`(미지 enum) | **403 빈 body** |
| `summary?role=a&role=b` / `summary?role=a,b` | 둘 다 200(A-2: 데이터가 없어 바인딩 결과 구분 불가 → Spring 기본인 **반복 키** 채택) |
| `summary?from&to` / `summary?from=notadate` | 둘 다 200(A-4: 집계 시점 의미 판정 불가) |

**주의 — 요청 검증 실패도 403 빈 body**: 미지 `metric`·`from/to` 누락이 권한 오류와 동일하게 온다. 공통 client는 403을 인증 후보로 보고 토큰 갱신 후 1회 재시도하므로, 잘못된 요청은 불필요한 `auth/refresh`를 유발한다. 프론트는 `metric` enum·`from/to`를 항상 계약대로 보낸다(B-9 백엔드 확인 요청: 400 + message로 구분 가능한지).

**미확인 유지(데이터 부재)**: A-1 값 집합, A-4 집계 시점, A-5 `unit`, A-8 null 분포·Top 항목 수는 실데이터가 들어온 뒤 재실측한다. 구현은 서버 값을 그대로 쓰므로 어떤 값이 와도 표시 규칙(null→`-`, 원값 보존)은 유지된다.

## §8. 미확인 · 확인 필요 (Swagger 문면만으로 결정 불가)

| ID | 내용 | 영향 |
|----|------|------|
| A-1 | `gpuTypes`(필터 파라미터·옵션)와 `allocationTypes`(옵션)·순위의 `gpuType`/`allocationType`의 **의미 구분**. Figma 유형 = PassThrough/MIG/vGPU가 어느 쪽인지 | 유형 필터 옵션·Badge·분포 카드 2 계열의 근거 |
| A-2 | 배열 파라미터 직렬화(반복 키 vs 콤마) | 공통 client `QueryParams` 확장 방식 → **실측 2026-09-15: 반복 키·콤마 모두 200(데이터 없음). 반복 키 채택(DIFF-002)** |
| A-3 | `from`/`to` 시간대 표기(UTC `Z` 허용 여부) | 기간 변환 규칙 → **실측: `Z`·`+00:00` 모두 200. `Z` 채택** |
| A-4 | 요약·분포·순위의 집계 시점(최신 스냅샷 vs `from/to` 구간 평균) 및 `from/to` 생략 시 서버 기본 구간 | 기간 필터 의미, 미선택 기본값 |
| A-5 | `unit` 실제 값 집합(`%`·`GB`·`MB`), 값의 반올림 자리 | Top5 값 표기 |
| A-6 | `dataSource` 값 집합과 의미(예: mock/prometheus) | 표시 여부 → **실측: `"THANOS"`. 미표시 유지, 의미는 백엔드 확인** |
| A-7 | 자동 갱신 주기 | 폴링 구현 조건(현재 Figma·API 어디에도 없음) → **Clarify 60초로 확정** |
| A-8 | 필터 옵션·순위 응답의 실제 null 분포, 빈 배열 여부 | mapper null 처리 |

## §9. 실측 계획 (로그인 세션 확보 후, GET만)

1. #5 → 옵션 값 집합(A-1 해소 단서), 2. #10 → 현재 임계치, 3. #1(파라미터 없음) → 필드 null·`dataSource`·Top 항목 수, 4. #7 `metric=VRAM_USED`/`PEAK_VRAM` → `unit`, 5. #8 `from/to` 최근 1시간 → 포인트 수·간격, 6. `role` 2개를 반복 키/콤마로 각각 전송해 A-2 판정, 7. `from` UTC `Z`로 전송해 A-3 판정. **PUT #11은 조사 목적으로 호출하지 않는다**(운영 임계치 변경).
