# Implementation Plan: 랙실장도 UI

**Branch**: `main` | **Date**: 2026-09-04 | **Updated**: 2026-11-19 (Phase 3 — 3D 운영 정보 패널, §N) · 2026-09-22 (3D 확장, §L·M) · 2026-09-17 (API 연동) | **Spec**: [spec.md](./spec.md)

> 2026-09-04 계획(아래 전체)은 **fixture 기반 UI 구현** 기준이며 T001~T023 으로 완료됐다. API 연동 계획은 **"## API 연동 계획 (2026-09-17)"** 절, 3D 확장은 **§L·M**, Phase 3 운영 정보 패널은 **§N** 이며, 각 범위에서 충돌 시 해당 절이 기준이다. Phase 3 데이터 원천은 `contracts/operational-data-contract.md`.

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


---

# L. 3D 확장 — 계획 개요 (2026-09-22, 명세·조사 갱신 단계 — 구현 전)

이 절은 범위 확장의 기술 방향만 고정한다. 상세 설계(컴포넌트 트리·자산 파이프라인·태스크)는 후속 `/speckit-plan` 재실행 또는 별도 증분 계획에서 확정한다. 기존 A~K 절과 T001~T044 는 보존한다.

## L-1. Technical Context (변경분)

- **신규 의존성(승인 후 설치)**: `three@0.186`, `@react-three/fiber@9.7`, `@react-three/drei@10.7`, `@types/three`(dev). 선택: `@react-three/postprocessing`+`postprocessing`, `gltfjsx`·`@gltf-transform/cli`(dev, 자산 파이프라인). 근거 research R-9·R-10.
- **렌더러**: WebGLRenderer(WebGL2 필수, 사전 검사). WebGPU 미채택.
- **자산**: `public/3d/{hdri,models,textures,decoders}/` 셀프호스팅. 출처·라이선스는 research R-12, 매니페스트 data-model §21.
- **번들**: 3D 패널 `React.lazy` 청크. 2D 초기 번들 불변(SC-015).
- **Testing**: 자동화 하네스 없음 — quickstart 확장(ui-contract §11.7) + 브라우저 실측(프레임 시간·Network 총량). 다중 랙은 재현 데이터.

## L-2. Constitution Check (재점검)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS(부재 판정) | innogrid 에 3D/캔버스 컴포넌트 없음(46종 목록·exports). 탭은 기존 tablist 유지(R-14-1). 3D 위 오버레이 문구·버튼은 innogrid `Loading`·`Button`·`Tooltip` 사용, 캔버스 내부 렌더만 라이브러리 |
| II. Spec-Driven | PASS | API 재확인으로 기하 정보 부재를 실측(R-8·DIFF-026~030), 추측 대신 표현용 기본값 + 표기. 라이브러리·자산 근거는 공식 문서·registry·라이선스 원문 |
| III. Reuse Before Creation | **조건부** | 새 패키지 3~4개 — 사용자가 도입을 허용했고(범위 변경), 설치 전 승인을 받는다(FR-040). 데이터·좌표계·Modal·필터는 전부 재사용 |
| IV. Type Safety | PASS | `@types/three`, 파생 타입 §16~§21 명시. 자산 매니페스트 타입 |
| V. Minimal Scope | PASS | 3D 조회·탐색만. 편집·전원·PDF·뒷면·배선·층 평면 제외 |

**Complexity Tracking(추가)**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| 3D 렌더링 라이브러리 3종 도입 | 사진급 PBR·IBL·glTF·인스턴싱·피킹을 직접 WebGL 로 구현하는 것은 비현실적 | CSS 3D transform/SVG 아이소메트릭 — PBR·그림자·모델 불가, "튜토리얼 수준" 에 해당해 FR-030 위반 |
| 자산 파이프라인(Draco/KTX2) | 용량 예산 15MB(FR-039) 충족 | 비압축 GLB/PNG — 모델 1종 수 MB, 텍스처 수십 MB 로 초과 |

## L-3. 별도 과제 분리 (사용자 지시)

| 과제 | 산출물 | 의존 |
|---|---|---|
| A. 라이브러리 도입 | 승인 → 설치 → 3D 청크 스켈레톤(Canvas·조명·카메라·폴백) | R-10 |
| B. 고품질 자산 확보 | 랙 프레임 1 + 범용 장비 6종 GLB(Draco/Meshopt·KTX2), HDRI 1k, 매니페스트. **모델별 라이선스 확인 필수, 유료 승인 필요** | R-12 — A 와 병행 가능(개발 중 임시 박스 허용, 최종 표현 불가) |
| C. 장면 조립 | `buildRack3dScene`·`placeRacks`·`modelKeyForDevice`·`Rack3D`·`Device3D`·툴팁·범례·Modal 연결 | A, B |
| D. 검증 | ui-contract §11.7, SC-012~018 | C |

## L-4. 구조(예정 — 파일은 후속 단계에서 생성)

