# Implementation Plan: 서브넷 관리 UI

**Branch**: `006-subnet` | **Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-subnet/spec.md`

## Summary

네트워크 > 서브넷 목록·생성 모달·상세 화면(IP 주소 탭 포함)을 Figma 3개 노드 기준으로 구현한다. 백엔드 미연동 — 표시용 ViewModel + mock fixture, 생성·수정·삭제는 UI 흐름까지만(데이터 불변, clarification Q1). 핵심 설계는 **서브넷 도메인 코드를 `features/subnet`으로 신설·이관**하는 것이다: 직전 005에서 `features/network-zone`에 만든 서브넷 표시 코드(SubnetTable/SubnetToolbar/fixture)를 서브넷 feature로 옮겨 Source of Truth를 단일화하고, 네트워크 구역 상세는 이를 참조한다. 범용 추상화는 만들지 않으며(사용자 지시 4), 재사용은 현재 요구 범위(컬럼 분기 prop 1개, 공용 컴포넌트 3종의 shared 승격)로 제한한다.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2.8

**Primary Dependencies**: @innogrid/ui 0.0.54(로컬 tgz), react-router-dom 7.18.2, Tailwind CSS 4.3.3. TanStack Query·Zustand 미사용(서버 상태 없음, 전역 상태 불필요 — 005와 동일 판단)

**Storage**: N/A (mock fixture 상수, 런타임 변경 없음 — Q1)

**Testing**: 테스트 러너 미도입. `npm run lint` + `npm run build`(tsc -b) + quickstart.md 수동 검증

**Target Platform**: 데스크톱 웹 (1920px 기준)

**Project Type**: SPA 프론트엔드 (Vite)

**Performance Goals**: 전 조작 1초 이내(SC-002). Table 가상 스크롤 내장

**Constraints**: innogrid-ui 미문서화 API 금지(constitution I). Figma 임시 asset URL 잔존 금지(R-08) — OpenStack 아이콘은 원본 다운로드-커밋. CIDR/IP 검증은 필수 입력 여부만(FR-017, 사용자 지시 11)

**Scale/Scope**: 화면 2개(목록·상세) + 모달 2개(생성/수정 공용, 삭제 확인) + `features/subnet` 신설 + `features/network-zone` 서브넷 코드 이관. fixture: 서브넷 12건, IP 주소 8건 수준

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 전 요소를 MCP 문서 + 설치본 타입으로 검증(research R-02~R-06). 직접 구현은 기확인 3종(shared 승격 대상)과 링크 셀 렌더러(텍스트 링크 컴포넌트 부재 — TopologyTable 선례) 뿐. Badge·다중 선택 체크박스·Select label 등 신규 사용 요소 모두 문서화 확인 완료 |
| II. Spec-Driven Development | PASS | spec 006(FR-001~028) 기반. API·검증 정책 추측 없음 — CIDR/IP는 필수 여부만 판정(FR-017). clarification 3건 해소 기록 |
| III. Reuse Before Creation | PASS | 005 산출물(테이블/툴바/KeyValueTable/ContentCard/모달·다이얼로그 패턴/사전 필터링·선택 해제 패턴) 재사용. 신규 패키지 0건. 이관은 중복 제거 목적(research R-01) |
| IV. Type Safety & Explicit Errors | PASS | ViewModel 명시 타입(data-model.md), `cell` 콜백 타입 명시, any·단언 없음 |
| V. Minimal Change Scope | PASS | 기존 파일 수정은 router.tsx + network-zone의 서브넷 참조 교체(이관에 따른 필연적 최소 수정 — research R-01에 파일 목록 명시)로 한정 |

**Post-Phase-1 재평가**: PASS 유지 — 신규 위반 없음. Complexity Tracking 해당 없음.

## Project Structure

### Documentation (this feature)

```text
specs/006-subnet/
├── spec.md
├── plan.md              # 이 파일
├── research.md          # Phase 0 — 조사 결과·설계 결정(R-01~R-10)
├── data-model.md        # Phase 1 — ViewModel·화면 상태·fixture 규칙
├── quickstart.md        # Phase 1 — 시각 비교·상호작용 검증
├── contracts/ui-contract.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                        # [수정] /network/subnet 등록 + 상세 라우트 1건
├── pages/
│   ├── SubnetPage.tsx                    # [신규] 목록 — 구역 필터·검색·선택·모달 상태 조합
│   ├── SubnetDetailPage.tsx              # [신규] 상세 — 기본 정보 + IP 주소 탭
│   └── NetworkZoneDetailPage.tsx         # [수정] 서브넷 탭 import를 features/subnet으로 교체
├── shared/components/
│   ├── KeyValueTable.tsx                 # [이동] network-zone → shared (2개 feature 사용, 도메인 중립)
│   ├── ContentCard.tsx                   # [이동] 〃
│   └── EmptyTabContent.tsx               # [이동] 〃
└── features/
    ├── network-zone/                     # [수정] 서브넷 코드 제거(이관), fixtures에서 SUBNET_FIXTURES 제거
    └── subnet/                           # [신설]
        ├── assets/
        │   └── openstack.png             # Figma 원본 asset 다운로드-커밋 (R-08)
        ├── components/
        │   ├── SubnetTable.tsx           # [이관+확장] 컬럼 8/7 분기: showZoneColumn prop (R-03)
        │   ├── SubnetToolbar.tsx         # [신규] 목록용 — 구역 필터(label Select 240px) 포함
        │   ├── SubnetTabToolbar.tsx      # [이관·개명] 구역 상세 서브넷 탭용(기존 network-zone/SubnetToolbar)
        │   ├── SubnetBottomPanel.tsx     # [신규] 탭 상세/IP 주소/행위 이력 + 상세 보기, 10필드 KeyValueTable
        │   ├── SubnetFormModal.tsx       # [신규] 생성/수정 공용 — Select(구역)+Input(CIDR·GW, description)+Textarea
        │   ├── SubnetDeleteDialog.tsx    # [신규] AlertDialog 표준형 (Q2)
        │   ├── IpAddressTable.tsx        # [신규] 다중 선택 + 상태 Badge + 자원 아이콘·링크 셀
        │   └── IpAddressToolbar.tsx      # [신규] 생성(표시 전용)/편집·삭제 + 검색 + excel/refresh
        ├── model/
        │   ├── fixtures.ts               # [이관+확장] SUBNET_FIXTURES(+zoneName·creator·updater), IP_ADDRESS_FIXTURES
        │   └── subnetSearch.ts           # [이관] + ipAddressSearch 추가
        └── types/
            └── subnet.ts                 # [이관+확장] SubnetViewModel, IpAddressViewModel, SubnetFormValue 등
