# API Contract: 가상화 자산 (021-virtual-assets Phase 2)

**작성**: 2026-09-14 | **근거**: `/v3/api-docs` 직접 재조회(백엔드 `http://101.79.72.52:8080`) + 로그인 세션으로 실측한 응답 + 백엔드 개발자 안내

이 문서는 **실제 계약(Swagger)** 과 **현재 지원 범위(백엔드 안내·실측)** 를 구분해 기록한다. UI 결정과 그 근거는 [../api-ui-differences.md](../api-ui-differences.md), 화면 규칙은 [ui-contract.md](./ui-contract.md)를 참조한다.

---

## §0. 공통

| 항목 | 값 |
|------|----|
| Base URL | 동일 출처(`VITE_API_BASE_URL` 빈 값) — 개발은 Vite proxy, 운영은 nginx가 `/api`를 전달한다 |
| 인증 | `Bearer Token`(Swagger `securitySchemes`) — 공통 client `src/shared/api`가 주입한다. 호출부는 토큰을 다루지 않는다 |
| 태그 | `자산 관리` |
| 호출 계층 | `features/virtual-assets/api/*.ts`에서만 `apiClient.get` 호출, 컴포넌트는 TanStack Query 훅으로 소비(프로젝트 API 규칙) |
| 변경 API | 없음 — 가상화 자산은 **조회 전용**(생성·편집·삭제 endpoint가 Swagger에 없다) |

### envelope

두 endpoint 모두 `ApiResponse*` 공통 envelope를 사용한다.

```jsonc
{ "success": true, "data": [ /* 배열 */ ] }
```

| 필드 | Swagger | 실측 |
|------|---------|------|
| success | boolean | 성공 응답에 항상 `true` |
| data | 배열 | 항상 배열(빈 배열 포함). `null` 관측 없음 |
| message | string | **성공 응답에는 키 자체가 없음**(`Object.keys` = `success,data`) |

공통 client `apiClient.get<T>`가 `data`만 반환하고 `success === false`는 `ApiError`로 throw한다 — 이 계약과 일치한다.

---

## §1. Endpoint

| # | Method | Path | operationId | 요약 | 파라미터 |
|---|--------|------|-------------|------|----------|
| 1 | GET | `/api/v1/assets/virtual/hosts` | `listVirtualHosts` | 가상화 자산 호스트 목록 | **없음** |
| 2 | GET | `/api/v1/assets/virtual/hosts/{hostId}/vms` | `listVirtualHostVms` | 호스트 하위 VM 목록 | `hostId` (path, required, string) |

Swagger description 원문:

- #1 — "하이퍼바이저 호스트별 요약 (vCore/할당코어/메모리/가상서버 수). vCenter 전용 필드는 null"
- #2 — "hostId(하이퍼바이저 hostname) 확장 시 해당 호스트의 VM 계층 조회"

**#2의 description이 `hostId = 하이퍼바이저 hostname`임을 명시**한다(§4 참조).

---

## §2. HostSummary (상위 행)

`ApiResponseListHostSummary.data[]`

| 필드 | Swagger 타입 | 실측(7건, provider=openstack) | 화면 |
|------|--------------|-------------------------------|------|
| deployZone | string | 전건 값 있음 — `"rnd openstack"` 1종 | 배포영역 컬럼 |
| provider | string | 전건 `"openstack"` | 분류 Select(DIFF-003). 컬럼 아님 |
| hostId | string | 전건 값 있음 — `rnd-com01` 등, 응답 내 **7/7 유일** | 행 식별자·하위 조회 키(표시 안 함) |
| hostName | string | 전건 값 있음 — OpenStack에서는 `hostId`와 **동일 문자열** | 호스트명 컬럼 |
| alias | string | **전건 null (7/7)** | 별칭 컬럼 → `-` |
| serialNumber | string | **전건 null (7/7)** | 시리얼 넘버 컬럼 → `-` |
| vmCount | integer(int32) | 전건 값 있음 — 0·1·2·6·9·25·28 | 가상서버 수 컬럼 |
| datastoreCount | integer(int32) | **전건 null (7/7)** | 데이터스토어 수 컬럼 → `-` |
| vcore | integer(int32) | 전건 값 있음 — 예 80 | vCore 컬럼 (**서버 키는 소문자 `vcore`**, DIFF-006) |
| allocatedCore | integer(int32) | 전건 값 있음 — 예 45 | 할당된 코어 컬럼 |
| memoryTotalMb | integer(int64) | 전건 값 있음 — 예 385103 | **미사용**(Figma에 컬럼 없음, DIFF-007) |
| memoryUsedMb | integer(int64) | 전건 값 있음 — 예 92672 | 미사용 |
| memoryFreeMb | integer(int64) | 전건 값 있음 — 예 292431 | 미사용 |

