# UI 계약: 통합 토폴로지

**Feature**: 024-integrated-topology | **기준**: Figma 1:33121(툴바 1:33888 design context, 본문 캡처), 425:77843(상세 캡처), innogrid-ui MCP + 설치본 d.ts, 기존 페이지 골격

## 1. 라우트

| 경로 | 컴포넌트 | breadcrumb / title | 출처 |
|---|---|---|---|
| `/topology/integrated` | `src/pages/IntegratedTopologyPage.tsx` | `['CMP','토폴로지','통합 토폴로지']` / `통합 토폴로지` | `menuTree.ts:42` 기존 항목 → `pageElements`에 등록(Placeholder 교체) |

## 2. 페이지 골격

```
<div class="flex h-full flex-col gap-4 px-6 pb-6">
  <TopologyToolbar/>                                   ── 32px 행
  <div class="relative min-h-0 flex-1 overflow-hidden rounded-md border border-gray-75 bg-white">  ── 캔버스 컨테이너(positioning 기준)
    <TopologyCanvas/>          ── 상태별: Loading | 오류 | 빈 데이터 | 미설정 | 레이어 선택 안내 | 그래프
    <CanvasControls/>          ── absolute left-4 bottom-4  (+ − fullScreen)
    <CanvasMinimap/>           ── absolute right-4 bottom-4 200×130
    <TopologyDetailPanel/>     ── absolute right-0 top-0 h-full w-[900px] max-w-[60%]
  </div>
</div>
```

## 3. 툴바 (`TopologyToolbar`)

| 위치 | 요소 | 컴포넌트·props | 동작 |
|---|---|---|---|
| 좌 | 배포영역 | `Select label="배포영역" customSize={{width:240}} options value onChange isLoading isError placeholder` | 옵션 라벨 `name`, `configured=false`면 라벨 `name (미설정)`. 빈 목록: `isDisabled` + placeholder "배포영역 없음". 조회 실패: `isError`. 서버가 파라미터를 무시한다는 안내를 Select 우측 13px gray-300 텍스트로 표시(DIFF-006) |
| 좌 | 검색창 | **렌더하지 않음** | DIFF-001 — 코드 주석 `// TOPOLOGY-API-UI-DIFF-001` |
| 우 | 별칭 표기 | **렌더하지 않음** | DIFF-002 |
| 우 | 컴퓨트 | `<label class="flex items-center gap-2.5 text-[13px] text-gray-300">컴퓨트 <Switch checked onCheckedChange aria-label="컴퓨트 레이어 표시"/></label>` | 로컬 상태만 변경 |
| 우 | 구분선 | `<span class="h-7 w-px bg-gray-75"/>` | Figma Vector 80 |
| 우 | 네트워크 | 동일 Switch | |
| 우 | 새로고침 | `IconButton icon="refresh" tooltip="새로고침" isLoading={isFetching} onClick={refetch}` | tree 재조회 |

## 4. 캔버스 상태

| 상태 | 조건 | 표시 |
|---|---|---|
| 로딩 | zones pending 또는 tree pending(첫 로드) | 중앙 `Loading size="large"` + "토폴로지를 불러오는 중" |
| 배포영역 없음 | zones 성공 & 빈 배열 | "설정된 배포영역이 없습니다." (gray-300 13px) |
| 미설정 | 선택 zone `configured=false` | "선택한 배포영역은 아직 연동 설정이 완료되지 않았습니다." |
| 오류 | zones/tree 오류 또는 MappingError | 오류 문구(`topologyErrorMessage`) + `Button color="secondary"` "다시 시도" |
| 빈 데이터 | tree 성공 & network.projects·compute.zones·projectsWithoutVm 모두 빈 배열 | "표시할 토폴로지 자원이 없습니다." |
| 레이어 미선택 | 두 토글 OFF | "표시할 레이어를 선택하세요." |
| 그래프 | 그 외 | 격자 배경(`bg-[radial-gradient(...)]` 또는 `bg-gray-10` + 점 패턴, 토큰 색) + 변환 레이어 |
| 재조회 중 | tree `isFetching && data` | 기존 그래프 유지 + 우상단 소형 `Loading size="small"` |

## 5. 노드 시각 규격 (캡처 판독 → 토큰)

공통: `rounded border border-gray-75 bg-white text-[13px]`, 선택 시 `border-brand ring-2 ring-brand/30`, 좌측 4px 컬러 바(레이어 구분: 네트워크 `bg-brand`, 컴퓨트 `bg-status-good`)는 캡처의 좌측 파란 띠를 따른다. 헤더 행: 유형 라벨(`text-[11px] text-gray-300`) · 이름(`font-medium text-gray-900 truncate`, `title=name`) · 우측 상태 점+텍스트(`size-2 rounded-full` + `text-[11px]`).

