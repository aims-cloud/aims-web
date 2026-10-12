# Research: Openstack 네트워크 > 보안 그룹 UI — 확인되지 않는 항목과 구현 결정

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-10-12

Figma 섹션 611:21709(5프레임 + 라벨)와 기존 코드(030 이미지·029 사양·028 가상서버)로 확정되지 않는 항목을 정리한다. 사용자 clarify 세션(2026-10-12)에서 확정된 3건은 결정만 인용하고, 그 외 구현에 필요한 항목은 029·030 선례를 기준으로 결정한다. 모든 결정은 "API 미연동 상태에서 보안 그룹·규칙이 서버에 적용된 것처럼 표시하지 않는다"는 제약 아래에 있다.

판정 기준(헌장 II 우선순위): 현재 사용자 요청 → spec(clarify 포함) → 기존 프로젝트 패턴(030·029·028) → 외부 문서(OpenStack Neutron 용어) → 추론.

---

## R-01 행 선택·해제·다른 행 전환 시 하단 영역 상태

**Figma**: 611:21873에서 3번째 행 하이라이트 + 하단 탭 3개. 611:20882(선택 없음)에는 하단 영역이 없다. 닫기 수단·재클릭 동작은 없다.

**결정** (spec Clarification "단일 선택", 029 R-01·030 R-01 동일):

| 상황 | 하단 영역 | 비고 |
|---|---|---|
| 선택 없음 | 안내 문구 `"보안 그룹을 선택하면 상세 정보가 표시됩니다."`, `min-h-[120px]` | 목록 높이 변동 방지 |
| 행 A 클릭 | 탭 3개(상세 활성) + "상세 보기" | 비제어 Tabs 초기 인덱스 0 = 상세 |
| A 선택 중 B 클릭 | 패널은 재마운트하지 않아 활성 탭 유지. 탭 콘텐츠 3개 모두 `key={securityGroupId}`로 재마운트 → 규칙·이력 탭의 검색어·정렬·페이지가 B 기준으로 초기화 | 029 D-2 패턴. 사용자 plan 지시 "다른 보안 그룹 선택 시 규칙·이력이 새 대상 데이터로 전환" |
| 같은 행 재클릭 | 선택 유지(`keepCurrentIfEmpty`) | |
| 검색·새로고침으로 A가 필터 결과에서 사라짐 | 선택 해제 → 안내 | `reconcileSelection` |
| 닫기 수단 | 없음 | |

설치본 Tabs는 automatic 모드에서 내부 인덱스가 0으로 시작해 value 제어가 불가하다(메모리 028 노트). 따라서 "활성 탭 유지"는 패널 비재마운트로만 달성하며, 탭 콘텐츠 key 재마운트가 탭 내부 상태 초기화를 맡는다.

---

## R-02 "상세 보기" → 별도 상세 경로와 목록 복귀

**Figma**: 611:21873·611:22384·611:23143 우측 tertiary "상세 보기", 611:23962 상세 페이지. 프로토타입 연결·뒤로 가기·목록 링크 없음.

**결정** (029 R-02·030 R-02 동일):

| 항목 | 결정 |
|---|---|
| URL | `/openstack/network/security-groups/:securityGroupId` (securityGroupId = fixture 결정적 UUID 원문) |
| 이동 | 같은 창 `navigate`. 새 창·모달 아님 |
| 라우트 위치 | 030 상세 라우트 바로 뒤, `openstack/*` 폴백 앞 |
| handle | `breadcrumb: ['OPENSTACK','네트워크','보안 그룹','상세']`, `title: '보안 그룹 상세'` (spec SG-DIFF-005) |
| LNB 활성 | 접두어 매칭으로 "보안 그룹" 유지. 네트워크 그룹 펼침 |
| 목록 복귀 | 브라우저 뒤로 가기, LNB "보안 그룹". 전용 "목록으로" 버튼은 정상 상태에 두지 않음 |
| 복귀 후 상태 | 초기 상태(검색 없음·정렬 없음·1페이지·선택 없음). 선택 복원 없음 |
| 미존재 ID | `"존재하지 않는 보안 그룹입니다."` + "목록으로 이동" 링크, `role="status"` |

경로 세그먼트는 메뉴 트리에 이미 등록된 `security-groups`(복수형)를 그대로 쓴다. 028~030의 단수형과 다르지만 메뉴 트리가 기준이다(002 FR-022).

---

## R-03 목록 검색 대상·적용 시점

보안 그룹명 단일 컬럼 부분 일치, `trim().toLowerCase()`, Enter(`SearchInput onSearch`) 적용. 적용 시 1페이지·선택 해제. 공백만이면 전체. 030 `matchesImageSearch`와 같은 형태의 `matchesSecurityGroupSearch(group, keyword)` [spec Clarification, 030 준용].

