# Implementation Plan: 랙실장도 UI

**Branch**: `develop` | **Date**: 2026-09-04 | **Spec**: [spec.md](./spec.md)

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