```text
src/features/rack-layout/
├── model/rack3dDefaults.ts            # [신규] 표현용 기본값(EIA-310)
├── model/rackLayoutGeometry.ts        # [확장] unitToLocalY·unitsToHeight
├── model/rackPresentation.ts          # [확장] modelKeyForDevice
├── model/rack3dScene.ts               # [신규] buildRack3dScene·placeRacks (순수)
├── components/RackLayoutTabs.tsx      # [개정] value/onChange, 3D 활성
├── components/three/                  # [신규, lazy 청크]
│   ├── Rack3dPanel.tsx                #   Canvas·조명·컨트롤·폴백·범례
│   ├── Rack3d.tsx / Device3d.tsx      #   인스턴스·LOD·hover/click
│   └── Asset3dLoader.ts               #   useGLTF 경로·디코더 설정
└── hooks/useWebGLSupport.ts           # [신규]
public/3d/{hdri,models,textures,decoders}/ + manifest.json
```


---

# M. 3D 확장 상세 계획 (2026-09-22 — clarify 5건 반영, 구현 전)

**Spec**: [spec.md](./spec.md) 「2026-09-22 범위 확장」 + Clarifications Session 2026-09-22(clarify) | **Research**: R-8~R-17 | **Data Model**: §16~§21 | **Contracts**: [contracts/3d-view-contract.md](./contracts/3d-view-contract.md), [contracts/ui-contract.md](./contracts/ui-contract.md) §11 | **Quickstart**: S14~S22

L 절(개요)은 유지하고 이 절이 실행 계획이다. 기존 A~K 절·T001~T044 는 보존한다.

## M-1. Summary

3D 탭을 활성화하고, 2D 와 같은 `RackLayout[]` 입력에서 파생한 `Rack3dScene` 을 **three.js + React Three Fiber + drei** 로 렌더한다. 단일 장면 + 포커스 모드, 360° 카메라, High/Standard 2단계 품질, 유형별 범용 glTF 모델(전·후면 형상 포함), EIA-310 표현용 기본값, CC0/CC-BY 자산 셀프호스팅. 편집·전원·PDF·케이블·로고·LED 는 만들지 않는다.

핵심 설계 판단 6가지:

1. **3D 는 lazy 청크 1개**(`components/three/`). 2D 초기 번들은 바이트 단위로 불변(SC-015).
2. **좌표계는 순수 함수 1곳**(`rackLayoutGeometry` 확장) — 2D 세그먼트와 3D 월드 좌표가 같은 `startUnit`·`unitSize` 를 읽는다(FR-031·047).
3. **표현용 기본값은 `rack3dDefaults.ts` 한 파일**, 데이터 타입에 섞지 않는다(FR-033, data-model §16).
4. **범용 모델 키는 `rackPresentation.modelKeyForDevice`** — `colorKeyForAssetType` 옆에 두어 유형 집합을 한 곳에서 관리(FR-032, §18).
5. **카메라는 drei `CameraControls`**(camera-controls v3) — `fitToBox(mesh, true)`·`setLookAt(…, true)` 로 포커스 모드 전환(≤1초, `smoothTime`), `min/maxDistance`·`maxPolarAngle` 로 범위 제한(FR-035). `OrbitControls` 대신 선택한 이유는 부드러운 전환 API 내장.
6. **품질 2단계는 상태 1개(`qualityTier`)로 전 씬 파생** — `useDetectGPU`(초기값) + `PerformanceMonitor`(하향 폴백) + 수동 토글. 그림자·dpr·LOD 거리를 이 값에서만 읽는다(FR-037, SC-024).

## M-2. Technical Context (변경분)

- **신규 패키지(설치 승인 필요, Constitution III)**: `three@^0.186`, `@react-three/fiber@^9.7`, `@react-three/drei@^10.7`, `@types/three`(dev). **후처리는 1차 제외**. 자산 파이프라인 도구(dev, 선택): `@gltf-transform/cli`(Draco/Meshopt/KTX2/prune), `gltfjsx`.
- **peer 확인**: fiber `react >=19 <19.3` ↔ 설치 19.2.8 ✅. React 19.3 업그레이드 시 fiber 릴리스 확인(R-15-2).
- **렌더러**: `WebGLRenderer`(R3F 기본), `toneMapping: ACESFilmic`, `outputColorSpace: srgb`. WebGL2 사전 검사 `three/addons/capabilities/WebGL.js`.
- **자산 호스팅**: `public/3d/{hdri,models,textures,decoders}/` + `public/3d/manifest.json`. Draco/Basis 디코더는 `node_modules/three/examples/jsm/libs/{draco/gltf,basis}` 복사(설치 후 수행). 외부 CDN 0(FR-038).
- **성능 측정**: Chrome Performance 패널 + `PerformanceMonitor` `fps` 로그(개발 모드 한정). 기준 장면은 개발용 다중 랙 응답 재현(T044 와 동일 제약).
- **Storage**: 없음. `qualityTier` 수동 선택은 세션 내 지역 state(영속 요구 없음 — spec 미정의라 저장하지 않음).