---

## R-04 규칙 탭 검색 대상 (clarify 확정)

Direction·Ether Type·IP Protocol·Port Range·Remote IP Prefix·Remote Security Group 6개의 **표시 문자열**("전체"·"-" 포함) 중 하나라도 부분 일치(대소문자 무시). 배포영역 제외. 구현은 `matchesRuleSearch(ruleView, keyword)`로 두되, 규칙 행의 표시 문자열을 먼저 만든 뒤(`toRuleView`) 그 값에 대해 검색·정렬한다(R-08). 029 `useTabTableState`의 `pick: (row) => string`은 단일 컬럼이므로, 이 feature의 탭 상태 훅은 `pick: (row) => readonly string[]`(검색 대상 문자열 묶음)을 받도록 작성한다. 행위 이력 탭은 `[row.user]` 하나만 넘긴다.

---

## R-05 새로고침

| 위치 | 초기화 범위 | 유지 |
|---|---|---|
| 목록 툴바 | 검색어 `''`·선택 `{}`·`pageResetKey++`·`refreshKey++`(툴바·Table 재마운트로 정렬·페이지 초기화) | – |
| 규칙 탭 | 그 탭의 검색어·정렬·페이지(`useTabTableState.onRefresh` + `refreshKey` 재마운트) | 목록 선택·활성 탭 |
| 행위 이력 탭 | 동일 | 동일 |

데이터는 fixture 동일. 지연·스피너·토스트 없음 [spec Clarification, 029 R-04·R-07 동일].

---

## R-06 생성·삭제·규칙 생성·삭제·엑셀의 UI 범위 (clarify 확정 + SG-DIFF-007)

| 버튼 | 위치 | 컴포넌트 | 상태 | `title` |
|---|---|---|---|---|
| 생성 | 목록 | `Button color="primary"` | disabled | `DISABLED_TITLE_UNDEFINED` |
| 삭제 | 목록·상세 페이지 | `Button color="secondary"` | disabled | 동일 |
| 생성 | 규칙 탭(하단·상세) | `Button color="secondary"` | disabled | 동일 |
| 삭제 | 규칙 탭(하단·상세) | `Button color="secondary"` | disabled | 동일 |
| 엑셀 | 목록 | `IconButton icon="excel"` | disabled | 동일 |
| 새로고침 | 목록·규칙 탭·행위 이력 탭 | `IconButton icon="refresh"` | enabled | – |
| 상세보기(셀) | 행위 이력 행 | `Button size="small" color="tertiary"` | disabled | 동일 |

Figma 611:22384의 규칙 탭 생성 버튼이 normal 색이어도 결과 화면이 없으므로 비활성이다(SG-DIFF-007). `DropdownMenu`·`AlertDialog`·`Modal`·토스트 미사용. repository 쓰기 메서드 없음. 하단 규칙 탭·상세 페이지 규칙 탭의 툴바는 같은 컴포넌트다.

---

## R-07 행위 이력 fixture (clarify 확정, SG-DIFF-008)

보안 그룹 ID를 `targetId`로 갖는 결정적 샘플 행을 보안 그룹당 0~3건 둔다. 값 규칙:

| 필드 | 값 규칙 |
|---|---|
| `user` | `fixture-user-01` ~ `fixture-user-03` (실제 계정으로 오인 불가) |
| `clientIp` | 문서용 예약 대역 `192.0.2.x` / `198.51.100.x` (RFC 5737) |
| `operation` | "보안 그룹 생성" · "규칙 추가" · "규칙 삭제" · "설명 변경" (화면 용어 범위) |
| `content` | 대상 보안 그룹명과 작업을 조합한 짧은 문구(예: "default 규칙 추가 (ingress TCP 22)") |
| `result` | `'성공' \| '실패' \| '진행 중'` (028 `OsHistoryResult`와 같은 집합) |
| `description` | `string \| null` (null 1건 이상) |
| `createdAt` / `completedAt` | 고정 문자열 `2026-05-DD HH:mm:ss`, `completedAt` null 1건 이상("진행 중") |

028과 달리 생성 헬퍼로 분산 생성하지 않고 명시적 배열로 둔다(결정적·검토 가능). 이력 0건 보안 그룹을 다수 포함한다. 029와 달리 `listHistories(targetId)`는 실제 필터 결과를 돌려준다.

---

## R-08 규칙 표시값 의미와 저장 형식 (clarify 확정, SG-DIFF-009)

