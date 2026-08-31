# Implementation Plan: 네트워크 토폴로지 관리 페이지

**Branch**: `004-network-topology` | **Date**: 2026-08-31 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-network-topology/spec.md`

## Summary

`/network/topology`(기존 라우트, 현재 placeholder)에 토폴로지 관리 페이지를 구현한다. Figma 3개 노드가 기준: 메인은 **테이블 목록 화면**(1:33659), 토폴로지명 클릭 시 **정적 구성 그래프를 담은 뷰어 모달**(1:38727), 툴바 생성 버튼으로 **생성 모달**(1:38670). 데이터는 타입 안전한 mock fixture(ViewModel)로 공급하고 생성 결과는 세션 내 클라이언트 상태에만 반영한다. 목록·검색·정렬·페이징·모달은 전부 innogrid-ui 컴포넌트로 조립하며, **직접 구현은 그래프 렌더링(TopologyGraph) 하나뿐** — innogrid-ui에 대응 컴포넌트가 없음을 MCP·설치본에서 삼중 확인했고, 요구 동작이 고정 좌표 정적 표시라 React+SVG 직접 구현으로 결정(research.md §3.1). 외부 그래프 라이브러리는 도입하지 않는다.

## Technical Context

**Language/Version**: TypeScript ~6.0, React ^19.2

**Primary Dependencies**: `@innogrid/ui` 0.0.54(디자인 시스템, file 패키지), `react-router-dom` ^7(라우팅), Tailwind CSS v4(구조 레이아웃만). TanStack Query·Zustand·echarts는 설치돼 있으나 본 기능 미사용(연구 §3.2)

**Storage**: 없음 — mock fixture(`model/fixtures.ts`) + 세션 한정 `useState`. 영속화·백엔드 없음

**Testing**: 테스트 러너 없음. 게이트는 `npm run lint` + `npm run build`(tsc -b 포함). 검증 절차는 [quickstart.md](./quickstart.md)

**Target Platform**: 데스크톱 브라우저 (사내 CMP 콘솔, 1920px 기준 디자인)

**Project Type**: SPA 프론트엔드 단일 프로젝트 (Vite)

**Performance Goals**: 상호작용 반응 1초 이내 체감(SC-004). 데이터 수십 건·그래프 노드 수 개 규모라 별도 최적화 불필요

**Constraints**: 새 패키지 설치 금지(승인 필요), innogrid-ui MCP 미검증 API 사용 금지, 공통 레이아웃 무변경(Outlet 내부 페이지), Figma 미정의 기능 추측 구현 금지

**Scale/Scope**: 화면 1 + 모달 2, feature 컴포넌트 5~6개, mock 25건+, 신규 라우트 등록 2줄

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | **PASS** | 모든 UI 요소를 MCP로 검증한 innogrid-ui 컴포넌트에 매핑(하단 매핑표). 유일한 직접 구현(그래프)은 "대응 컴포넌트 부재 확인 후 허용" 조항 충족 — list_components 46종·search_docs 0건·설치본 export 전수 확인. Tailwind는 페이지 구조(px-6, flex/gap)와 그래프 배치에만 사용, 컴포넌트 외형 복제 없음 |
| II. Spec-Driven | **PASS** | spec.md 확정(마커 0), Figma 3노드 get_design_context 완료, API 추측 없음(mock ViewModel 명시). Figma 미정의 요소는 spec 범위 제외로 문서화 |
| III. Reuse Before Creation | **PASS** | 기존 라우트·menuTree·AppLayout 재사용(수정 2줄), gpu-dashboard feature 구조 복제, 신규 패키지 0 |
| IV. Type Safety & Error Handling | **PASS** | ViewModel 전 필드 타입 명시(data-model.md), 파일 형식 오류는 FileInput `onError`로 가시 처리, 빈 catch 없음(비동기 없음), 상태 배치: 지역 상태 → useState |
| V. Minimal Change Scope | **PASS** | 수정 파일: router.tsx(2줄) + 신규 feature/page 파일만. 공통 레이아웃·타 feature 무변경 |

**Post-Phase 1 재평가**: PASS 유지 — 설계 산출물(data-model, contracts, quickstart)이 위 판정을 변경하지 않음. 위반 없어 Complexity Tracking 정당화 불요.

## Project Structure

### Documentation (this feature)

```text
specs/004-network-topology/
├── plan.md              # 이 파일
├── research.md          # Phase 0 — Figma/코드베이스/innogrid-ui 조사, 그래프 기술 결정
├── data-model.md        # Phase 1 — 표시용 ViewModel 정의
├── quickstart.md        # Phase 1 — 시각/상호작용 검증 절차
├── contracts/
│   └── ui-contract.md   # Phase 1 — 라우트/영역/상호작용/testid 계약
└── tasks.md             # Phase 2 (/speckit-tasks 산출물 — 본 명령에서 생성 안 함)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                          # [수정] pageElements·pageHandles에 '/network/topology' 각 1줄
├── pages/
│   └── NetworkTopologyPage.tsx             # [신규] 얇은 조립층 (<div className="px-6 pb-6">)
└── features/
    └── network-topology/                   # [신규] gpu-dashboard 구조 복제
        ├── assets/
        │   ├── node-instance.svg           # Figma asset 다운로드·커밋 (원격 URL 참조 금지)
        │   ├── node-db.svg
        │   ├── node-network-external.svg
        │   ├── node-node.svg
        │   └── node-server.svg
        ├── components/
        │   ├── TopologyToolbar.tsx         # 생성/편집/삭제/동작(DropdownMenu)/구분선/SearchInput/새로고침
        │   ├── TopologyTable.tsx           # Table 조립: 컬럼 정의, 링크 셀, "추가" 버튼 셀
        │   ├── TopologyCreateModal.tsx     # Modal + Input + FileInput + Textarea, buttonDisabled 검증
        │   ├── TopologyViewerModal.tsx     # Modal size:{width:1000} + TopologyGraph
        │   └── TopologyGraph.tsx           # [직접 구현] SVG 연결선 레이어 + 절대 배치 노드
        ├── hooks/
        │   └── useTopologyList.ts          # useState(fixtures) + addTopology + refresh
        ├── model/
        │   └── fixtures.ts                 # TOPOLOGY_FIXTURES (25건+, 케이스 규약은 data-model.md)
        └── types/
            └── topology.ts                 # TopologyView / TopologyNodeView / TopologyLinkView / TopologyCreateInput