- Swagger에 `required`·`nullable` 표기가 **없다** — 전 필드가 optional/nullable로 간주해야 한다. 위 null 컬럼은 백엔드 안내("OpenStack에서는 null")와 실측이 일치한다.
- 응답 필드 순서: `deployZone, provider, hostId, hostName, alias, serialNumber, vmCount, datastoreCount, vcore, allocatedCore, memoryTotalMb, memoryUsedMb, memoryFreeMb`.

## §3. HostVm (펼침 영역 한 행)

`ApiResponseListHostVm.data[]`

| 필드 | Swagger 타입 | 실측(71건) | 화면 |
|------|--------------|------------|------|
| vmId | string | 전건 값 있음 — UUID, **71/71 전역 유일**(7개 호스트 합산) | 하위 행 식별자(표시 안 함) |
| vmName | string | 전건 값 있음 | 가상서버명 컬럼 |
| alias | string | **전건 null (71/71)** | 별칭 컬럼 → `-` |
| status | string | 전건 값 있음 — `ACTIVE` · `PAUSED` · `SHUTOFF` 관측 | 시스템 상태 컬럼(Badge, DIFF-011) |
| ipAddresses | string[] | 전건 배열(null·빈 배열 없음), 최대 2개 | IP 주소 컬럼(쉼표 결합) |
| cluster | string | **전건 null (71/71)** | 클러스터 컬럼 → `-` |
| datastores | string[] | **전건 null (71/71)** | 데이터스토어 컬럼 → `-` |

- `status`는 **OpenStack Nova 원값**(백엔드 안내: "status: OpenStack 원값"). 관측 3종 외에 Nova는 `BUILD`·`ERROR`·`SUSPENDED`·`REBOOT`·`SHELVED`·`DELETED` 등을 반환할 수 있으므로 **열거를 고정하지 않는다**(DIFF-011).
- `ipAddresses`·`datastores`는 배열 타입이지만 OpenStack에서 `datastores`는 null로 온다 — 배열 부재와 빈 배열을 모두 `-`로 처리한다.

---

## §4. 식별자

| 대상 | 키 | 타입 | 유일성 |
|------|----|------|--------|
| 호스트 | `hostId` | string | Swagger description상 **하이퍼바이저 hostname**. 실측 응답 내 7/7 유일. 전역·provider 간 유일성은 계약에 서술 없음 → **동일 응답 내 행 키로만 사용**(DIFF-002) |
| VM | `vmId` | string(UUID) | 실측 71/71 유일(호스트 경계를 넘어도 중복 없음) |

- OpenStack에서는 `hostId === hostName`이다. 두 필드를 **역할로 구분**해 사용한다 — 조회·행 키는 `hostId`, 화면 표시는 `hostName`(provider가 늘어나면 달라질 수 있다).
- `hostId`는 path segment이므로 호출 시 `encodeURIComponent`가 필요하다. 실측: 공백 포함 id는 200(빈 배열), **`/` 포함 id는 서버가 400(Tomcat HTML 페이지, envelope 아님)** — DIFF-016.

---

## §5. 검색·정렬·페이지네이션 (미지원)

| 기능 | 계약 | 결론 |
|------|------|------|
| 검색(keyword) | 두 endpoint 모두 **query parameter 없음** | 클라이언트 필터 유지 |
| 분류·provider 필터 | 파라미터 없음 | 클라이언트 필터 유지 |
| 정렬(sort) | 파라미터 없음 | 클라이언트 정렬 유지 |
| 페이지네이션(page/size) | 파라미터 없음, 응답이 `Page`가 아닌 **평탄 배열** | 클라이언트 페이지네이션 유지, 전체 건수 = 필터 결과 길이 |

