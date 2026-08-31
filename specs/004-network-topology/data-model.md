# Data Model: 네트워크 토폴로지 관리 페이지

**Date**: 2026-08-31 | **Feature**: [spec.md](./spec.md)

**성격**: 아래 타입은 전부 **화면 표시용 ViewModel**이다 (FR-022). 실제 API 계약이 아니며, 백엔드 연동 시 별도의 API 타입과 매핑 계층이 정의되어야 한다. 파일 위치: `src/features/network-topology/types/topology.ts`.

## TopologyNodeType (enum union)

```ts
type TopologyNodeType = 'instance' | 'db' | 'network-external' | 'node' | 'server';
```

- Figma 뷰어 모달(1:38727)의 노드 유형 5종과 1:1 대응. `network (외부)`는 코드 식별자로 `network-external` 사용.
- 각 값은 커밋된 아이콘 asset 파일과 1:1 매핑된다 (`assets/` 내 동명 svg).

## TopologyNodeView

| 필드 | 타입 | 필수 | 설명 / 검증 |
|---|---|---|---|
| `id` | `string` | ✓ | 토폴로지 내 유일 |
| `type` | `TopologyNodeType` | ✓ | 아이콘 결정 |
| `label` | `string \| null` | ✓ | 노드 하단 라벨. null이면 라벨 미표시 (Figma: external만 라벨 존재) |
| `position` | `{ x: number; y: number }` | ✓ | 그래프 영역 내 고정 좌표(px, 좌상단 기준). 자동 배치 없음 (FR-013) |

## TopologyLinkView

| 필드 | 타입 | 필수 | 설명 / 검증 |
|---|---|---|---|
| `id` | `string` | ✓ | 토폴로지 내 유일 |
| `sourceId` | `string` | ✓ | `TopologyNodeView.id` 참조. fixture에서 존재하는 id만 사용 |
| `targetId` | `string` | ✓ | 동일. `sourceId !== targetId` |

- 방향 개념 없음 — 렌더링은 무방향 실선 (spec Key Entities).

## TopologyView

| 필드 | 타입 | 필수 | 설명 / 검증 |
|---|---|---|---|
| `id` | `string` | ✓ | 목록 행 key (`getRowId`) |
| `name` | `string` | ✓ | 토폴로지명. 목록 링크 셀 + 뷰어 모달 제목 |
| `backgroundFileName` | `string \| null` | ✓ | 배경화면 파일명. null이면 셀에 `-` 표시 |
| `description` | `string \| null` | ✓ | null이면 `-` 표시 |
| `createdAt` | `string` | ✓ | `YYYY-MM-DD HH:mm:ss` 표시 문자열 (Figma 표기 그대로) |
| `nodes` | `TopologyNodeView[]` | ✓ | 빈 배열 허용 (Edge case: 빈 그래프) |
| `links` | `TopologyLinkView[]` | ✓ | 빈 배열 허용 (노드만 있는 토폴로지) |

## TopologyCreateInput (생성 모달 폼 상태)

| 필드 | 타입 | 필수 | 검증 |
|---|---|---|---|
| `name` | `string` | ✓ | 공백 제거 후 길이 > 0 이어야 생성 버튼 활성 (FR-016) |
| `backgroundFile` | `File \| null` | ✓ | null이 아니어야 생성 버튼 활성. 확장자 jpg/jpeg/png (FileInput `extensions`) |
| `description` | `string` |  | 선택 |

### 상태 전이 (FR-019)

```
생성 확정 → TopologyView 변환:
  id: 클라이언트 생성 (crypto.randomUUID())
  name: input.name (trim)
  backgroundFileName: backgroundFile.name
  description: input.description || null
  createdAt: 생성 시점 포맷 문자열
  nodes: []   ← 신규 토폴로지는 요소 구성 빈 상태
  links: []
→ useTopologyList 상태 배열 앞(최신순 가정 없음 — fixtures 순서 유지 시 뒤)에 추가.
→ 브라우저 새로고침 시 fixtures 초기값으로 복원 (영속화 없음).
```

## Mock Fixture 규약 (`model/fixtures.ts`)

- `TOPOLOGY_FIXTURES: TopologyView[]` — 화면 컴포넌트와 분리된 순수 데이터 모듈 (import 방향: components → hooks → model).
- 규모: 페이지네이션 검증 가능하도록 **25건 이상** (기본 페이지 크기 10 기준 3페이지 이상).
- 포함해야 할 케이스: ① 5개 노드 유형이 모두 등장하는 토폴로지 1건(Figma 1:38727 재현 — 좌표는 Figma 배치 근사), ② 노드만 있고 링크 없는 토폴로지, ③ `nodes: []`인 토폴로지, ④ `backgroundFileName: null`·`description: null` 행, ⑤ 긴 이름/설명 행(말줄임 확인용).
- 지연·비동기·실패 시뮬레이션 금지 (FR-021).