```

**Structure Decision**: 기존 기능 중심 구조(`features/<domain>`) 유지. 페이지는 조립만 담당하고 상태·데이터·컴포넌트는 feature 내부에 둔다. mock fixture(`model/`)와 화면 컴포넌트(`components/`)를 분리하며 import 방향은 components → hooks → model → types 단방향.

## Figma → innogrid-ui 매핑 (요약 — 전체 근거 열은 [research.md §4](./research.md))

| Figma 요소 (node) | 구현 | 핵심 Props |
|---|---|---|
| breadcrumb·타이틀 (1:33663, 1:35949) | 라우트 handle → MainContent 슬롯 | `pageHandles` 등록 |
| 생성/편집/삭제 버튼 (1:35954~56) | Button | `color: 'primary' / 'secondary'` |
| 동작 드롭다운 (1:35957) | DropdownMenu + Button 트리거 | `menus`(표시 전용), 클릭 무동작은 FR-020 |
| 검색창 (1:35959) | SearchInput | `customSize:{width:240}`, `onSearch` → globalFilter |
| 새로고침 (1:9193 inst.) | IconButton | `icon:'refresh'` |
| 테이블+페이징 (1:35961, 1:36052) | Table (Pagination 내장) | `useClientPagination`, `sorting`+`useTableSort`, `globalFilter`, `emptyMessage/emptySearchMessage`, cell 렌더러, `enableSorting:false`(요소 추가) |
| 행 "추가" (I1:35977) | Button | `color:'tertiary'`, `size:'small'` |
| 생성 모달 (1:38670) | Modal + Input + FileInput + Textarea | `size:{width:480}`, `action/buttonTitle/subButton/buttonDisabled`, FileInput `extensions:['jpg','jpeg','png']`+`onError`, Textarea `customSize:{height:80}` |
| 뷰어 모달 (1:38727) | Modal | `size:{width:1000}`, action 미지정 |
| 그래프 (1:41048 등) | **TopologyGraph 직접 구현** | research.md §3.1 — innogrid-ui 부재 확인됨 |

## Complexity Tracking

Constitution 위반 없음 — 정당화 불요. 아래는 사용자 지시(외부 그래프 라이브러리 분석 기록)에 따른 참고 기록:

| 항목 | 분석 |
|---|---|
| 외부 그래프 라이브러리 필요성 | **현재 불필요.** 요구 동작이 고정 좌표 정적 노드+실선 표시(FR-013)뿐이라 React+SVG 직접 구현으로 충족. 설치 없이 진행 |
| 향후 후보 (요구 확장 시) | ① echarts `graph` 시리즈 — **이미 설치됨**, 줌/드래그/툴팁 필요 시 1순위(번들 증가 0). ② reactflow(@xyflow/react) — 노드 편집·연결 편집 요구 시(gzip ≈ 50KB+ 추가). ③ cytoscape — 대규모 그래프·자동 배치 요구 시(gzip ≈ 100KB+ 추가) |
| 대안 비교 | 정적 표시에 라이브러리를 쓰면 번들·API 학습 비용만 늘고 Figma 충실도(HTML 노드 스타일)는 떨어짐. 반대로 인터랙션 요구가 생기면 직접 구현 확장보다 echarts graph 전환이 저비용 |
| 도입 절차 | 신규 패키지가 필요해지는 시점에 constitution III에 따라 필요성·후보·번들 영향을 보고하고 사용자 승인 후 설치 |
