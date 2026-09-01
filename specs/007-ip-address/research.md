# Research: IP 주소 관리 UI

**Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

사전 조사(Figma get_design_context 전 노드, 기존 코드, innogrid-ui MCP, 설치본 교차 검증) 결과와 설계 결정. Technical Context의 NEEDS CLARIFICATION 없음(spec 단계 3건 해소: Q1 UI 흐름만 / Q2 4옥텟 분할 / Q3 라디오 전환만).

## R-00. Figma 조사 — get_design_context 호출 이력

| 노드 | 결과 |
|---|---|
| `1:53572` (목록) | metadata 분할: 툴바 `1:53597`(필터 3종 — 종속 서브넷 `1:55085`는 disabled 시각) · 헤더 `1:55120` · 행 `1:55133` · 하이라이트 `10:110320` · 하단 패널 탭 `1:53714` · 14필드 `1:53717` |
| `3:57269` (생성 모달) | 단일 호출 완료 — 안내 배너·라디오(단일/범위)·구역 Select·비활성 서브넷 필드·4옥텟 IP 입력(`3:57486`)·설명 |
| `3:57597` (상세) | metadata 분할: 상단 `3:57619`(14필드) · 행위 이력 탭 `3:57638`(단독) · 8컬럼 테이블 `3:58517`/`3:58526` |