## M-3. Constitution Check (재점검 — Phase 1 후 PASS)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS(부재 판정) | innogrid 46종·exports 에 3D/캔버스 없음. 캔버스 **바깥** UI(탭·범례 패널·품질 토글·폴백 안내·로딩)는 innogrid `Tabs`(재검토 R-14-1 → 카드형 불일치로 기존 tablist 유지), `Button`, `Tooltip`, `Loading`, `Badge`(품질 단계 표시) 사용. 캔버스 **안** 오버레이(랙 상태·툴팁)만 drei `Html` — 내용은 Tailwind 텍스트. 세그먼트 토글은 innogrid `RadioGroupButton`/`SelectButton` 후보 → 구현 시 d.ts 확인 후 확정(미검증 사용 금지) |
| II. Spec-Driven | PASS | API 기하 정보 부재 실측(R-8), 기본값·범용 모델·범례 규칙(DIFF-026~030), 라이브러리 API 는 공식 문서·소스로 검증(R-17). 시각 기준 FR-042~048 이 자산 채택 기준 |
| III. Reuse Before Creation | 조건부 PASS | 새 패키지 3(+1 dev) — 사용자 범위 변경으로 허용, **설치 전 승인**(FR-040). 데이터·훅·좌표계·Modal·필터·상태 분기 전부 재사용 |
| IV. Type Safety | PASS | `@types/three`, §16~§21 타입, 매니페스트 스키마. `any` 없음. 모델 로딩 실패는 `isFallback` 상태로 노출(빈 catch 금지) |
| V. Minimal Scope | PASS | 3D 조회·탐색만. 편집·전원·PDF·케이블·로고·LED·뒷면 실장·층 평면 제외. 2D 코드 변경은 탭 상태·페이지 배선 2곳 |

**Complexity Tracking(추가)** — L-2 표 유지 + 1건: `CameraControls`(camera-controls) 채택 — `OrbitControls` 는 부드러운 fit/lookAt 전환 API 가 없어 포커스 모드(≤1초 애니메이션)를 직접 보간해야 함 → 라이브러리 내장 전환 사용이 더 단순.

## M-4. 라이브러리 API ↔ 요구 매핑 (R-17 검증 완료)

| 요구 | API | 검증 |
|---|---|---|
| 포커스 모드(FR-035, SC-023) | `CameraControls` ref `.fitToBox(rackMesh, true, {padding})` / `.setLookAt(px,py,pz,tx,ty,tz,true)`, `smoothTime` 0.25s 기본 → ≤1초 | drei docs + camera-controls README |
| 카메라 범위(FR-035) | `minDistance`·`maxDistance`·`maxPolarAngle`(<π/2 로 바닥 아래 금지)·`setBoundary(box3)` props/메서드 | 동일 |
| 360°(FR-033·044) | `minAzimuthAngle/maxAzimuthAngle` 미설정 | 동일 |
| GPU 티어 초기값(FR-037) | `useDetectGPU()`(Suspense, Canvas 밖 사용 가능) → `tier 0~1 또는 isMobile` = Standard, `tier ≥2` = High | drei docs |
| 성능 폴백(FR-037) | `<PerformanceMonitor onDecline flipflops={3} onFallback>` → Standard 로 하향(자동 상향은 하지 않음 — 깜빡임 방지) | drei docs |
| 카메라 이동 중 dpr 축소 | `<AdaptiveDpr />` + `CameraControls regress` | drei docs |
| hover 하이라이트(FR-035) | 인스턴스 mesh 자식 `<Outlines>`(`<instancedMesh>` 지원 명시) 또는 emissive 강조. 후처리 없음 | drei docs |
| 장비 인스턴싱(FR-037) | `Instances`/`Instance`(per-instance `onPointerOver`·`onClick`·`color` 지원) 또는 `Merged`(GLTF 노드) — 모델 키 6종 × 각 1 draw call | drei docs |
| LOD(FR-037) | `<Detailed distances>` — **`Instances` 내부 동작은 미검증** → LOD 는 랙 단위(랙 전체를 고/저폴리 2세트로 `Detailed`)로 적용, 장비 인스턴스는 거리별 `range` 조정 | drei docs(제한 기록) |
| 모델 로딩(FR-038) | `useGLTF(path, '/3d/decoders/draco/', true, loader => loader.setKTX2Loader(ktx2))`, `useGLTF.preload` | drei docs |
| HDRI(FR-030·046) | `<Environment files="/3d/hdri/studio_small_03_1k.hdr" background={false} />` | drei docs(preset 금지) |
| 그림자(FR-046) | High: `directionalLight castShadow` + `ContactShadows frames={1}` / Standard: `ContactShadows` 만 | drei docs |
| 로딩 진행(US9-12) | `useProgress()` → 캔버스 밖 innogrid `Loading` + 퍼센트 | drei docs |
| 오버레이(랙 상태·툴팁) | `<Html center distanceFactor>` | drei docs |
| WebGL2 검사(SC-018) | `WebGL.isWebGL2Available()` | three docs |

## M-5. 컴포넌트·모듈 설계

