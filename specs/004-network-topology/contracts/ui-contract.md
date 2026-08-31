# UI Contract: 네트워크 토폴로지 관리 페이지

**Date**: 2026-08-31 | 백엔드 API 계약은 본 기능 범위에 없음 (FR-021~022). 이 문서는 화면이 외부(라우터·레이아웃·테스트)에 노출하는 계약만 정의한다.

## 라우트 계약

| 항목 | 값 |
|---|---|
| 경로 | `/network/topology` (menuTree 기존 리프 — 변경 없음) |
| 페이지 요소 | `pageElements['/network/topology'] = <NetworkTopologyPage />` |
| handle | `pageHandles['/network/topology'] = { breadcrumb: ['CMP', '네트워크', '토폴로지 관리'], title: '토폴로지 관리' }` |
| 레이아웃 | 기존 AppLayout `<Outlet/>` 내부 렌더. 공통 Header/LNB/MainContent 슬롯 무변경 |

## 페이지 영역 계약 (Figma 1:33659)

| 영역 | 계약 |
|---|---|
| 콘텐츠 래퍼 | `<div className="px-6 pb-6">` (gpu-dashboard 선례와 동일) — breadcrumb/제목은 레이아웃 슬롯 담당이므로 페이지 내에서 그리지 않음 |
| 툴바 | 좌: 생성(primary) → 편집(secondary) → 삭제(secondary) → 동작(secondary+화살표, DropdownMenu 트리거) → 세로 구분선 → SearchInput(240px). 우: IconButton refresh |
| 테이블 | Table. 컬럼 id: `name`(링크 셀) · `backgroundFileName` · `description` · `createdAt` · `actions`(정렬 제외, "추가" tertiary small Button). null 값 셀은 `-` |
| 페이징 | Table 내장 (기본 pageSize 10, client pagination) |

## 상호작용 계약

| 트리거 | 동작 | 근거 |
|---|---|---|
| 토폴로지명 셀 클릭 | 해당 행의 뷰어 모달 열기 | FR-011 |
| 검색 Enter (`onSearch`) | `globalFilter` 갱신 → 클라이언트 필터. 0건이면 `emptySearchMessage` | FR-006, FR-008 |
| 정렬 아이콘 클릭 | 해당 컬럼 asc/desc 토글 | FR-005 |
| 새로고침 클릭 | 목록 상태 재설정(현 세션 데이터 재적용) | FR-009 |
| 생성 버튼 클릭 | 생성 모달 열기 | FR-015 |
| 생성 모달 확정 | 목록 상태에 행 추가 후 닫기 (data-model.md 상태 전이) | FR-019 |
| 편집·삭제·동작·행 "추가" 클릭 | 무동작 (onClick 미배선 또는 no-op) | FR-020 |
| 모달 X·Esc | 닫기 (+ 생성 모달은 폼 상태 폐기) | FR-014, FR-018 |

## 테스트 식별자 계약 (innogrid-ui 보장 data-testid)

- Button 루트: `button` / IconButton: `iconButton` / Modal 닫기: `close-btn` / DropdownMenu 트리거: `dropdownMenu-trigger`
- 직접 구현 그래프: 컨테이너에 `data-testid="topology-graph"`, 노드에 `data-testid="topology-node-{id}"` 를 자체 부여, 컨테이너 `role="img"` + `aria-label="{name} 토폴로지 구성도"`

## 그래프 컴포넌트 계약 (직접 구현 — research.md §3.1)

```ts
type TopologyGraphProps = {
  nodes: TopologyNodeView[];
  links: TopologyLinkView[];
  topologyName: string; // aria-label 용
};
```

- 렌더: 상대 위치 컨테이너 → SVG 레이어(links, 노드 중심 좌표 연결 실선) → 절대 배치 노드(40px 원형 배경 + 유형 아이콘 img + 선택적 하단 라벨).
- 좌표계: `position`을 컨테이너 좌상단 기준 px로 해석. 인터랙션 없음.
- `nodes`가 빈 배열이면 빈 컨테이너만 렌더 (모달은 정상 열림 — US2 시나리오 4).