```

**Structure Decision**: 서브넷 도메인의 단일 소유 feature를 신설한다(R-01). 의존 방향은 `pages → features/subnet`, `pages(NetworkZoneDetailPage) → features/subnet`이며 **feature 간 직접 의존은 만들지 않는다** — 구역 데이터가 필요한 지점(구역 필터 옵션, 생성 모달의 구역 선택지)은 페이지 계층이 `features/network-zone`의 fixture로 옵션을 만들어 props로 주입한다(순환 의존 차단, R-02). `hooks/`·`api/`는 만들지 않는다(Q1=UI 흐름만, API 범위 외 — 005와 동일).

## Figma → innogrid-ui 매핑표 (요약)

상세 근거는 [research.md](./research.md) R-02~R-06.

| Figma 요소 (node) | innogrid-ui | 핵심 Props | 재사용/직접 구현 |
|---|---|---|---|
| 브레드크럼·타이틀 (1:45461, 1:48624) | AppLayout 슬롯 | 라우트 handle | 기존 패턴 |
| 생성/편집/삭제/상세 보기 | Button | primary/secondary/tertiary, disabled | 005 패턴 |
| **네트워크 구역 필터** (1:46006) | Select | **`label="네트워크 구역"`**, `customSize={{width:240}}`, 옵션 "전체"+구역(페이지 주입) | 신규 — label prop 첫 사용(MCP 문서화 확인) |
| 검색 컬럼 드롭다운/검색창/새로고침 | Select/SearchInput/IconButton | 005와 동일 | SubnetToolbar 이관분 |
| 목록 테이블 8컬럼 (1:45478) | Table + useTableSort/Pagination/Selection | 단일 선택 rowSelection, `useClientPagination` | SubnetTable 이관+`showZoneColumn` |
| 네트워크 구역 링크 셀 (1:45486) | 대응 없음(확인 완료) | `data-skip-row-click` 래핑(TBL-SYS-GUARD 문서화) + `text-status-positive` | 직접 구현 — 셀 렌더러(TopologyTable 선례) |
| IP 이용 셀 | Progress | value/color #0066FF/height 4 | 005 셀 그대로 |
| 페이징/빈 상태 | Table 내장 | emptyMessage 분기(R-04 사전 필터링) | 005 패턴 |
| 하단 패널 (1:52784) | Tabs + Button | 래퍼 absolute 버튼 | 005 BottomPanel 구조 |
| 10필드 상세 (1:52789~) | 대응 없음(기확인) | KeyValueTable(value: ReactNode — 진행 막대 삽입) | **shared 승격** |
| 생성/수정 모달 (1:45537) | Modal + Select + Input + Textarea | `size={{width:480}}`, **Input `description`**(하단 안내문 — 설치본 확인), 필수 3항목 buttonDisabled | 005 FormModal 패턴, 필드 상이로 별도 작성 |
| 삭제 확인 (Figma 없음, Q2) | AlertDialog | isOpen/onClickClose/onClickConfirm/type="error" | 005 DeleteDialog 패턴 |
| 상세 정보 카드 (1:48633) | 대응 없음(기확인) | ContentCard | **shared 승격** |
| **IP 상태 칩** (I1:53296) | **Badge** | `color` 7종 union, Table 셀 예제 문서화 | 신규 — 초록 대응 color 값은 렌더 대조(R-10a) |
| **IP 다중 선택** (1:52990) | Table + HeaderCheckbox/CellCheckbox | `useMultiSelect` + select 컬럼(size 45, `meta.enableTooltip:false`) | 신규 — MCP 다중 선택 예제 그대로 |
| 자원 종류 아이콘 (1:53317) | 대응 없음(Icon glyph에 벤더 로고 무 — R-08) | `<img src={openstackPng}>` 셀 | 직접 구현 — 원본 asset 커밋 |
| IP 탭 툴바 (1:48645) | Button/Select/SearchInput/IconButton | excel/refresh | 005 SubnetTabToolbar 패턴 |

## 핵심 동작 명세

### 목록 Table

- 컬럼: cidr / **zoneName(링크 셀)** / ipRange / ipUsage(막대) / gateway("-") / description("-") / createdAt / updatedAt — 전 컬럼 정렬(ipUsage는 백분율 accessorFn)
- 링크 셀: `<span data-skip-row-click>` 안에 `text-status-positive` 버튼 → `navigate('/network/zone/' + zoneId)`. 행 선택 미유발(FR-005, TBL-SYS-GUARD)
- 선택: 단일 `rowSelection`. 구역 필터·검색·새로고침으로 행 소실 시 해제(005 패턴)
- 필터·검색: **페이지 사전 필터링**(R-04) — `zoneFilter`(zoneId|null) AND `matchesSubnetSearch(keyword, column)`. emptyMessage는 "조건 적용 여부"로 분기(구역 필터 또는 검색어 존재 시 "검색 결과가 없습니다.")
- 페이징: `useClientPagination`, pageSize 10

### 필터·검색 상태 (SubnetPage)

- `zoneFilter: string | null` — Select 옵션 `[{value:'all',label:'전체'}, ...페이지가 주입한 구역]`, 기본 "전체"(Figma 명시 — placeholder 아닌 값)
- `searchColumn: 'cidr' | 'description' | null` + `searchKeyword` — 확정 시 적용. 새로고침 = 전부 초기화 + 툴바 key 재마운트

### Modal 상태 (SubnetFormModal — 생성/수정 공용)

- `mode: 'create' | 'edit'`, edit 시 `initialValue`(zoneId·cidr·gateway·description) 프리필
- 필수: `zoneId != null && cidr.trim() !== '' && gateway.trim() !== ''` 일 때만 확정 활성(FR-017). **형식 검증 없음**(Figma 오류 표현 미정의 — 사용자 지시 11)
- CIDR·gateway Input에 `description` prop으로 Figma 안내문 표시
- 확정 → `onClose()`만(Q1). 조건부 마운트로 재오픈 초기화

### 상세 화면·IP 주소 탭

- 라우트 `/network/subnet/:subnetId` (router children 1건 — 005 R-9 패턴, LNB 활성은 prefix 매칭으로 유지 검증 완료)
- 상세 정보: ContentCard + KeyValueTable 10필드(IP 이용 셀은 라벨+Progress ReactNode)
- IP 주소 테이블: `useMultiSelect` + select 컬럼(HeaderCheckbox/CellCheckbox) + 상태 Badge 셀 + 자원 종류(아이콘+텍스트)·할당된 자원(링크 스타일, **무동작** — Q3) 셀. 고정 높이 래퍼(005에서 검증한 세로 스크롤 페이지 제약 — `h-[400px]`)
- IP 툴바: 생성(secondary 활성·표시 전용)/편집·삭제(선택 1건 이상일 때 활성 토글 — spec US5-6, 클릭 동작은 없음: 실동작 범위 외로 UI 노출까지만·구역 서브넷 탭 생성 버튼과 동일 처리), 검색·새로고침만 실동작. Figma의 disabled 표현은 미선택 상태의 화면이므로 활성 규칙과 정합

### 수정·삭제 (Q2)

- 편집 → SubnetFormModal(edit, 프리필). 삭제 → SubnetDeleteDialog(대상 CIDR 표기). 확정 시 닫힘만(FR-019/027). 목록·상세 양쪽에서 동일 컴포넌트 연결

## Complexity Tracking

위반 없음 — 해당 없음.