```text
RackLayoutPage
├── RackLayoutTabs value={'2d'|'3d'} onChange          # [개정] 3D 활성, tablist 유지
├── RackLayoutToolbar (변경 없음)
├── RackViewport (2D, 변경 없음)          ← value==='2d' 일 때 표시(언마운트 대신 hidden — 스크롤 유지)
└── <Suspense fallback={<Rack3dLoading/>}>
    └── Rack3dPanel (React.lazy)          ← value==='3d' 일 때 마운트. 최초 1회 이후 hidden 으로 유지(카메라 보존)
        ├── useWebGLSupport() → unsupported → Rack3dUnsupported (innogrid Button "2D 로 보기")
        ├── useQualityTier() = useDetectGPU 초기값 + 수동 override + PerformanceMonitor 폴백
        ├── Rack3dLegend (범례 문구 4종 + 품질 토글 + attributions)
        └── <Canvas shadows={tier==='high'} dpr={tier==='high'?[1,2]:[0.75,1]} gl={{toneMapping:ACES}}>
            ├── <Environment files> / <directionalLight castShadow={high}> / <ContactShadows frames={1}>
            ├── <CameraControls ref makeDefault minDistance maxDistance maxPolarAngle regress>
            ├── <AdaptiveDpr/> <PerformanceMonitor …/>
            ├── <Bvh> 
            │   └── scene.racks.map → <Rack3d placement layout focused dimmed onFocus>
            │       ├── <Detailed distances=[0, farLod]> RackFrame(high) / RackFrame(low)
            │       ├── devices.map → <Device3d>(Instance of modelKey) hover→Outlines, click→onSelectDevice
            │       └── <Html> 랙 상태(로딩·오류·재시도·excludedUnitCount 경고)
            └── <Preload all/>
```

- **모델 계층**(순수 함수, React 밖): `rack3dDefaults.ts`(§16), `rack3dScene.ts`(`placeRacks`·`buildRack3dScene`, §17·§19), `rackLayoutGeometry.ts` 확장(`unitToLocalY`·`unitsToHeight`), `rackPresentation.ts` 확장(`modelKeyForDevice`, §18).
- **자산 계층**: `components/three/assets.ts` — 모델 키 → 경로, `useGLTF.setDecoderPath`, KTX2 로더 1회 생성, `manifest.json` 타입(§21).
- **상태**: `activeTab`(페이지), `focusedRackId`·`hoveredUnitId`·`qualityTier`·`renderSupport`(3D 패널 지역, §20). `selectedUnit` 은 기존 페이지 state 공유.

## M-6. 자산 과제 B — 확보·파이프라인·수용 기준

| 단계 | 내용 | 산출 |
|---|---|---|
| B-1 후보 조사 | Sketchfab "server rack"/"rack server" **CC0 우선, CC-BY 차선**, Downloadable. 후보별 라이선스·폴리 수·텍스처 수/해상도·로고/LED 포함 여부·전후면 형상 유무를 검토표에 기록 | `research.md` R-12-5 검토표 |
| B-2 수용 판정 | FR-042(구조)·043(전면)·044(후면)·045(재질 3종 PBR 맵)·048(로고·LED 없음 또는 제거 가능) 체크. 미달 항목은 자체 수정(텍스처 중립화) 가능 여부 판단 | 채택/기각 + 사유 |
| B-3 폴백 제작 | 적합 모델 없는 키는 **파라메트릭 제작** — EIA-310 치수 박스 + ambientCG `Metal0xx`/`SheetMetal00x`/`Plastic0xx` 재질, 전면 베이·이어·통풍 타공은 노멀/알베도 텍스처로 표현 | GLB |
| B-4 최적화 | `gltf-transform`: `prune`·`dedup`·`weld`·`draco`(또는 `meshopt`)·`resize 1024`·`ktx2`(UASTC/ETC1S). 모델 1종 ≤ 2MB, 총 ≤ 15MB | 압축 GLB + KTX2 |
| B-5 등록 | `public/3d/manifest.json`(경로·kind·source·license·attribution·bytes) 갱신, R-12 표 동기화 | SC-017 |
| B-6 승인 안건 | 무료 범위에서 SC-013·019~022 미달이 확인될 때만 유료 후보를 정리해 **별도 승인 요청**. 승인 전 구매·사용 없음 | 안건 문서 |

**자산 목록(목표)**: `rack-frame-42u`(고/저폴리 2세트), `server-1u`·`server-2u`·`server-4u`·`switch-1u`·`storage-4u`·`blank`(각 전후면 형상), HDRI `studio_small_03_1k.hdr`, 재질 텍스처 KTX2, 디코더 wasm.

## M-7. 품질 단계 매트릭스 (FR-037·SC-024)

| 항목 | High | Standard |
|---|---|---|
| 초기 선택 | `useDetectGPU` tier ≥ 2 & !isMobile | tier ≤ 1 또는 isMobile 또는 `PerformanceMonitor` 폴백 |
| 그림자 | `directionalLight castShadow`(shadow map 2048) + `ContactShadows` | `ContactShadows` 만 |
| dpr | `[1, 2]` + `AdaptiveDpr` | `[0.75, 1]` + `AdaptiveDpr` |
| LOD 거리 | `Detailed distances=[0, 12m]` | `[0, 6m]` |
| HDRI | 1k, 반사 전체 | 1k, `environmentIntensity` 동일(반사 유지 — 재질 구분 SC-022 필요) |
| 후처리 | 없음(1차) | 없음 |
| 목표 | p95 ≤ 16.7ms | p95 ≤ 33ms |

