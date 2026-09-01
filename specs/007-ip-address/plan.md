# Implementation Plan: IP 주소 관리 UI

**Branch**: `007-ip-address` | **Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-ip-address/spec.md`

## Summary

네트워크 > IP 주소 목록·생성 모달·상세 화면(행위 이력 탭)을 Figma 3개 노드 기준으로 구현한다. 백엔드 미연동 — ViewModel + mock fixture, 생성·편집·삭제는 UI 흐름까지만(Q1). 핵심 설계는 ① **IP 주소 도메인을 `features/ip-address`로 신설·이관**(006 패턴 재현 — 서브넷 feature의 IP 코드가 원천), ② **구역→서브넷 종속 필터/선택**(페이지 주입 + Select 비활성), ③ **4옥텟 분할 IP 입력 직접 구현**(Q2), ④ 다중 선택(체크박스)과 작업 대상 행(onClickRow+activeRowId — MCP 문서화 용도 그대로)의 이원화다. 목록 테이블과 서브넷 상세 IP 테이블은 컬럼 구성·표현이 달라 **통합하지 않고 2벌 유지**한다(사용자 지시 4 — 성급한 범용 추상화 금지).

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2.8

**Primary Dependencies**: @innogrid/ui 0.0.54(로컬 tgz), react-router-dom 7.18.2, Tailwind CSS 4.3.3. TanStack Query·Zustand 미사용(선례 동일 판단)

**Storage**: N/A (fixture 상수, 런타임 불변 — Q1)

**Testing**: 러너 미도입 — `npm run lint` + `npm run build`(tsc -b) + quickstart 수동 검증

**Target Platform**: 데스크톱 웹 (1920px)

**Project Type**: SPA (Vite)

**Performance Goals**: 전 조작 1초 이내(SC-002)

**Constraints**: innogrid-ui 미문서화 API 금지 — 단 **Select 비활성 1건은 정당화된 예외**(Complexity Tracking 참조). Figma 임시 asset URL 금지. IP 검증은 옥텟 숫자·3자리 제한이 전부(FR-016)

**Scale/Scope**: 화면 2개 + 모달 2개 + `features/ip-address` 신설 + subnet의 IP 코드 이관. fixture: IP 12건(할당/예약 혼재), 행위 이력 6건

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | **PASS (예외 1건 정당화)** | 전 요소 MCP+설치본 검증(research R-02~R-06). 직접 구현은 부재 확인된 것(IpOctetInput, 링크 셀, 안내 배너)뿐. **Select 비활성(isDisabled)은 MCP 미문서화** — Complexity Tracking에 정당화 기재, 대안 검토 완료 |
| II. Spec-Driven Development | PASS | spec 007(FR-001~024) 기반, clarification 3건 기록. IP·네트워크 정책 추측 없음 |
| III. Reuse Before Creation | PASS | 005/006 산출물(shared 3종, 링크 셀·사전 필터링·패널·모달·다이얼로그·다중 선택 패턴) 재사용, IP 코드 이관으로 중복 제거. 신규 패키지 0 |
| IV. Type Safety & Explicit Errors | PASS | ViewModel 명시 타입, `row.original` any 우회 패턴(006 확립) 적용 |
| V. Minimal Change Scope | PASS | 기존 수정: router + SubnetDetailPage(import 교체) + subnet feature 정리(이관 필연분) — research R-01에 목록 명시 |

**Post-Phase-1 재평가**: PASS 유지. Complexity Tracking 1건(아래).

## Project Structure

### Documentation (this feature)

```text
specs/007-ip-address/
├── spec.md / plan.md / research.md / data-model.md / quickstart.md
├── contracts/ui-contract.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── app/router.tsx                          # [수정] /network/ip-address 등록 + 상세 라우트 1건
├── pages/
│   ├── IpAddressPage.tsx                   # [신규] 목록 — 필터 3종·다중 선택·작업 대상·모달 조합
│   ├── IpAddressDetailPage.tsx             # [신규] 상세 — 14필드 카드 + 행위 이력 탭
│   └── SubnetDetailPage.tsx                # [수정] IP 탭 import를 features/ip-address로 교체
├── shared/assets/
│   └── openstack.png                       # [이동] features/subnet/assets → shared (2개 feature 사용, R-07)
└── features/
    ├── subnet/                             # [수정] IP 코드 제거(이관), assets 제거
    └── ip-address/                         # [신설]
        ├── components/
        │   ├── IpAddressTable.tsx          # [신규] 목록 12컬럼 — 구역·서브넷 링크 셀, 상태 칩, 다중 선택+activeRowId
        │   ├── IpAddressToolbar.tsx        # [신규] 필터 3종(구역/종속 서브넷/상태) + 검색 + refresh
        │   ├── IpAddressBottomPanel.tsx    # [신규] 탭 상세/IP 주소/행위 이력 + 상세 보기, 14필드
        │   ├── IpAddressFormModal.tsx      # [신규] 배너+라디오+구역/종속 서브넷 Select+IpOctetInput+설명
        │   ├── IpOctetInput.tsx            # [신규·직접 구현] 4옥텟 분할 입력 (R-05)
        │   ├── IpStatusBadge.tsx           # [신규] 상태→라벨·Badge color 매핑 (3곳 사용)
        │   ├── IpAddressDeleteDialog.tsx   # [신규] AlertDialog 표준형
        │   ├── ActivityLogTable.tsx        # [신규] 행위 이력 8컬럼
        │   ├── ActivityLogToolbar.tsx      # [신규] 검색·refresh만 (작업 버튼 없음)
        │   ├── SubnetIpAddressTable.tsx    # [이관·개명] 기존 subnet/IpAddressTable (서브넷 상세 탭 전용)
        │   └── SubnetIpAddressToolbar.tsx  # [이관·개명] 기존 subnet/IpAddressToolbar
        ├── model/
        │   ├── fixtures.ts                 # [이관+확장] IP_ADDRESS_FIXTURES 12건, ACTIVITY_LOG_FIXTURES 6건
        │   └── ipSearch.ts                 # [이관] matchesIpAddressSearch + matchesActivityLogSearch
        └── types/
            └── ipAddress.ts                # [이관+확장] IpAddressViewModel, ActivityLogViewModel, IpFormValue 등