**확인된 화면 사실**(spec FR 반영): 목록 12컬럼(체크박스+11, 수정 일시 없음), 구역·서브넷 셀 파란 링크, 상태 칩 "할당됨"(#DDFAD6/#31AB17), 자원 종류=텍스트·할당된 자원=아이콘+링크(서브넷 상세 IP 테이블과 표현 반대), 하단 패널 14필드(할당 자원·포트 그룹은 "(ID)" 병기), 행위 이력 8컬럼(결과=일반 텍스트, 툴바에 작업 버튼 없음). **할당/연결/해제 UI·수정 모달·삭제 확인·행 작업 메뉴·IP 버전/유형·범위 모드 입력 UI·Empty/Loading/Error 프레임 미정의.**

## R-01. IP 도메인 이관 — `features/ip-address` 신설 (006 패턴 재현)

**Decision**: `features/ip-address` 신설. 006에서 `features/subnet`에 만든 IP 코드를 이관: `IpAddressTable`→`SubnetIpAddressTable`(서브넷 상세 탭 전용, 개명), `IpAddressToolbar`→`SubnetIpAddressToolbar`(개명), `IpAddressViewModel`·`IP_ADDRESS_FIXTURES`·`matchesIpAddressSearch`·`IpAddressSearchColumn` 이관(+확장), `assets/openstack.png`→`shared/assets/`(2개 feature 사용·도메인 중립 — 006 R-07과 동일 논리). 기존 수정 범위: `SubnetDetailPage.tsx` import 교체, `features/subnet`의 types/fixtures/subnetSearch에서 IP 관련 제거, 이관 원본 삭제.

**Rationale**: IP 페이지와 서브넷 상세 IP 탭이 같은 fixture를 봐야 화면 간 정합이 유지된다(006 R-01과 동일).

**Alternatives**: 중복 작성(불일치 위험)·subnet 역참조(방향 어색+순환 위험) — 기각.

**목록 테이블과 서브넷 탭 테이블은 통합하지 않는다**: 컬럼 집합(12 vs 10)·순서·표현(자원 종류 아이콘 위치, 수정 일시 유무)이 달라 prop 분기가 3개 이상 필요 — 성급한 범용화 금지(사용자 지시 4). Figma도 별개 노드로 정의.

## R-02. Feature 간 순환 차단 — 비정규화 + 페이지 주입 (006 R-02 승계)

**Decision**: `IpAddressViewModel`에 zoneId/zoneName/subnetId/subnetCidr 비정규화. 구역 옵션·구역별 서브넷 옵션(종속 필터·모달)·상태 옵션은 **페이지가 계산해 주입** — `IpAddressPage`가 `NETWORK_ZONE_FIXTURES`(구역 옵션)와 `SUBNET_FIXTURES`(구역별 서브넷 옵션)를 사용(pages→features 허용 방향). `features/ip-address`는 다른 feature를 import하지 않는다. 링크는 경로 문자열(`/network/zone/:id`, `/network/subnet/:id`)만 사용.

## R-03. Select 비활성 — `isDisabled` 예외 정당화 (plan Complexity Tracking)

**Decision**: 종속 서브넷 필터·모달 서브넷 필드의 "구역 선택 전 비활성"은 react-select의 `isDisabled`로 구현한다. **MCP 문서에 없음(search_docs 0건)** — constitution I 예외로 plan Complexity Tracking에 정당화 기재. `SelectProps`가 react-select `Props` 상속(Omit className만)임은 설치본 타입으로 확인됨.

**Rationale**: Figma가 비활성 시각(gray-10 배경·disabled 화살표)과 조작 차단을 명시. 빈 옵션(비활성 시각 없음)·Input 대체(더 큰 원칙 위반)·미렌더(레이아웃 붕괴) 모두 부적합.

**이월(R-08b)**: isDisabled 렌더 시각이 Figma disabled 표현과 일치하는지 quickstart에서 대조.

## R-04. 필터·검색 — 페이지 사전 필터링 (005 R-11b 확정 승계)

**Decision**: 구역·서브넷·상태 필터와 컬럼 한정 검색은 4조건 AND로 페이지에서 사전 필터링. `emptyMessage`는 조건 존재 여부로 분기. (tanstack `globalFilterFn` 교체 미반영 — 005 실행 검증 확정 사항.)

## R-05. 4옥텟 IP 입력 — `IpOctetInput` 직접 구현

**Decision**: 대응 컴포넌트 부재 확인(MCP `search_docs` "IP 옥텟" 0건 + 46종 목록 + 설치본 export 대조 — NumberField는 단일 수치용) → 직접 구현 허용. 구조: **한 개의 보더 박스**(Figma `3:57486` — 246px, h-32, #DEDEDE 보더) 안에 native `<input>` 4개 + "." 구분자. 동작은 FR-016의 전부: 숫자만, 옥텟당 최대 3자리, 3자리 입력 시 다음 옥텟 포커스. 0~255·완전성 검증 없음.

**Rationale**: innogrid Input 4개를 나란히 두면 보더 4개가 되어 Figma(단일 박스)와 다름. "의미 있는 UI 요소 직접 구현은 대응 부재 시 허용"(design-system rule) 충족 — 부재 확인 완료.

## R-06. 신규 innogrid-ui 사용 요소 — MCP·설치본 검증 완료

| 요소 | MCP 근거 | 설치본(0.0.54) |
|---|---|---|
| **RadioGroupButton**(생성 방식) | props(id/value/label/disabled/standalone…) + 예제 14건 — `options/value/onValueChange/orientation="vertical"` 그룹 예제 확인 | form.d.ts export ✔ |
| **onClickRow + activeRowId**(작업 대상 행) | Table props: `activeRowId` — "**다중 선택 시 작업 대상 행 강조**"(이 화면의 정확한 용도), `onClickRow` 예제(TBL-FEEDBACK-ROW) | type.d.ts ✔ |
| 다중 선택(HeaderCheckbox/CellCheckbox/useMultiSelect) | 006 검증 완료 | ✔ |
| Select `label`/Badge/Modal/AlertDialog/Tabs/Progress 등 | 005/006 검증 완료(메모리 innogrid-ui-verified-constraints) | ✔ |
| 링크 셀 행 클릭 차단 | TBL-SYS-GUARD `data-skip-row-click` — 006 실행 검증 | 런타임 계약 |

## R-07. 직접 구현 허용 대상 (부재 확인 완료)

1. **IpOctetInput** (R-05)
2. **안내 배너**(모달 제목 하단 gray-25 박스) — 46종 대조 부재, 단순 div(Tailwind)
3. **링크 셀 렌더러**(구역·서브넷·할당 자원) — 텍스트 링크 컴포넌트 부재(004~006 기확인)
4. **IpStatusBadge** — Badge 사용 래퍼(직접 구현 아님): status→라벨('할당됨'/'예약됨')·color 매핑을 목록·패널·상세 3곳에서 공유

## R-08. 구현 단계 이월 확인 항목 — 구현에서 전부 확정 (2026-09-01)

| ID | 항목 | 확인 결과 |
|---|---|---|
| R-08a | '예약됨' 칩 color | **`warning`(#FCF5CA/#F5AB00 노랑) 확정** — 렌더 대조 결과 할당됨(초록)과 명확히 구분되고 '예약' 의미에 자연스러움. IpStatusBadge에 매핑 고정 |
| R-08b | `isDisabled` 시각 | 렌더 결과 회색 배경·조작 차단으로 Figma(gray-10) 비활성 표현과 시각적으로 일치 — 실행 화면 대조 통과, 스타일 재정의 없음 |
| R-08c | 클릭 분리 | **완벽 분리 실증** — 체크박스 클릭은 다중 선택만 토글(activeRowId·하단 패널 불변), 행 본문 클릭은 작업 대상만 지정(체크 선택 불변), 링크 셀은 라우팅만. data-skip-row-click 보강 불필요 |
| R-08d | activeRowId 하이라이트 | 렌더 확인 — 연한 강조로 표시(Table 내장 표현 범위 내), 하단 패널과 함께 동작 |

## R-09. 라우트·메뉴

**Decision**: menuTree `/network/ip-address`("IP주소") 리프 기존재(`menuTree.ts:55`) — pageElements/pageHandles 등록 + `{ path:'network/ip-address/:ipId', handle:{breadcrumb:['CMP','네트워크','IP주소','상세'], title:'IP 주소 상세'} }` 1건. LNB 활성은 prefix 매칭 보장(005 검증).

## R-10. Figma asset 정책

**Decision**: 임시 URL 잔존 금지(승계). 이 화면의 시각 요소는 전부 컴포넌트 내장 + **기존 openstack.png(shared 승격)**로 충당 — 신규 다운로드 필요 건 0건. IP 입력의 "." 구분자는 텍스트로 렌더(svg 불필요), 필수 별표는 선례 방식(텍스트 `*`).