전환 시 `Canvas` 재마운트 금지 — `shadows`·`dpr` 은 props 변경으로 반영, 카메라·선택 유지(SC-024).

## M-8. 검증 계획 (quickstart S14~S22 요약)

| 시나리오 | 검증 |
|---|---|
| S14 탭 전환·상태 유지 | 3D↔2D 전환 시 필터·검색·선택·스크롤·카메라 유지 |
| S15 좌표 일치 | 랙별 장비 `startUnit`·`unitSize` 2D/3D 대조표 100%(SC-012) |
| S16 시각 품질 | 클로즈업 스크린샷 검토표 — 구조·전면·후면·재질·반사·그림자(SC-013·019~022) |
| S17 포커스 모드 | 20회 클릭 → 이동 ≤1초·복귀 100%(SC-023) |
| S18 성능 | 기준 장면(재현 데이터) High/Standard p95, 첫 프레임 ≤3초(100Mbps 스로틀), Network 총량 ≤15MB·동일 출처만(SC-014·FR-038) |
| S19 품질 토글 | 자동 선택 표시, 수동 전환 시 상태 유지(SC-024) |
| S20 폴백 | WebGL 비활성 Chrome 플래그 → 안내 + 2D 복귀(SC-018) |
| S21 금지 항목 | 케이블·로고·모델명·점등 LED·"재현" 문구 0건(SC-016·FR-048) |
| S22 자산 매니페스트 | `public/3d/**` 파일 ↔ manifest ↔ R-12 표 1:1, 2D 초기 번들 크기 비교(SC-015·017) |

정적 게이트: `npm run lint` → `npm run build`(3D 청크 분리 확인) → 위 시나리오.

## M-9. 위험·완화

| 위험 | 완화 |
|---|---|
| 무료 모델이 품질 기준(FR-043~045) 미달 | B-3 파라메트릭 폴백 → 그래도 미달이면 B-6 승인 안건 |
| `Detailed` 와 `Instances` 조합 미검증 | LOD 를 랙 프레임 단위로 한정, 장비는 `range`/거리 컬링 |
| fiber `react <19.3` | 업그레이드 전 fiber 릴리스 확인 |
| 다중 랙 실데이터 없음 | 재현 응답으로 성능 측정, 실데이터 확보 시 재검증(T044 연계) |
| 자산 총량 초과 | KTX2 해상도 512 하향, 저폴리 세트 공유 |
| CC-BY 표기 누락 | 매니페스트 `attribution` 필수 필드 → 범례 자동 렌더 |

## M-10. 단계(태스크 분해는 `/speckit-tasks`)

1. **승인·설치** — 패키지 4종 승인 → 설치 → 디코더 복사 → WebGL 검사·빈 Canvas·폴백(청크 분리 확인)
2. **모델 계층** — defaults·geometry 확장·modelKey·scene 순수 함수
3. **탭·페이지 배선** — tablist 활성, 3D lazy 마운트·hidden 유지
4. **자산 과제 B** — B-1~B-5 (2·3 과 병행, 임시 박스 허용)
5. **장면 조립** — 조명·HDRI·카메라·Rack3d·Device3d·hover/click·Html 상태·범례
6. **품질 2단계·성능** — tier 파생, PerformanceMonitor, LOD, Preload
7. **검증** — S14~S22, R-12·manifest 동기화, 문서 갱신


---

# N. Phase 3 — 3D 운영 정보 패널 계획 (2026-11-19, 구현 전)

**보존**: 2026-09-04 계획(§Summary~K)·API 연동(§A~K)·3D 확장(§L·M)과 T001~T116 은 그대로다. 이 절은 **US10·FR-051~068·SC-028~039** 만 다루며 태스크는 `/speckit-tasks` 에서 **T117 부터** 이어 붙인다. 충돌 시 이 절이 Phase 3 범위에서 기준이다.

## N-1. Summary

3D 탭 오른쪽에 **운영 정보 패널**(선택 없음/랙/장비 3단계)을 붙인다. 데이터 원천을 **Tier A(랙 API 3종 — 확정) / B(노드 최근값·알람 — 연결 키·권한 확인 전 비활성) / C(소비 전력·팬·요약 집계 — 백엔드 선행)** 로 나눠, A 만 확정 기능으로 구현하고 B 는 어댑터·UI 까지 만들되 상수 1곳(`OPERATIONAL_LINK_SOURCE`)으로 잠근다. 선택 모델(`selectedTarget`)을 페이지로 승격해 기존 포커스 모드·하드웨어 Modal 과 통합하고, 운영 정보는 **선택 대상에 대해서만 지연 조회**하며 섹션 단위로 격리한다. 3D 장면 모델·형상·2D 는 수정하지 않는다.

## N-2. Technical Context (변경분)