같은 백엔드의 자산 목록(`GET /api/v1/assets`)에는 `keyword`·`type`·`status` 등이 있으나 **가상화 자산 endpoint에는 없다** — 혼용하지 않는다(다른 자원).

응답 규모(실측): 호스트 7건, VM 합계 71건(최대 호스트 28건). 클라이언트 처리에 부담 없는 규모다.

---

## §6. 오류 응답 (실측)

| 상황 | HTTP | body | 처리 |
|------|------|------|------|
| 토큰 없음 | 403 | **빈 body** | 공통 client가 인증 실패 후보로 처리(갱신 후 GET 1회 재시도, 실패 시 `onAuthFailure`) |
| 토큰 무효 | 403 | 빈 body | 위와 동일 |
| 존재하지 않는 `hostId` | **200** | `{"success":true,"data":[]}` | **404가 아니다** — 호스트 없음과 VM 0건을 구분할 수 없다(DIFF-017) |
| `hostId`에 공백 포함 | 200 | `{"success":true,"data":[]}` | 빈 목록 |
| `hostId`에 `/` 포함 | 400 | Tomcat HTML(`<!doctype html>…HTTP Status 400`) | envelope가 아니므로 JSON 파싱 실패 → 공통 client가 `ApiError`로 처리. 현재 OpenStack hostname에는 `/`가 없다(DIFF-016) |
| 서버 오류 | Swagger에 200 외 응답 **정의 없음** | — | 5xx·네트워크는 공통 client 기본 규칙(`ApiError`, status 0 = 네트워크) |

Swagger `responses`에는 200만 선언되어 있다 — 오류 스키마를 추측하지 않고 공통 client의 기존 분류(`classify*Error` 선례)를 따른다.

---

## §7. 실측 스냅샷 (2026-09-14, 조사 목적 GET만 수행)

> **구현 착수 재확인(T024, 2026-09-14)**: `/v3/api-docs` 재조회 — §1~§3과 동일(파라미터·스키마·envelope·required 없음). 실서버 GET 실측 결과도 아래 표와 일치.

| 항목 | 값 |
|------|----|
| 호스트 | 7건 — `rnd-com01`·`rnd-com02`·`rnd-com03`·`rnd-gpu01`·`rnd-all01`·`rnd-all02`·`rnd-all03` |
| provider | `openstack` 1종 |
| deployZone | `rnd openstack` 1종 |
| vmCount ↔ 하위 목록 길이 | 7호스트 전부 일치(9/2/28/0/6/1/25) |
| vmCount 0 호스트 | `rnd-all01` — 하위 조회 시 **200 + 빈 배열**(오류 아님, DIFF-010) |
| VM status 분포 | `ACTIVE`·`PAUSED`·`SHUTOFF` |
| VM ipAddresses | 1~2개, 전건 비어 있지 않음 |

## §8. 미확인 · 확인 필요

| ID | 내용 | 영향 |
|----|------|------|
| A-1 | provider가 `openstack` 외로 늘어날 때 `alias`·`serialNumber`·`datastoreCount`·`cluster`·`datastores`가 채워지는지, `hostId`가 hostname이 아닌 값이 되는지 | 표시 규칙은 null 허용으로 이미 대응. provider 분기 지점만 남긴다(DIFF-018) |
| A-2 | `status` 전체 가능값 목록(Nova 상태군 중 어디까지 나오는지) | 미지 값은 원값 표시 + 중립 Badge로 대응(DIFF-011) — 열거 고정하지 않음 |
| A-3 | 호스트 수가 수백 건으로 늘어날 때 서버 페이지네이션 도입 여부 | 현재 파라미터 없음. 도입 시 §5·DIFF-012 재검토 |
| A-4 | `hostId` 전역 유일성 보장 범위(다른 deployZone·provider 간 중복 가능성) | 현재 응답 내 유일 — 행 키 용도로만 사용(DIFF-002) |