| 필드 | 저장 타입 | 표시(`toRuleView`) | 비고 |
|---|---|---|---|
| `direction` | `'ingress' \| 'egress'` | 원문 | |
| `etherType` | `'IPv4' \| 'IPv6'` | 원문 | |
| `ipProtocol` | `'tcp' \| 'udp' \| 'icmp' \| null` | null → "전체", 그 외 대문자 "TCP"/"UDP"/"ICMP" | Figma "전체" = 미지정 |
| `portRangeMin` / `portRangeMax` | `number \| null` 쌍 | 둘 다 null → "전체"; `min === max` → `"22"`; 그 외 `"80 - 443"` | 한쪽만 null인 규칙은 fixture 금지 |
| `remoteIpPrefix` | `string \| null` | null → "-" | CIDR |
| `remoteSecurityGroupName` | `string \| null` | null → "-" | `remoteIpPrefix`와 상호 배타 |
| 배포영역 | (규칙 필드 없음) | 소속 보안 그룹의 `deploymentZone` | `toRuleView(rule, group)` |

표시 문자열을 가진 `OsSecurityGroupRuleView`를 한 번 만들어 Table `data`로 넘기면 정렬·검색·셀 렌더가 모두 표시값 기준이 되어 FR-042 "정렬·검색은 표시 문자열 기준"을 한 곳에서 만족한다. 원시 포트 숫자 정렬은 요구에 없으므로 문자열 정렬을 쓴다.

---

## R-09 상세 정보 항목 (Figma 611:21873 / 611:23962)

4항목 2행: 배포영역 · ID / 보안 그룹명 · 설명. `buildSecurityGroupDetailItems(group)` → `KeyValueItem[4]`. 설명 null → "-"(`textOrDash`). 긴 보안 그룹명·설명은 `KeyValueTable` 값 셀 기본 `truncate` + `title`. Figma ID "-"는 자리표시자(SG-DIFF-001).

---

## R-10 하단 패널·상세 페이지의 탭 구성

| 위치 | 탭 | 기본 활성 | 우측 버튼 |
|---|---|---|---|
| 하단 패널 | 상세 · 보안 그룹 규칙 · 행위 이력 | 상세 | "상세 보기" |
| 상세 페이지(카드 아래) | 보안 그룹 규칙 · 행위 이력 | 보안 그룹 규칙 | 없음(SG-DIFF-006) |

029와 같이 `LIST_PANEL_TABS`·`DETAIL_PAGE_TABS = LIST_PANEL_TABS.filter(id !== 'detail')`로 정의한다. 규칙 탭·행위 이력 탭 컴포넌트는 두 위치에서 같은 것을 쓴다.

---

## R-11 라우트 등록 방식

030 D-1과 동일: `openstackPageElements`·`openstackPageHandles` 맵에 `/openstack/network/security-groups` 항목 추가 + 상세 라우트 1건(030 상세 라우트 바로 뒤). `openstackMenuTree.ts`(이미 "보안 그룹" 리프 존재)·`NotImplementedPage`·CMP 맵·028~030 항목은 수정하지 않는다. 002 `contracts/routes.md`는 (a) 네트워크 그룹 행을 "빈 그룹"에서 리프 2개로, (b) 리프 표에 보안 그룹·유동 IP 행 추가(보안 그룹 = 구현 specs/031, 유동 IP = 미구현)로 갱신한다(FR-005).

---

## R-12 공용 컴포넌트 재사용 범위

- `shared/components/KeyValueTable`·`ContentCard`·`EmptyTabContent` 재사용 검토: `EmptyTabContent`는 029에서 빈 탭 문구 용도였으나 이 feature의 빈 결과는 Table `emptyMessage`로 표시하므로 사용하지 않는다.
- `shared/components/HistoryTable`은 CMP 8컬럼 임시 표로 Figma 9컬럼과 다르다 — 사용하지 않는다.
- 029의 `OpenstackFlavorTabTable`·`OpenstackFlavorTabToolbar`·`useTabTableState`·`FlavorHistoryTab`·`detailTabs`는 feature 간 import 금지로 보안 그룹 feature에 같은 형태로 둔다. 탭 툴바는 029(검색+새로고침)에 더해 규칙 탭용 좌측 버튼 슬롯이 필요하므로 `leading?: ReactNode` prop을 가진 하나의 `SecurityGroupTabToolbar`로 통합한다.
- 선택 규칙 순수 함수는 네 번째 복제가 된다. `shared/` 승격은 028~030 파일 수정을 수반해 이번 범위 밖(헌장 V). plan 「남은 문제」에 기록.

---

## R-13 안정적인 상세 경로와 fixture ID 매핑