| 항목 | 내용 |
|---|---|
| 신규 의존성 | **없음**. innogrid `MultiAccordion`·`Badge`·`Progress`·`Skeleton`·`Tooltip`·`Button`·`IconButton`(설치 0.0.54 d.ts 확인) |
| 데이터 원천 | Tier A: `GET /racks`·`/layout`·`/hardware`(기존 api 모듈). Tier B: `GET /scheduler/nodes/{nodeId}`, `GET /monitoring/alarms/histories`(features/alarm `fetchHistories` 재사용). Tier C: 없음 — `operational-data-contract.md` |
| 실측 상태 | **미실측**(계정 부재). 문서 기준 설계 + 스텁 검증. 실측 필요 항목 research R-27 |
| 상태 | `selectedTarget`(페이지), 섹션별 TanStack Query, 패널 접힘(지역), 60s 틱(페이지 effect) |
| 성능 목표 | 패널 열림 상태 High p95 ≤16.7ms(SC-035). 패널 조회는 R3F 렌더 루프 밖(일반 React) |
| 제약 | 추정·보간·임계 판정 금지(FR-063), 전체 랙 상세 선제 호출 금지(DIFF-036), R3F 내부에 정보 패널 금지, 형상·2D 무수정(SC-036), feature 간 import 는 features/alarm 의 api/components 만(선례) |

## N-3. Constitution Check (재점검)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 패널 전부 설치 컴포넌트(MultiAccordion·Badge·Progress·Skeleton·Button·IconButton·Tooltip·Modal). 직접 구현은 섹션 레이아웃(Tailwind 구조)과 키-값 표 재사용뿐. 신선도 줄·사유 문구는 텍스트 |
| II. Spec-Driven | PASS | 명세 B-1~B-6 을 R-20~R-27 로 조사, 부재 API 는 Tier B/C 로 분리해 확정 기능으로 넣지 않음. spec 과의 1건 충돌(FR-062 선택 없음 집계)은 DIFF-036 으로 기록하고 spec 에 개정 주석 |
| III. Reuse | PASS | `useUnitHardwareQuery`·`rackLayoutKeys`·`shouldRetry`·`RackKeyValueTable`·`useAvailableHeight`·`CONCURRENCY_LIMIT`·alarm `fetchHistories`/`AlarmLevelBadge`/`LEVEL_LABELS`·`formatHistoryDateTime`·`useWidgetQuery` 선례·ResourceExplorerPage 60s 패턴 |
| IV. Type Safety | PASS | `SelectedTarget`·`HealthLevel`·`DataFreshness`·`DeviceHealthReading`·`SectionResult<T>` 명시(data-model §22~28). null 보존, 0 변환 금지 |
| V. Minimal Scope | PASS(1건 경계 확장 기록) | 010 알람 화면 URL 초기 필터(DIFF-039)·alarm mapper 2필드(DIFF-038)는 clarify Q9·Q4 결정에 따른 최소 가산. 3D 형상·2D·layout 조회 로직 무수정 |

**Post-Design Re-check**: PASS — Tier C 기능을 구현 목록에서 제외했고, Tier B 는 잠금 상수로 "확정처럼" 동작하지 않는다.

## N-4. 데이터 원천 Tier 와 폴백 (사용자 지시 — 확정/조건부/선행 분리)

| Tier | 섹션 | 활성 조건 | 비활성 시 표시 |
|---|---|---|---|
| A 확정 | 용량·전력 용량·장비 수·유형 분포·장비 상태(4단계)·전원·수집 시각·신선도 | 없음(구현 즉시) | — |
| B 조건부 | 장비 온도·소비 전력·전력 용량(W)(`scheduler/nodes`), 활성 알람(`alarms/histories`) | ① layout 에 `nodeId`/`resourceId` 제공(R-27-1) ② 태그 권한 실측(R-27-3) → `OPERATIONAL_LINK_SOURCE='layout.nodeId'` 전환 + DTO optional 필드 | `unavailable('not-linked')` "대상 연결 정보 미제공(서버 미지원)" |
| C 선행 | 랙 소비 전력, 팬 속도·센서 목록, 랙 집합 요약 집계, 노드 수집 시각 | 백엔드 신규 필드/endpoint | `unavailable('not-provided')` "서버 미제공" / 집계는 레이아웃 파생값만 |

- Tier B 활성화는 **코드 1줄(상수) + DTO 필드 추가 + 실측 기록** 이며 UI·훅·매핑은 미리 완성한다. 스텁 검증(S31·S32)으로 UI 는 검증하되 "실데이터 검증" 으로 보고하지 않는다.

## N-5. 조회 전략

