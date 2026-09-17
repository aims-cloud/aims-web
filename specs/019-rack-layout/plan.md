# Implementation Plan: 랙실장도 UI

**Branch**: `develop` | **Date**: 2026-09-04 | **Updated**: 2026-09-17 (API 연동) | **Spec**: [spec.md](./spec.md)

> 2026-09-04 계획(아래 전체)은 **fixture 기반 UI 구현** 기준이며 T001~T023 으로 완료됐다. API 연동 계획은 **"## API 연동 계획 (2026-09-17)"** 절이며, 충돌 시 그 절이 기준이다.

**Input**: Feature specification from `/specs/019-rack-layout/spec.md`

## Summary

자산 관리 > 랙실장도 단일 페이지(`/asset/rack-layout`)를 구현한다. 카드형 2D/3D 탭(3D 비활성 — 설치 Tabs가 per-tab disabled를 지원하지 않아 semantic tablist 직접 구현), 분류 + 장소>층>구역>열>위치 종속 Select 6종·검색·편집/PDF/새로고침 IconButton, 그 아래 42U 랙 프레임 가로 목록(폭 220px·간격 32px·가로 스크롤). 장비는 startUnit(최하단=1)·unitSize 기반 세그먼트 변환 순수 함수로 배치하고 범위·겹침을 렌더 전 검증한다. 장비 색 3종(#1dd1a2/#58bbf8/#d6a8ff)은 colorKey 매핑 상수 1곳에서 관리한다. 데이터는 읽기 전용 RackLayoutRepository + fixture, 편집·PDF는 no-op seam이다.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19

**Primary Dependencies**: @innogrid/ui@0.0.54(Select·SearchInput·IconButton·Loading), react-router, Tailwind CSS 4 — 신규 패키지 없음(랙 시각화·DnD·3D·PDF 라이브러리 금지)

**Storage**: 읽기 전용 fixture repository(동기 — subscribe·mutation 없음, 013/016/018 선례)

**Testing**: 브라우저 수동 검증(quickstart.md) + `npm run build` + `npm run lint`

**Target Platform**: 데스크톱 웹(1920×1080 기준, 작은 화면은 랙 영역 가로 스크롤)

**Project Type**: React SPA 프론트엔드(features/pages 구조)

**Performance Goals**: 해당 없음(랙 7~10개 × 42U 정적 렌더)

**Constraints**: API·fetch/axios·서버 URL 금지(FR-022), 랜덤 생성 금지, 직접 SVG·canvas·WebGL·Three.js 금지, 랙 임의 축소 금지(FR-008), 장비 클릭/선택/tooltip 금지(FR-015), Figma 코드 복사 금지

**Scale/Scope**: 화면 1개(탭·필터·랙 목록), 라우트 1개(router 2줄), feature 신규 파일 ~14개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS(부재 판정 2건 — Complexity Tracking) | Select(label 내장)·SearchInput·IconButton(edit/pdf/refresh 존재)·Loading 전부 설치 d.ts 검증(research R-2). 직접 구현: ① 탭 tablist — Tabs per-tab disabled 부재(Clarifications 3 허용) ② 랙 프레임/슬롯/장비 블록 — 대응 컴포넌트 부재 + 시각화 라이브러리 금지. |
| II. Spec-Driven | PASS | Figma 더미 4건(동일 랙 이름·흰 블록·'호스트명' placeholder·'랙 실장도' 공백 표기)을 R-1c에 판정 기록. |
| III. Reuse | PASS | ResourceUsageToolbar(다중 Select+label)·OptimizationEmptyState·013/016/018 읽기 전용 repo·router 1줄·재마운트 새로고침 선례 재사용. |
| IV. Type Safety | PASS | RackLayout/RackDevice/RackFilter/RackSegment 명시 타입(data-model.md), colorKey union. |
| V. Minimal Scope | PASS | 단일 라우트, 3D·편집·PDF·tooltip·선택 미구현(명시 seam), Figma에 없는 UI 없음. |

**Post-Design Re-check**: PASS — Phase 1 산출물에 신규 위반 없음.

## Project Structure

### Documentation (this feature)

```text
specs/019-rack-layout/
├── spec.md
├── plan.md              # 이 파일
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                # [수정] pageElements/pageHandles 각 1줄 (자식 라우트 없음)
├── pages/
│   └── RackLayoutPage.tsx                        # [신규] 필터·검색·새로고침 상태 조합만 담당
└── features/rack-layout/
    ├── types/rackLayout.ts                       # [신규] RackLayout·RackDevice·RackDeviceColorKey·RackFilter
    ├── repository/
    │   ├── rackLayoutRepository.ts               # [신규] 읽기 전용 interface(listRacks)
    │   └── fixtureRackLayoutRepository.ts        # [신규] 랙 7개+ fixture(고유 ID·겹침 없음·결정적)
    ├── model/
    │   ├── rackLayoutFilters.ts                  # [신규] RackFilter·종속 초기화·옵션 파생·AND 매칭(검색 포함)
    │   ├── rackLayoutGeometry.ts                 # [신규] 치수 상수 + buildRackSegments 순수 함수(좌표계 규칙)
    │   ├── rackLayoutValidation.ts               # [신규] sanitizeRackDevices 순수 함수(범위·겹침)
    │   └── rackPresentation.ts                   # [신규] DEVICE_COLOR_CLASSES(colorKey→색 단일 매핑)
    └── components/
        ├── RackLayoutTabs.tsx                    # [신규] semantic tablist(2D 활성·3D disabled) — 직접 구현
        ├── RackLayoutToolbar.tsx                 # [신규] Select 6종(label 내장)+SearchInput+IconButton 3종
        ├── RackViewport.tsx                      # [신규] overflow-x-auto 가로 목록(줄바꿈 없음)
        ├── RackFrame.tsx                         # [신규] 헤더+레일+슬롯 열+푸터
        ├── RackUnitGrid.tsx                      # [신규] 세그먼트 렌더(빈 슬롯/장비)
        ├── RackDeviceBlock.tsx                   # [신규] 장비 블록 — 단일 배치 공식, 다중 U 중앙 이름
        └── RackLayoutEmptyState.tsx              # [신규] 결과 0건 안내
```

**Structure Decision**: 기능 중심 구조(사용자 지정 구성 그대로). 위치 계산(geometry)·검증(validation)·필터 규칙(filters)은 React 밖 순수 함수로 분리하고, RackLayoutPage는 상태 조합만 담당한다.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 탭 tablist 직접 구현(RackLayoutTabs) | 설치 Tabs는 labels/components 병렬 배열로 per-tab disabled가 불가능(d.ts 확정)하고, Figma 탭은 카드형이라 밑줄형 Tabs 시각과도 다름 | Tabs+EmptyTabContent는 3D 탭이 클릭·전환되어 FR-002 위반. Clarifications 3이 직접 구현을 명시 허용 |
| 랙 프레임/슬롯/장비 블록 직접 구현(Tailwind div) | innogrid에 랙 시각화 대응 컴포넌트 부재(exports 대조), 새 시각화 라이브러리·직접 SVG 금지(FR-022) | 사용 가능한 대안 없음 — 도메인 특화 시각물 |
| 장비 색 3종 Figma hex 상수(#1dd1a2 등) | 기존 토큰·CHART_COLORS에 대응 색 없음(R-3d) | Badge/차트 팔레트 유용은 시각 불일치 — rackPresentation 한 곳에서만 관리(Clarifications 18) |

---

# API 연동 계획 (2026-09-17)

## A. Summary

fixture(`RackLayoutRepository`)를 백엔드 `랙실장도` 태그 3종(`GET /api/v1/racks`, `/racks/{rackId}/layout`, `/racks/{rackId}/units/{unitId}/hardware`)으로 교체한다. 2D 랙 시각화·좌표계 순수 함수·공통 레이아웃·탭은 유지하고, ① 데이터 계층을 `api/` + TanStack Query 훅으로 전환 ② U 단위 점유 응답을 장비 블록으로 병합 ③ `assetType → colorKey` 매핑 ④ 점유 슬롯 클릭 → 하드웨어 상세 Modal(신규) ⑤ 로딩·오류·0건 상태 분기 ⑥ 새로고침 = 재조회 를 더한다. 편집·PDF·3D 는 대응 API 부재로 제외를 유지하되 편집·PDF 버튼은 `disabled` 로 바꾼다.

## B. Technical Context (변경분)

**Primary Dependencies**: 기존 + `@tanstack/react-query`(설치됨), 공통 `shared/api` `apiClient`(023). **신규 패키지 없음.**

**Storage**: 서버 상태 = TanStack Query 캐시. 로컬 상태는 필터·검색어·선택 슬롯뿐. fixture repository 제거.

**Constraints**:
- feature 에서 `fetch`/`axios`/base URL/`Authorization` 직접 사용 금지 — `apiClient` 만(023).
- 쿼리 문자열 직접 조립 금지(한글 값 인코딩 — api-contract §1).
- 응답에 없는 필드·검색·옵션 API 를 지어내지 않는다.
- polling 없음, mutation 없음(025 공통 토스트 미사용).
- 랙 시각화·DnD·3D·PDF 라이브러리 금지는 유지.

**실측 규모**: 랙 1건 × 42U, 점유 9U. 랙 수 증가 시 layout N+1 이 비용이 되므로 DIFF-020 의 전환 조건을 둔다.

## C. Constitution Check (재점검)

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 신규 UI 는 하드웨어 상세 Modal 1개 — 설치 `Modal` 사용(innogrid-ui MCP 확인: `isOpen`·`title`·`size.width`·`onRequestClose`, X·Esc 닫기). 내부 Key-Value 표는 `Table`(행 그리드용) 대신 기존 `KeyValueTable` 패턴을 feature 안에 재구성(008·009·010 선례). |
| II. Spec-Driven | PASS | Swagger 조회 + ADMIN 토큰 실측을 api-contract.md 에 기록, 화면·계약 차이 22건을 api-ui-differences.md 에 ID 부여. 추측 금지 항목(권한·Pagination·삭제 정책 등) 미도입. |
| III. Reuse | PASS | `geometry`·`validation`·`filters` 순수 함수, 탭·툴바·뷰포트·empty state 전부 재사용. API 계층은 024/008 의 `api/ + hooks/` 구조와 오류 분류(`shouldRetry`·`classify*Error`) 패턴 복제. |
| IV. Type Safety | PASS | DTO(optional) ↔ 도메인(엄격) 분리 + mapper 런타임 검증. `any`·비검증 단언 없음. |
| V. Minimal Scope | PASS | 라우트·탭·필터 구성 불변. 신규 화면은 상세 Modal 1개(API 근거). 편집기·PDF·3D 미구현. |

**Complexity Tracking(추가)**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| feature 내 Key-Value 표 재구성 | 상세 Modal 본문이 라벨-값 쌍이고 innogrid `Table` 은 행 데이터 그리드용 | alarm 의 `KeyValueTable` 을 cross-feature import 하면 도메인 경계를 깬다(CLAUDE.md §4) — 008/009/010 도 각 feature 안에 두었다 |
| layout N+1 병렬 조회 | 일괄 layout endpoint 부재(DIFF-020) | 랙 목록만으로는 슬롯을 그릴 수 없다 |

## D. 구조 (변경/신규 파일)

```text
src/features/rack-layout/
├── api/                                  # [신규]
│   ├── rackLayoutApi.ts                  #   DTO + fetch 3종(apiClient)
│   ├── rackLayoutMapper.ts               #   검증 + U 병합 + colorKey + sanitize (MappingError)
│   └── rackLayoutQueries.ts              #   query key·shouldRetry·오류 분류/문구
├── hooks/                                # [신규]
│   └── useRackLayoutQueries.ts           #   useRacksQuery / useRackLayoutsQueries / useUnitHardwareQuery
├── components/
│   ├── RackUnitHardwareModal.tsx         # [신규] 상세 Modal (DIFF-013)
│   ├── RackKeyValueTable.tsx             # [신규] 라벨-값 표(feature 내 재구성)
│   ├── RackDeviceBlock.tsx               # [수정] 클릭 가능(button) + gray colorKey
│   ├── RackUnitGrid.tsx                  # [수정] 슬롯 클릭 위임
│   ├── RackFrame.tsx                     # [수정] 서버 name·totalUnits, 랙별 로딩/오류
│   ├── RackViewport.tsx                  # [수정] 상태 4분기
│   ├── RackLayoutEmptyState.tsx          # [수정] 문구 2종(서버 0건 / 필터 0건)
│   └── RackLayoutToolbar.tsx             # [수정] 편집·PDF disabled (DIFF-017/018)
├── model/
│   ├── rackLayoutFilters.ts              # [수정] 필드명 API 정합 + 검색 인자 변경
│   ├── rackPresentation.ts               # [수정] assetType→colorKey + gray
│   ├── rackLayoutGeometry.ts             # [유지]
│   └── rackLayoutValidation.ts           # [유지] (대상만 API 응답으로)
├── types/rackLayout.ts                   # [수정] RackSummary·RackDevice·RackUnitHardware
└── repository/                           # [삭제] rackLayoutRepository.ts·fixtureRackLayoutRepository.ts

src/pages/asset/RackLayoutPage.tsx        # [수정] 훅 소비 + 선택 슬롯 상태 + 새로고침=invalidate
```

`src/app/router.tsx` 는 변경 없음(라우트·handle 동일).

## E. 검증 계획

quickstart S8~S12 (브라우저, 실 백엔드) + `npx tsc --noEmit -p tsconfig.app.json` + `npm run lint` + `npm run build`. 개발 서버는 `.env.local` 의 `VITE_DEV_PROXY_TARGET` 프록시를 사용한다(CORS 미허용 — 023 실측).

## F. 조회 전략 (2026-09-17 보강)

### F-1. 2단계 조회

1. `useRacksQuery()` — 무필터 `GET /api/v1/racks` 1회. 옵션·필터·랙 이름 검색의 단일 원천(DIFF-006).
2. 랙별 `GET /racks/{rackId}/layout` — **목록 성공 후에만** `enabled`. 일괄 endpoint 부재(DIFF-020).

### F-2. 동시 요청 제한 · 가시 영역 기반 조회 (DIFF-025)

무제한 병렬 금지. `useRackLayoutsQueries` 안에 **입장 큐(admission queue)** 를 둔다 — 새 라이브러리 없이 feature 내부 훅으로 구현한다.

- **요청 대상 결정(모드 2종)**
  | 모드 | 조건 | 대상 |
  |------|------|------|
  | 가시 영역 | 기본(장비명 검색어 없음) | 가로 뷰포트에 보이는 랙 + 좌우 여유 2개. `IntersectionObserver`(브라우저 API, 라이브러리 아님)로 판정 |
  | 전수 보강 | 검색어 입력 중 | 필터 통과 랙 **전체**. 완료 전까지 "결과 미확정" 안내 유지(Clarification 2026-09-17) |
- **동시 제한**: 대상 중 **최대 4개**만 `enabled=true`. 한 건이 성공/실패로 settle 되면 큐에서 다음을 입장시킨다. 이미 캐시된 랙은 큐를 소비하지 않는다.
- 한 번 조회한 layout 은 캐시에 남으므로 스크롤을 되돌려도 재요청하지 않는다(새로고침 무효화 시에만 재조회).
- 검색어를 지우면 전수 보강 모드를 종료한다 — **진행 중 요청을 강제 취소하지는 않는다**(이미 받은 데이터는 캐시로 유효).

### F-3. 응답 경합 방지

- 필터·검색이 **클라이언트 파생**이라 필터 변경으로 새 요청이 나가지 않는다 → 이전 응답이 최신 목록을 덮어쓰는 경합이 구조적으로 발생하지 않는다.
- layout 은 `rackId` 별 독립 query key 라 서로 덮어쓰지 않는다. 목록은 단일 key.
- 세션 경계(로그아웃 후 이전 응답)는 공통 `apiClient` 의 `StaleSessionError` 가 폐기한다(023).
- **전환 시 주의**: 서버 필터로 전환(DIFF-006 전환 조건)하면 필터 값을 query key 에 포함해야 하며, 그 전까지 필터를 key 에 넣지 않는다.

### F-4. 랙별 로딩·오류·재시도

- 랙 프레임 단위로 `pending | error | ready` 를 표시한다. 한 랙의 실패가 목록·다른 랙을 막지 않는다.
- 오류 랙에는 짧은 오류 문구 + **재시도 버튼**(해당 쿼리 `refetch()`). 전역 재시도는 목록 오류에만 둔다.
- 재시도 정책: `401/403/404`·`MappingError` 는 자동 재시도 없음, 그 외 1회(api-contract §5).

### F-5. 검색 범위 구분 (사용자에게 드러냄)

| 검색 대상 | 처리 위치 | 완전성 |
|-----------|-----------|--------|
| 랙 이름 | 클라이언트(목록 응답 전체) | **항상 전체** — 목록이 한 번에 오므로 누락 없음 |
| 장비명 | 클라이언트(조회된 layout) | layout 전수 보강 완료 시에만 확정. 미완료 중에는 안내 줄 표시 |
| 서버 검색 | **없음** | `/racks` 에 `keyword` 파라미터 부재(DIFF-008) |

## G. 배치 정규화 규칙

- **좌표**: `totalUnits` = 서버 값, **U1 = 최하단**, 화면 상단 = `totalUnits`(DIFF-024). 장비 높이 = `unitSize × UNIT_HEIGHT + (unitSize − 1) × UNIT_GAP`(기존 `geometry` 재사용, 수정 없음).
- **정규화**: 슬롯별 응답 → 연속 U + 동일 `unitId` 병합으로 장비 1건 생성(DIFF-010). 병합 구간 밖 점유 U 는 1U.
- **빈 슬롯**: `buildRackSegments` 가 장비 점유 범위에 empty 를 만들지 않는다(기존 동작 유지, FR-011).
- **오류 은폐 금지**: 이동·축소·임의 배치로 겹침을 "고치지" 않는다. `sanitizeRackDevices` 가 제외하고 `excludedUnitCount` 를 반환, 랙에 "표시할 수 없는 슬롯 N개" 경고(DIFF-023).
- **색**: 검증된 `assetType` 만 3색 매핑, 그 외는 **중립 회색**(`bg-gray-200` — 기존 Tailwind 토큰). 색으로만 의미를 전달하지 않도록 유형 문자열을 상세 Modal 에 원문 표기(DIFF-011).

## H. 장비 상세 (이번 범위 포함 — DIFF-013)

- 진입: 점유 장비 블록 클릭 → `selectedUnit { rackId, unitId, unit, assetName, rackName }`. **선택 시에만** `useUnitHardwareQuery(rackId, unitId)` 가 `enabled`.
- 경로 파라미터는 layout 응답의 `rack.id` 와 `units[].unitId` 를 그대로 전달한다(자산 id·배열 인덱스 사용 금지).
- 4상태 구분:
  | 상태 | 판정 | 표시 |
  |------|------|------|
  | 실시간 | `data` 있음 + `live === true` | 값 표, 수집 시각 문구 없음 |
  | 저장 스냅샷 | `data` 있음 + `live === false` | 값 표 + **"마지막 수집: {collectedAt}"** — 실시간으로 표현하지 않는다 |
  | BMC 미연동 | 200 + `data === undefined` | 안내 문구(오류 아님) |
  | 조회 오류 | 404/403/네트워크 | `role="alert"` 문구 + 재시도 |
- `collectedAt` 이 없는데 `live === false` 인 경우 "수집 시각 미상"으로 표기한다(값을 지어내지 않음).
- UI: innogrid `Modal`(720px) + feature 내 `RackKeyValueTable`. 쓰기 동작 없음.

## I. 기능 범위·토스트

- **3D**: 제외 유지(DIFF-021). `placement` 로 3D 를 만들지 않는다.
- **편집·PDF**: 지원 계약(쓰기·PDF endpoint)이 없으므로 **구현하지 않고** `disabled` 로 표시(DIFF-017/018). `assets/ingest` 전용 금지.
- **토스트**: 이 화면에는 mutation 이 없다 → 025 공통 토스트(`meta.toast`)를 **사용하지 않는다**. 목록 조회·layout 조회·새로고침 성공에 성공 토스트를 띄우지 않는다. 오류는 토스트가 아니라 **해당 영역의 인라인 오류 + 재시도**로 표시한다(랙별 격리를 위해). 향후 편집 API 가 생기면 그때 서버 성공 확인 후 공통 토스트를 붙인다.

## J. 차이 ID 주석 규약

`api-ui-differences.md` 의 ID 를 구현 파일 주석에 남긴다(FR-028·SC-011). 최소 배치:

| 파일 | 남길 ID |
|------|---------|
| `api/rackLayoutApi.ts` | 007, 009, 012 |
| `api/rackLayoutMapper.ts` | 004, 009, 010(미확정), 016, 023, 024 |
| `api/rackLayoutQueries.ts` | 006, 014 |
| `hooks/useRackLayoutQueries.ts` | 008, 020, **025** |
| `model/rackLayoutFilters.ts` | 005, 008 |
| `model/rackPresentation.ts` | 011 |
| `components/RackFrame.tsx` | 002, 004, 020, 023 |
| `components/RackUnitGrid.tsx`·`RackDeviceBlock.tsx` | 011, 013, 024 |
| `components/RackUnitHardwareModal.tsx` | 013, 014, 015, 016 |
| `components/RackViewport.tsx` | 008, 022 |
| `components/RackLayoutToolbar.tsx` | 017, 018, 019 |
| `pages/asset/RackLayoutPage.tsx` | 001, 006, 019, 025 |

## K. Complexity Tracking (추가분)

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| layout 입장 큐 + IntersectionObserver 직접 구현(`useRackLayoutQueries`) | TanStack Query v5 에 동시 실행 제한·가시 영역 연동 기능이 없고, 사용자 지시가 무제한 병렬을 금지 | ① 전부 `enabled` → 랙 수만큼 동시 요청(지시 위반) ② 동시성 라이브러리 설치 → 헌장 III·FR-022 위반. 브라우저 내장 API + 상태 큐로 충분 |
| 검색 시 전수 보강 모드 | 가시 영역 조회만으로는 장비명 검색이 확정되지 않음(Clarification 2026-09-17 과 충돌) | 장비명 검색 포기(기능 축소) 또는 부분 결과를 전체처럼 표시(사용자 지시 위반) |