030 R-13 동일. ID는 `00000000-0000-4000-8002-0000000000NN` 결정적 UUID(029 `-8000-`, 030 `-8001-`과 세그먼트로 구분). 규칙 ID는 `00000000-0000-4000-8012-0000000000NN`, 이력 ID는 `00000000-0000-4000-8022-0000000000NN`. 페이지는 `useParams().securityGroupId`로 `repository.getSecurityGroup(id)` 조회, `undefined`면 안내. 무결성 테스트가 ID 형식·유일성·참조 무결성(모든 규칙·이력의 소속 ID가 보안 그룹 fixture에 존재)을 검증한다.

---

## R-14 목록·하단 패널·별도 상세가 공유하는 하나의 화면 모델

`model/securityGroupScreenModel.ts`에 `selectSecurityGroupScreenModel(repository, id): OsSecurityGroupScreenModel | null`.

```ts
interface OsSecurityGroupScreenModel {
  group: OsSecurityGroup                       // listSecurityGroups()의 요소와 동일 참조
  detailItems: KeyValueItem[]                  // 4항목
  rules: readonly OsSecurityGroupRuleView[]    // toRuleView(rule, group) — 표시 문자열 포함
  histories: readonly OsSecurityGroupHistory[] // targetId === group.id
}
```

하단 패널과 상세 페이지는 이 모델만 받는다. 목록 셀 "설명"과 `detailItems`의 설명은 같은 `textOrDash`를 쓴다. 규칙·이력은 셀렉터가 ID로 조회해 묶으므로 "다른 보안 그룹의 규칙이 섞이는" 오류를 한 곳에서 막는다.

---

## R-15 목록 검색·정렬·페이지네이션 후 선택 행과 하단 패널의 관계

029 R-15 동일: 선택은 행 ID 기준. 정렬·페이지 이동·페이지 크기 변경은 선택·패널 유지. 검색 Enter는 항상 해제. 선택 행이 필터 결과 전체에서 빠지면 effect로 해제. 규칙·이력 탭의 검색·정렬·페이지는 목록과 완전히 독립이다(탭 컴포넌트 로컬 상태, 사용자 plan 지시 "목록과 규칙 테이블의 상태 분리").

---

## R-16 AppLayout·디자인 토큰 재사용 범위

029 R-16 동일. 페이지 루트 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 제목·breadcrumb은 handle만. 색·간격은 Tailwind 토큰(`gray-75`·`gray-300`)만. 하단 패널 높이는 탭 내용에 따라 자연 높이(규칙·이력 탭 표는 `grid h-[300px]` 고정).

---

설치본 재확인 2026-10-12(T002): `@innogrid/ui` 0.0.54 d.ts — Button `color: primary|secondary|tertiary|negative|focus`·`size: small`·`disabled`(Primitive button 속성), IconButton `icon` 유니온에 `excel`·`refresh` 포함·`tooltip`, SearchInput `onSearch(value)`·`customSize{width}`, Table `emptyMessage`·`getRowId`·`useClientPagination`·`totalCount`·`rowSelection`/`setRowSelection`, Tabs `labels: string[]`·`components: ReactNode[]` 모두 029·030 사용 형태 그대로 존재. R-12 보완: 상세 항목의 span은 model 계층이 `.tsx`를 import하면 `node --test`가 로드 실패하므로(메모리 030) `components/TruncatedText.tsx` 대신 030과 같이 `createElement('span', …)`을 model에서 사용한다. `TruncatedText.tsx`는 목록 표 셀 전용.

---

## R-17 Figma 스크린샷 기준 시각 검증

`figma-screens/01~05` 5장을 1920 폭에서 대조한다. 의도된 차이: 값(fixture), ID 실값, 규칙 "배포영역" 표기(Figma "배포 영역"), Remote 없음 "-"(Figma 빈 셀), 상세 breadcrumb 4단계, 상세 페이지 "상세 보기" 버튼 없음, 규칙 탭 생성 버튼 비활성 색, 행위 이력 행 존재(Figma 0건). 대조 항목은 quickstart 「Figma 대조 체크」 표로 고정한다.

---

## R-18 테스트 범위

`npm test`(node --test, 순수 함수만). 보안 그룹 feature: 목록 검색 규칙·규칙 검색 규칙(6컬럼·배포영역 제외)·규칙 표시 변환(`toRuleView`: 전체/단일/범위/"-")·fixture 분포/무결성/참조 무결성·화면 모델(규칙·이력이 ID로 묶임, A→B 잔존 없음, 미존재 null)·선택 규칙·플랫폼 분리(028~030·CMP 모듈 미참조). 화면 동작·탭 전환·Badge 없음(이 feature는 Badge 미사용)은 quickstart 브라우저 시나리오.