1. **지연 조회**: `selectedTarget` 이 바뀔 때만 해당 대상의 섹션 쿼리 `enabled`. none 단계는 네트워크 호출 0(레이아웃 캐시 파생).
2. **랙 단계 상태 집계**: 그 랙 `devices.filter(bmcEndpointId !== null)` 만 `useQueries`(`rackLayoutKeys.hardware`), 동시 4(큐 선례), `staleTime 60s`. 미연동 장비는 호출 없이 `bmc-not-linked`. 진행 `n/N`.
3. **none 단계 상태 건수**: 캐시(`queryClient.getQueriesData(['rack-layout','hardware'])`)에 있는 랙만 합산 + "n/N 랙 조회됨" — 선제 호출 없음(DIFF-036).
4. **장비 단계**: hardware 1건 + (Tier B 활성 시) node 1건 + alarms 1건. 서로 독립 쿼리.
5. **격리**: 섹션 훅은 각자 `SectionResult` 반환, 실패는 `error`+이전 값 유지. `layouts`·Canvas 는 섹션 결과를 구독하지 않는다(FR-061).
6. **자동 갱신**: `RackLayoutPage` effect — `activeTab==='3d' && selectedTarget.kind!=='none'` 일 때 `setInterval(60s)`, 틱마다 `document.visibilityState==='hidden'` 스킵, 선택 대상 키만 `invalidateQueries`. 탭 복귀(`visibilitychange`→visible 또는 2D→3D)시 즉시 1회. 레이아웃·집계 키는 제외(FR-066).
7. **경과 시간**: 패널 전용 60s 틱 state(`now`) 로 `elapsedLabel` 재계산 — 네트워크 없음.

## N-6. 컴포넌트·모듈 설계

```text
RackLayoutPage                                   # selectedTarget 승격, 60s 갱신 effect, onOpenHardware
└── Rack3dPanel (lazy, hidden 토글 유지)
    ├── useWebGLSupport / useQualityTier (불변)
    └── <div class="flex" style={{height: available}}>          # useAvailableHeight 를 행에 적용
        ├── Rack3dWorkspace (flex-1, min-w-0)
        │   ├── Rack3dToolbar (복원 — 전체 보기·시점 초기화·품질·도움말 + 패널 접기)
        │   ├── Rack3dCanvas  (기존 <Canvas> + Rack3dScene 조립 분리 — 형상 코드 무수정)
        │   │     Rack3dScene onFocusRack → select(rack) / onSelectDevice → select(device)
        │   └── Rack3dSelectionOverlay (선택 대상 한 줄 + 해제 — DOM 오버레이)
        └── RackOperationsPanel (w-[360px], overflow-y-auto, 접힘 시 미렌더)
            ├── OpsPanelHeader (단계 제목·뒤로·하드웨어 상세·마지막 갱신·새로고침)
            └── MultiAccordion
                ├── AggregateOverview   (none)   ← CapacitySummary + 구성 + HealthSummary(캐시 합산)
                ├── RackOverview        (rack)   ← 위치 6필드
                ├── DeviceOverview      (device) ← 이름·유형·U·BMC 연동
                ├── CapacitySummary              ← RackCapacitySummary
                ├── HealthSummary                ← HealthCounts + Progress(n/N) | 장비: Badge+원문+전원+FreshnessLine
                ├── PowerSummary                 ← 용량(kW/W)·소비(W) 분리 라벨
                ├── SensorReadingList            ← SensorReading[] | unavailable
                └── ActiveAlarmList              ← ActiveAlarmSummary | unavailable, "알람 화면에서 보기"
            공통: SectionFrame(status→Skeleton/alert+재시도/unavailable 한 줄), FreshnessLine, HealthBadge, UnavailableNotice
```

**모듈(React·three 무의존)**
- `types/rackOperations.ts` — §22~28 타입.
- `model/rackOperationsPresentation.ts` — `HEALTH_BY_REDFISH`, 배지 색·라벨 맵, 사유 문구 맵.
- `model/rackOperationsSummary.ts` — `summarizeRackCapacity`·`aggregateCapacity`·`summarizeComposition`·`countHealth`·`toDeviceHealthReading`·`elapsedLabel`·`isActiveAlarm`·`toActiveAlarmSummary`.
- `model/operationalLink.ts` — `OPERATIONAL_LINK_SOURCE`·`resolveNodeId`(Tier B 잠금).
- `model/rackOperationsSelection.ts` — `selectRack/selectDevice/stepUp/reconcileSelection(selected, visibleRacks)` 순수 전이.
- `api/rackOperationsApi.ts` — `fetchNodeSnapshot(nodeId)`(Tier B), DTO `NodeSnapshotResponse`(사용 필드만 optional). 알람은 `features/alarm/api/alarmApi.fetchHistories` 직접 사용.
- `api/rackOperationsMapper.ts` — `mapNodeSnapshot`→`SensorReading[]`+전력, `mapActiveAlarms`(alarm 뷰모델 → `ActiveAlarmSummary`).
- `api/rackOperationsQueries.ts` — `rackOperationsKeys`, 재시도 규약 재사용.
- `hooks/useRackOperations.ts` — `useRackHealthAggregate(rackId)`, `useDeviceOperations(target)`, `useAggregateFromCache(racks)`, `useElapsedNow()`; 각 섹션 `SectionResult`.
- 기존 수정: `api/rackLayoutApi.ts`(`RackLayoutResponse.powerCapacityKw?`), `rackLayoutMapper.ts`·`types/rackLayout.ts`(§27 보존 필드), `rack3dHelpContent.ts`(패널 섹션), `Rack3dPanel.tsx`(분할), `RackLayoutPage.tsx`(선택·갱신), `features/alarm/api/alarmMapper.ts`+`types/alarm.ts`(`status`·`inhibited`), `pages/observability/AlarmPage.tsx`·`AlarmHistoryPanel.tsx`(URL 초기 필터, DIFF-039).