| variant | 크기 | 내용 |
|---|---|---|
| `node`(프로젝트·라우터·게이트웨이·가용영역·물리노드) | 200×56(+meta 행당 18) | 헤더 + meta(게이트웨이 IP, "정적 경로 N", "up · enabled") |
| `card-network` | 260 × (56 + 24·subnets + 32·ports, 최대 8행 스크롤) | 헤더 + `MTU n`·`공유 네트워크`·`외부 네트워크` meta + 서브넷 행(이름 + CIDR 칩 `bg-blue-10 text-blue-500 text-[11px]`) + 포트 행(VM명 좌 / IP·MAC 우 `text-[11px] text-gray-500`) + `포트 없음`(gray-300) |
| `card-project-vms` | 260 × (56 + 32·vms, 최대 8행) | 헤더 + VM 행(이름 + 상태 점·텍스트) |
| 그룹 박스 | 자식 bbox + padding 16, 헤더 32 | `rounded border border-dashed border-gray-200 bg-gray-10/60`, 헤더 `그룹 · {title}` gray-600 |

상태 점 색: good `bg-status-good`, neutral `bg-gray-200`, warning `bg-status-warning`, error `bg-red-500`. 텍스트 병기 필수(FR-014·SC-007).

간선: `<path stroke="var(--color-gray-200)" stroke-width="1" fill="none">`, 그룹 자식은 `stroke-dasharray="6 4"`. 선택 노드의 인접 간선 `stroke="var(--color-brand)"`.

레이어 영역: 네트워크 상단, 컴퓨트 하단(DIFF-011). 각 레이어 좌상단에 라벨 "네트워크 레이어"/"컴퓨트 레이어"(`text-[12px] text-gray-300`).

## 6. 캔버스 탐색

| 조작 | 결과 |
|---|---|
| 휠 | 커서 기준 줌, 0.25~2.0 |
| 빈 영역 드래그 | 팬(`cursor-grab/grabbing`) |
| `IconButton icon="plus"/"minus"` | ×1.2 / ÷1.2 |
| `IconButton icon="fullScreen"` tooltip "화면 맞춤" | 전체 콘텐츠 fit(padding 24) |
| 미니맵 클릭/드래그 | 뷰포트 중심 이동 |
| 노드 클릭 / Enter·Space(포커스) | 선택 → 패널 |
| ESC | 선택 해제 |
| 노드 드래그 | 없음(FR-027) |

키보드: 노드 `role="button" tabIndex={0}`, `aria-pressed={selected}`, `aria-label="{유형} {이름} {상태 텍스트}"`. 컨트롤은 IconButton tooltip으로 aria-label 제공.

## 7. 상세 패널 (`TopologyDetailPanel`)

구조(SidePanel 선례 승계): 헤더 `flex h-14 items-center justify-between border-b border-gray-75 px-6`(좌: `Badge color="neutral"`{유형} + 이름 `text-[16px] font-semibold`; 우: `IconButton icon="close" tooltip="닫기"`), 본문 `flex-1 overflow-y-auto p-6 flex flex-col gap-6`, 하단 버튼 영역 **없음**(DIFF-005). `role="dialog" aria-label="{이름} 상세"`. 캔버스 컨테이너 기준 absolute, 열림 시 캔버스 위 반투명 오버레이(`bg-black/20`, 클릭 시 닫기) — 캡처의 어두운 배경 판독.

| 섹션 | 컴포넌트 | 데이터 |
|---|---|---|
| 기본 정보 | `KeyValueTable items` | api-contract §4 유형별 KV |
| 서브넷 / 내부 인터페이스 / 정적 경로 / VM / IP / 보안그룹 규칙 | `<h3 class="text-[13px] font-semibold text-gray-900">` + `Table usePagination={false} totalCount={rows.length} emptyMessage="…없음"` | api-contract §4 |
| 상세 로딩 | `Loading size="small"` + "상세 정보를 불러오는 중" (메인 파생 KV는 즉시 표시) | |
| 상세 오류 | 배너 `border-red-500/40 bg-red-500/5 text-red-500 text-[13px]` "{메시지}" + `Button color="secondary" size="small"` "다시 시도" | 상세 전용 열·표는 렌더하지 않음(위장 금지) |

## 8. data-testid

`topology-toolbar`, `topology-deploy-zone-select`(래퍼), `topology-layer-switch-compute|network`(래퍼), `topology-refresh`(래퍼), `topology-canvas`, `topology-canvas-state-{loading|empty|error|unconfigured|no-zone|no-layer}`, `topology-node-{displayNodeId}`, `topology-group-{groupId}`, `topology-edge-{edgeId}`, `topology-controls`, `topology-minimap`, `topology-detail-panel`, `topology-detail-{loading|error}`.

## 9. 주석 규약

Figma·API 차이를 처리하는 코드 지점마다 `// TOPOLOGY-API-UI-DIFF-0NN: <결정 요약> (specs/024-integrated-topology/api-ui-differences.md)` 한 줄을 남긴다. 대상: 검색창·별칭 미렌더(툴바), 잠금 미렌더(컨트롤), deployZone 파라미터 안내(훅·툴바), configured=false 분기(페이지), 그룹 배열 위치 분류(graphModel), 자원 ID/표시 ID 분리(graphModel), 레이어 간 연결선 미생성·vmId 강조(graphModel·카드), NetworkNode DTO 실측(topologyApi DTO), 게이트웨이 상세 미조회(detail 훅), 페이지로 이동 미렌더(패널), Drawer 미사용(패널).