```

**Structure Decision**: IP 도메인 단일 소유 feature 신설(R-01). 의존 방향: `pages → features/*` 만 사용, **feature 간 import 금지 유지** — 구역·서브넷 옵션(필터·모달)과 구역별 서브넷 종속 옵션은 페이지가 `NETWORK_ZONE_FIXTURES`·`SUBNET_FIXTURES`로 만들어 props 주입(R-02). `features/subnet(SubnetDetailPage 경유)` → `features/ip-address` 방향은 페이지 계층에서만 발생. openstack.png는 shared/assets로 승격(subnet·ip-address 공용). `hooks/`·`api/` 없음(선례 동일).

## Figma → innogrid-ui 매핑표 (요약)

상세 근거는 [research.md](./research.md) R-02~R-06.

| Figma 요소 (node) | innogrid-ui | 핵심 Props | 재사용/직접 구현 |
|---|---|---|---|
| 브레드크럼·타이틀 (1:53593, 3:57618) | AppLayout 슬롯 | 라우트 handle ("IP주소"/"IP 주소 상세") | 기존 패턴 |
| 생성/편집/삭제/상세 보기 | Button | 활성 규칙: 편집=선택 1건, 삭제=1건 이상(spec Assumptions) | 선례 패턴 |
| 구역 필터 (1:53604) | Select | `label="네트워크 구역"`, 200px, 페이지 주입 옵션 | 006 label Select |
| **종속 서브넷 필터** (1:55085) | Select | `label`, 200px, **`isDisabled`(구역 미선택 시)** — 예외 정당화 R-03 | 신규 — 종속 옵션은 페이지가 zone별 계산 |
| 상태 필터 (1:55095) | Select | `label="상태"`, 160px, 옵션 전체/할당됨/예약됨 | 동일 패턴 |
| 검색 드롭다운/검색창/refresh | Select/SearchInput/IconButton | 기본 선택 "IP 주소"(placeholder 아닌 값) | 선례 |
| 목록 테이블 12컬럼 (1:55120) | Table + HeaderCheckbox/CellCheckbox | `useMultiSelect` + **`onClickRow`+`activeRowId`**(작업 대상 행 — MCP 문서화 용도) | 006 다중 선택 + 신규 조합 |
| 구역·서브넷 링크 셀 (1:55555/62) | 부재(기확인) | `data-skip-row-click` + `text-status-positive` → 기존 라우트 이동 | SubnetTable 링크 셀 패턴 |
| 상태 칩 (I1:55136) | Badge | 할당됨=`important`(기판정). 예약됨 색은 렌더 대조(R-08a) | **IpStatusBadge**로 매핑 집약 |
| 할당된 자원 셀 (1:55139) | 부재 | shared openstack.png + 링크 스타일(무동작) | 006 셀 패턴 |
| 페이징/빈 상태/하이라이트 | Table 내장 | emptyMessage 분기(사전 필터링 R-04) | 선례 |
| 하단 패널 (1:53713) | Tabs + Button + KeyValueTable | 래퍼 absolute 버튼, 14필드(칩·아이콘·링크 ReactNode) | 005/006 패널 + shared |
| 생성 모달 (3:57270) | Modal + RadioGroupButton + Select + Textarea | `size={{width:480}}` | 선례 + 신규 라디오 |
| 안내 배너 (I3:57274) | 부재(46종 대조) | gray-25 박스 직접(Tailwind) | 직접 구현 |
| **생성 방식 라디오** (I3:57277) | **RadioGroupButton** | `options=[단일,범위]`, `orientation="vertical"`, `value/onValueChange` — 예제 14건 문서화 | 신규 — 첫 Radio 사용 |
| 종속 서브넷 선택(모달) (I3:57279) | Select | `isDisabled`(구역 미선택) + placeholder "데이터가 존재하지 않습니다." | 필터와 동일 예외 |
| **4옥텟 IP 입력** (3:57486) | **부재**(search_docs 0건·46종 대조) | — | **IpOctetInput 직접 구현**(R-05): 한 보더 박스 + 내부 native input 4개 |
| 편집·삭제 UI (Figma 없음) | Modal/AlertDialog | 표준형(FR-023, 선례 승계) | FormModal edit·DeleteDialog 패턴 |
| 행위 이력 테이블 (3:58517) | Table + Select + SearchInput | 8컬럼 텍스트 셀, 검색만 있는 툴바 | 테이블·검색 패턴 |

## 핵심 동작 명세

### 목록 Table

- 컬럼: select(45) / ip / zoneName(링크→`/network/zone/:zoneId`) / subnetCidr(링크→`/network/subnet/:subnetId`) / status(IpStatusBadge) / resourceType(텍스트, "-") / resourceName(아이콘+링크 스타일·무동작, 160px) / alias / portGroup / macAddress / description / createdAt(180px) — 데이터 컬럼 정렬, **수정 일시 없음**(Figma)
- 선택 이원화: `useMultiSelect`+체크박스(편집/삭제 활성 기준) ∥ `onClickRow`로 `activeRowId` 지정(하이라이트+하단 패널). 링크 셀·체크박스는 행 클릭에서 제외(TBL-SYS-GUARD·내장 분리)
- 작업 대상이 필터 결과에서 소실 → activeRowId 해제(패널 닫힘). 체크박스 선택은 id 기반 유지(FR-014, Edge)

### 필터·검색 상태 (IpAddressPage)

- `zoneFilter: string|null` → 변경 시 `subnetFilter` 초기화(FR-008). `subnetFilter: string|null` — 옵션은 페이지가 `SUBNET_FIXTURES.filter(zoneId)`로 계산해 주입, 구역 미선택 시 Select `isDisabled`
- `statusFilter: 'allocated'|'reserved'|null`, `searchColumn: 'ip'|'description'|null`(기본 **'ip'** — Figma 기본 표시값), `searchKeyword`
- `filteredIps` = 4조건 AND 사전 필터링(R-04). `searchApplied` = 조건 존재 여부. 새로고침 = 전부 초기화 + 툴바 재마운트

### Modal 상태 (IpAddressFormModal — 생성/편집 공용)

- `mode`, `zoneOptions`/`subnetOptionsByZone`(페이지 주입), `initialValue?`(edit 프리필: zoneId·subnetId·ip 4옥텟·description)
- 내부: `method: 'single'|'range'`(라디오, 기본 single — 전환만 동작 Q3), `zoneOption`, `subnetOption`(구역 변경 시 초기화), `octets: [string,string,string,string]`, `description`
- 필수: 구역·서브넷 선택 + **4옥텟 모두 비어 있지 않음**(FR-018). 옥텟 입력 제한: 숫자만·최대 3자리·3자리 시 다음 포커스(FR-016 — 검증의 전부)
- 확정 → onClose()만(Q1). 조건부 마운트 초기화

### 상세·행위 이력

- 라우트 `/network/ip-address/:ipId`(children 1건). 14필드 ContentCard+KeyValueTable(구역·서브넷 값은 Link, 상태 칩, 할당 자원 아이콘+ID 병기 "이름 (id)")
- 행위 이력 탭(단독): ActivityLogToolbar(검색 컬럼 옵션 사용자/작업/내용 중 **텍스트 대표 2종: 사용자·내용** + 검색창 + refresh, 작업 버튼 없음 — Figma) + ActivityLogTable 8컬럼(`h-[400px]` 고정 래퍼)
- 미존재 ipId → 안내 + 목록 링크

### 이관 (research R-01)

- subnet → ip-address: `IpAddressTable`→`SubnetIpAddressTable`, `IpAddressToolbar`→`SubnetIpAddressToolbar`, `IpAddressViewModel`·`IP_ADDRESS_FIXTURES`·`matchesIpAddressSearch`·`IpAddressSearchColumn` 이관(+확장), openstack.png→shared/assets
- 기존 수정: `SubnetDetailPage.tsx`(import 교체), `features/subnet`의 types/fixtures/subnetSearch에서 IP 관련 제거, 이관 원본 삭제. 완료 시 **서브넷 상세 회귀 확인 필수**

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Select의 `isDisabled` 사용 (MCP 미문서화 — constitution I 예외) | Figma가 종속 서브넷 필터·모달 서브넷 필드의 "구역 선택 전 비활성"(gray-10 배경+disabled 화살표)을 명시. `isDisabled`는 SelectProps 타입 계약(react-select Props 상속)에 포함된 공개 API로, 비활성 시각·조작 차단을 재현하는 유일한 수단 | (a) 빈 옵션 Select — 비활성 시각 없음, 클릭 시 빈 메뉴가 열려 Figma와 상이. (b) 비활성 Input으로 대체 — Select를 다른 컴포넌트로 재구현하는 것으로 원칙 I을 더 크게 위반. (c) 조건부 미렌더 — 레이아웃 붕괴. 렌더 대조(quickstart)로 Figma 비활성 시각과의 일치를 검증하고, 차이가 크면 보고한다 |