**경계**: `features/rack-layout → features/alarm`(api·components·model/labels) 단방향 import 허용(resource-explorer 선례). 역방향·`shared/` 승격 없음. three import 경계(`components/three/**`)는 그대로 — 패널 컴포넌트는 `components/operations/**` 에 두고 three 를 import 하지 않는다(grep 게이트 T108 확장).

## N-7. 선택 모델 통합

- `focusedRackId` state 제거 → `selectedTarget.kind!=='none' ? rackId : null` 파생. 포커스 애니메이션·dim·"전체 보기" 는 기존 `Rack3dScene` 코드 그대로 입력만 바뀐다.
- `DeviceInstances.onSelect` 는 페이지 `handleSelectTarget(device)` 로 연결(3D), 2D 의 `handleSelectDevice`(Modal) 는 유지. 패널 "하드웨어 상세" → `setSelectedUnit`.
- `reconcileSelection` 을 `filteredRacks` 변경 시 적용 → 이탈 시 none + 안내(`role="status"` 1회).

## N-8. 검증 계획 (quickstart S27~S33)

| 시나리오 | 검증 |
|---|---|
| S27 단계 전이 | 20회 전이·포커스 일치·≤0.5s, 필터 이탈 처리(SC-028) |
| S28 용량 | 슬롯 집계 = 2D, 서버 불일치 표기, totalUnits 0(SC-029) |
| S29 상태·신선도 | 6종 스텁 배지·사유·호출 0건(미연동)·경과 시간 갱신(SC-033) |
| S30 격리 | 섹션별 실패 주입, fps·카메라·layout 불변(SC-032) |
| S31 센서·전력 *(Tier B 검증 빌드)* | 온도·전력 W, 수집 시각 미제공, 팬 없음, 기본 빌드 unavailable |
| S32 알람 *(Tier B 검증 빌드)* | 활성 판정·확인됨·403 표면화·알람 화면 이동 URL·010 불변(SC-038·039) |
| S33 갱신·레이아웃·회귀 | 60s 3회/0회/복귀 1회, 캔버스 ≥700px·카메라 불변, p95, diff 0, 금지 문구 0(SC-034~037·030) |

정적 게이트: `npx tsc --noEmit -p tsconfig.app.json` → `npm run lint` → `npx vite build`(2D 번들 불변, 3D 청크에 패널 포함) → three import grep(`components/operations/**` 0건).

## N-9. 위험·완화

| 위험 | 완화 |
|---|---|
| 연결 키(R-27-1)가 영구히 안 옴 → 센서·알람이 항상 "미제공" | Tier 분리로 A 만으로 가치(용량·상태·신선도) 성립. 백엔드 요청 6건 DIFF 말미에 기록 |
| `health` 값이 표준 3값이 아님 | `unknown`+원문 안전 경로, 매핑 표만 갱신 |
| 랙 장비 42건 hardware 조회가 BMC 지연으로 느림 | 동시 4·진행 n/N·섹션 격리, BMC 미연동 장비 호출 생략. 60s 갱신은 선택 장비만 |
| 알람 403(09-15) | `fetch-failed` 표면화, 권한 실측 전 Tier B 잠금 |
| 툴바 복원이 기존 레이아웃·높이 계산에 영향 | S26 재수행(캔버스 높이·카메라 유지) |
| alarm mapper 변경이 010 화면 회귀 | 가산 필드만, 010 quickstart 알람 목록 시나리오 재수행 |
| `MultiAccordion` 내부 스크롤·접근성 | 설치 d.ts 로 props 확인 완료, 키보드 탐색 S27 포함 |

## N-10. 단계 (태스크 분해는 `/speckit-tasks`, T117~)

1. **기반** — 타입·프레젠테이션·요약 순수 함수·선택 전이·연결 키 잠금(모델 계층, 테스트 가능)
2. **Tier A 데이터** — mapper 보존 필드, `useRackHealthAggregate`·`useAggregateFromCache`·`useDeviceOperations`(A 부분), 60s 갱신 effect
3. **패널 UI** — SectionFrame·FreshnessLine·HealthBadge·UnavailableNotice → 8개 섹션 컴포넌트 → `RackOperationsPanel`
4. **워크스페이스 통합** — `Rack3dPanel` 분할(Workspace/Canvas/Overlay), 툴바 복원+접기, 높이 행 적용, 선택 모델 승격·Modal 연계
5. **Tier B 어댑터(잠금)** — `fetchNodeSnapshot`·`mapNodeSnapshot`·alarm mapper 2필드·`mapActiveAlarms`·알람 URL 초기 필터(010)·도움말 섹션
6. **검증** — S27~S33, 2D·형상 회귀, 문서 갱신(DIFF 주석 반영, R-27 실측 결과 기록 — 실측 가능 시)
