# Research: Openstack 네트워크 > 유동 IP UI — 확인되지 않는 항목과 구현 결정

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-10-12

Figma 섹션 611:24924(4프레임 + 라벨)와 기존 코드(031 보안 그룹·030 이미지·029 사양·028 가상서버)로 확정되지 않는 항목을 정리한다. 사용자 clarify 세션(2026-10-12)에서 확정된 3건(검색 대상·상태 집합/Badge 색·Fixed 라벨)은 결정만 인용하고, 그 외 구현에 필요한 항목은 031·030 선례를 기준으로 결정한다. 모든 결정은 "API 미연동 상태에서 유동 IP 할당·해제·네트워크 변경이 성공한 것처럼 표시하지 않는다"는 제약 아래에 있다.

판정 기준(헌장 II 우선순위): 현재 사용자 요청 → spec(clarify 포함) → 기존 프로젝트 패턴(031·030·029·028) → 외부 문서(OpenStack Neutron 용어) → 추론.

---

## R-01 행 선택·해제·다른 행 전환 시 하단 영역 상태

**Figma**: 611:25251에서 3번째 행 하이라이트 + 하단 탭 2개(상세·행위 이력). 611:24532(선택 없음)에는 하단 영역이 없다. 닫기 수단·재클릭 동작은 없다.

**결정** (spec Clarification "단일 선택", 031 R-01 동일):

| 상황 | 하단 영역 | 비고 |
|---|---|---|
| 선택 없음 | 안내 문구 `"유동 IP를 선택하면 상세 정보가 표시됩니다."`, `min-h-[120px]` | 목록 높이 변동 방지 |
| 행 A 클릭 | 탭 2개(상세 활성) + "상세 보기" | 비제어 Tabs 초기 인덱스 0 = 상세 |
| A 선택 중 B 클릭 | 패널은 재마운트하지 않아 활성 탭 유지. 탭 콘텐츠 2개 모두 `key={floatingIpId}`로 재마운트 → 이력 탭의 검색어·정렬·페이지가 B 기준으로 초기화. 상세 탭은 B의 항목으로 교체 | 031 D-2 패턴. 사용자 plan 지시 "다른 행 선택 시 이전 유동 IP의 상세·이력이 남지 않게 한다" |
| 같은 행 재클릭 | 선택 유지(`keepCurrentIfEmpty`) | |
| 검색·새로고침으로 A가 필터 결과에서 사라짐 | 선택 해제 → 안내 | `reconcileSelection` |
| 닫기 수단 | 없음 | |

설치본 Tabs는 automatic 모드에서 내부 인덱스가 0으로 시작해 value 제어가 불가하다(메모리 028 노트). "활성 탭 유지"는 패널 비재마운트로만 달성하며, 탭 콘텐츠 key 재마운트가 탭 내부 상태 초기화를 맡는다.

---

## R-02 "상세 보기" → 별도 상세 경로와 목록 복귀

**Figma**: 611:25251·611:25903 우측 tertiary "상세 보기", 611:26683 상세 페이지(프레임명은 `컴퓨트_보안그룹_상세`지만 내용은 유동 IP, FIP-DIFF-009). 프로토타입 연결·뒤로 가기·목록 링크 없음.

**결정** (031 R-02 동일):

| 항목 | 결정 |
|---|---|
| URL | `/openstack/network/floating-ips/:floatingIpId` (floatingIpId = fixture 결정적 UUID 원문) |
| 이동 | 같은 창 `navigate`. 새 창·모달 아님 |
| 라우트 위치 | 031 상세 라우트 바로 뒤, `openstack/*` 폴백 앞 |
| handle | `breadcrumb: ['OPENSTACK','네트워크','유동 IP','상세']`, `title: '유동 IP 상세'` (spec FIP-DIFF-007) |
| LNB 활성 | 접두어 매칭으로 "유동 IP" 유지. 네트워크 그룹 펼침 |
| 목록 복귀 | 브라우저 뒤로 가기, LNB "유동 IP". 전용 "목록으로" 버튼은 정상 상태에 두지 않음 |
| 복귀 후 상태 | 초기 상태(검색 없음·정렬 없음·1페이지·선택 없음). 선택 복원 없음 |
| 미존재 ID | `"존재하지 않는 유동 IP입니다."` + "목록으로 이동" 링크, `role="status"` |

경로 세그먼트는 메뉴 트리에 이미 등록된 `floating-ips`(복수형, 031 `security-groups`와 같은 형식)를 그대로 쓴다(002 FR-022).

---

## R-03 목록 검색 대상·적용 시점 (clarify 확정)

IP 주소 단일 컬럼 부분 일치, `trim().toLowerCase()`, Enter(`SearchInput onSearch`) 적용. 적용 시 1페이지·선택 해제. 공백만이면 전체. `"."`은 특별 처리하지 않는 단순 `includes`다("203.0.113" 앞부분 검색 가능). 031 `matchesSecurityGroupSearch`와 같은 형태의 `matchesFloatingIpSearch(floatingIp, keyword)`. Fixed 주소·Pool·배포영역·상태는 검색 대상이 아니다.

---

## R-04 행위 이력 탭 검색 대상

Figma 611:25903에 검색 대상 표기가 없다. 031·029와 같이 **사용자 컬럼 단일**. `useTabTableState(rows, pick)`의 `pick`은 031과 같은 `(row) => readonly string[]` 서명을 유지해(이력 탭은 `[row.user]`) 후속 메뉴에서 다중 컬럼 검색이 필요할 때 훅 서명을 바꾸지 않도록 한다.

---

## R-05 새로고침

| 위치 | 초기화 범위 | 유지 |
|---|---|---|
| 목록 툴바 | 검색어 `''`·선택 `{}`·`pageResetKey++`·`refreshKey++`(툴바·Table 재마운트로 정렬·페이지 초기화) | – |
| 행위 이력 탭 | 그 탭의 검색어·정렬·페이지(`useTabTableState.onRefresh` + `refreshKey` 재마운트) | 목록 선택·활성 탭 |

데이터는 fixture 동일. 지연·스피너·토스트 없음 [spec Clarification, 031 R-05 동일].

---

## R-06 "프로젝트에 IP 할당"·"액션"·엑셀의 UI 범위 (clarify 확정 + FIP-DIFF-010)

| 버튼 | 위치 | 컴포넌트 | 상태 | `title` |
|---|---|---|---|---|
| 프로젝트에 IP 할당 | 목록 | `Button color="primary"` | disabled | `DISABLED_TITLE_UNDEFINED` |
| 액션 | 목록·상세 페이지 | `Button color="secondary" variant="iconNext"` (030 액션 버튼과 동일 외형) | disabled | 동일 |
| 엑셀 | 목록 | `IconButton icon="excel"` | disabled | 동일 |
| 새로고침 | 목록·행위 이력 탭 | `IconButton icon="refresh"` | enabled | – |
| 상세보기(셀) | 행위 이력 행 | `Button size="small" color="tertiary"` | disabled | 동일 |

"액션"은 Figma에 펼침 상태·항목이 없으므로 `DropdownMenu`를 쓰지 않고 항목을 두지 않는다 — 항목을 만들면 결과 화면 없는 동작(연결·해제·반납 등)을 추측하는 것이 된다(헌장 II). 030 `OpenstackImageToolbar`의 "액션" 버튼과 같은 비활성 chevron 버튼 1개다. `AlertDialog`·`Modal`·토스트 미사용. repository 쓰기 메서드 없음. 목록 툴바와 상세 페이지 툴바의 "액션" 버튼은 외형·title이 같다.

---

## R-07 행위 이력 fixture (031 SG-DIFF-008 준용, FIP-DIFF-012)

유동 IP ID를 `targetId`로 갖는 결정적 샘플 행을 유동 IP당 0~3건 둔다. 값 규칙:

| 필드 | 값 규칙 |
|---|---|
| `user` | `fixture-user-01` ~ `fixture-user-03` (실제 계정으로 오인 불가) |
| `clientIp` | 문서용 예약 대역 `192.0.2.x` / `198.51.100.x` (RFC 5737) |
| `operation` | "프로젝트에 IP 할당" · "IP 연결" · "IP 연결 해제" · "설명 변경" (화면 용어 범위) |
| `content` | 대상 IP 주소와 작업을 조합한 짧은 문구(예: "203.0.113.10 연결 (web-01)") |
| `result` | `'성공' \| '실패' \| '진행 중'` (028·031 `OsHistoryResult`와 같은 집합) |
| `description` | `string \| null` (null 1건 이상) |
| `createdAt` / `completedAt` | 고정 문자열 `2026-05-DD HH:mm:ss`, `completedAt` null 1건 이상("진행 중") |

이력 행은 **과거 기록의 샘플**이며 현재 화면에서 어떤 동작이 실행됐음을 뜻하지 않는다. 이력 행의 작업과 그 유동 IP의 현재 상태·Fixed 주소 사이에 인과를 암시하는 문구("할당 완료되어 Active로 변경됨" 등)를 쓰지 않는다. 명시적 배열로 두고(생성 헬퍼 없음), 이력 0건 유동 IP를 다수 포함한다. `listHistories(targetId)`는 실제 필터 결과를 돌려준다.

---

## R-08 IP 주소·Fixed 주소·Pool·상태 표시 규칙 (clarify 확정, FIP-DIFF-002·003·004)

| 필드 | 저장 타입 | 목록 표시 | 상세 표시 | 비고 |
|---|---|---|---|---|
| `ipAddress` | `string` | 원문 (컬럼 "IP 주소") | 원문 (항목 "IP 주소") | fixture 내 유일. Figma 값(192.168.110.221 / .152) 미복사. 목록·상세 동일 값(FIP-DIFF-002) |
| `fixedIpAddress` | `string \| null` | `textOrDash` (컬럼 **"Fixed 주소"**) | `textOrDash` (항목 **"Fixed IP"**) | 라벨은 각 화면 Figma 원문(FIP-DIFF-003). 같은 필드·같은 포맷 함수 |
| `pool` | `string` | 원문 (컬럼 "Pool") | 원문 (항목 "Pool") | 외부 네트워크 이름, 소문자 원문 |
| `status` | `'Active' \| 'Down' \| 'Error'` | `Badge` (컬럼 "상태") | 같은 `Badge` 렌더 함수 (항목 "상태") | `statusBadgeColor`: Active → `important`, Down·Error → `neutral` (설치본 BadgeProps color 유니온 확인: `important`·`error`·`warning`·`normal`·`neutral`·…). 표시 문자열 = 저장값 원문(첫 글자 대문자, Figma "Down" 표기) |
| `description` | `string \| null` | (목록 컬럼 없음) | `textOrDash` (항목 "설명") | |
| `id` | `string` | (목록 컬럼 없음) | 원문 (항목 "ID") | Figma "-"는 자리표시자(FIP-DIFF-001) |

정렬 accessor는 전부 표시 문자열(Fixed 주소는 `textOrDash` 결과, 상태는 원문 문자열). Badge 렌더 함수는 model 계층이 `.tsx`를 import할 수 없으므로(메모리 030) `components/FloatingIpStatusBadge.tsx`의 `renderFloatingIpStatus`를 페이지가 `buildFloatingIpDetailItems(floatingIp, renderStatus)`에 주입한다(030 `buildImageDetailItems` 패턴).

---

## R-09 미할당 유동 IP의 빈 값 처리 (FR-063)

| 상태 | `fixedIpAddress` | 목록 "Fixed 주소" | 상세 "Fixed IP" |
|---|---|---|---|
| Active | 사설 대역 문자열(예: `10.0.1.12`) | 원문 | 원문 |
| Down | `null` | "-" | "-" |
| Error | `null` | "-" | "-" |

OpenStack에서 유동 IP의 `fixed_ip_address`는 포트에 연결됐을 때만 존재하고 상태가 ACTIVE가 된다. fixture는 이 관계를 고정하며 무결성 테스트가 검증한다. 설명 null은 상태와 무관하다. 빈 값은 전부 "-"(프로젝트 공통 표기)이며 빈 셀·"없음"·"N/A"를 쓰지 않는다. "미할당"이라는 추가 라벨·배지는 Figma에 없으므로 만들지 않는다.

---

## R-10 상세 정보 항목 (Figma 611:25251 / 611:26683)

7항목 4행. `KeyValueTable`은 items를 2개씩 한 행에 놓으므로 좌·우 교대 순서로 나열한다:

| # | 라벨 | 값 | 열 |
|---|---|---|---|
| 1 | 배포영역 | `deploymentZone` | 좌 |
| 2 | ID | `id` | 우 |
| 3 | IP 주소 | `ipAddress` | 좌 |
| 4 | 상태 | `renderStatus(status)` (Badge) | 우 |
| 5 | Fixed IP | `textOrDash(fixedIpAddress)` | 좌 |
| 6 | Pool | `pool` | 우 |
| 7 | 설명 | `textOrDash(description)` (span + `title`) | 좌(단독) |

홀수(7개)이므로 마지막 행은 설명만 있고 우열이 없다. Figma 611:25251·611:26683에서 4행째 설명 값 셀이 행 전체 폭(라벨 160 + 값 1444)으로 뻗어 있으므로 `KeyValueTable fullWidthLastRow` 를 쓴다(011 로그 관리 선례와 같은 표현). `buildFloatingIpDetailItems(floatingIp, renderStatus)` → `KeyValueItem[7]`. 하단 상세 탭과 상세 카드가 같은 빌더를 쓴다(FR-032).

---

## R-11 하단 패널·상세 페이지의 탭 구성

| 위치 | 탭 | 기본 활성 | 우측 버튼 |
|---|---|---|---|
| 하단 패널 | 상세 · 행위 이력 | 상세 | "상세 보기" |
| 상세 페이지(카드 아래) | 행위 이력 | 행위 이력 | 없음(FIP-DIFF-008) |

`LIST_PANEL_TABS`(2)·`DETAIL_PAGE_TABS = LIST_PANEL_TABS.filter(id !== 'detail')`(1). 029 사양과 동일 구성이며 탭 1개도 `Tabs labels/components`로 그린다(030 "탭 1개 Tabs" 선례). 행위 이력 탭 컴포넌트는 두 위치에서 같은 것을 쓴다.

---

## R-12 라우트 등록 방식

031 R-11과 동일: `openstackPageElements`·`openstackPageHandles` 맵에 `/openstack/network/floating-ips` 항목 추가 + 상세 라우트 1건(031 상세 라우트 바로 뒤). `openstackMenuTree.ts`(이미 "유동 IP" 리프 존재)·`NotImplementedPage`·CMP 맵·028~031 항목은 수정하지 않는다. 002 `contracts/routes.md` 리프 표 8행(유동 IP)을 "미구현 안내 자리표시"에서 "**구현 — specs/032**(`OpenstackFloatingIpPage`, handle …). 상세 `/openstack/network/floating-ips/:floatingIpId` → `OpenstackFloatingIpDetailPage`"로 갱신한다(FR-005).

---

## R-13 공용 컴포넌트 재사용 범위

- `shared/components/KeyValueTable`(`fullWidthLastRow`)·`ContentCard` 재사용. `EmptyTabContent`는 빈 결과를 Table `emptyMessage`로 표시하므로 미사용(031 동일). `shared/components/HistoryTable`(CMP 8컬럼)은 Figma 9컬럼과 달라 미사용.
- 031의 `SecurityGroupTabToolbar`·`SecurityGroupTabTable`·`useTabTableState`·`SecurityGroupHistoryTab`·`detailTabs`·`securityGroupSelection`·`TruncatedText`는 feature 간 import 금지로 유동 IP feature에 같은 형태로 둔다. 탭 툴바의 `leading` 슬롯은 이 feature에서 쓰지 않지만(행위 이력 탭만 있음) 031과 같은 서명을 유지해 복제 간 차이를 줄인다.
- 030의 `ImageStatusBadge` + `renderImageStatus` 주입 패턴을 `FloatingIpStatusBadge` + `renderFloatingIpStatus`로 재작성한다.
- 선택 규칙 순수 함수는 **다섯 번째** 복제, 탭 표/툴바/`useTabTableState`는 **세 번째** 복제가 된다. `shared/` 승격은 028~031 파일 수정을 수반해 이번 범위 밖(헌장 V). plan 「남은 문제」에 승격 후보로 다시 기록한다.

---

## R-14 안정적인 상세 경로와 fixture ID 매핑

031 R-13 동일. ID는 `00000000-0000-4000-8003-0000000000NN` 결정적 UUID(029 `-8000-`, 030 `-8001-`, 031 `-8002-`와 세그먼트로 구분). 이력 ID는 `00000000-0000-4000-8023-0000000000NN`. 페이지는 `useParams().floatingIpId`로 `repository.getFloatingIp(id)` 조회, `undefined`면 안내. 무결성 테스트가 ID 형식·유일성·참조 무결성(모든 이력의 `targetId`가 유동 IP fixture에 존재)·IP 주소 유일성을 검증한다.

---

## R-15 목록·하단 패널·별도 상세가 공유하는 하나의 화면 모델

`model/floatingIpScreenModel.ts`에 `selectFloatingIpScreenModel(repository, id, renderStatus): OsFloatingIpScreenModel | null`.

```ts
interface OsFloatingIpScreenModel {
  floatingIp: OsFloatingIp                       // listFloatingIps()의 요소와 동일 참조
  detailItems: KeyValueItem[]                    // 7항목 (R-10)
  histories: readonly OsFloatingIpHistory[]      // targetId === floatingIp.id
}
```

하단 패널과 상세 페이지는 이 모델만 받는다. 목록 셀 "Fixed 주소"·상태 Badge와 `detailItems`의 "Fixed IP"·상태는 같은 `textOrDash`·`renderFloatingIpStatus`를 쓴다. 이력은 셀렉터가 ID로 조회해 묶으므로 "다른 유동 IP의 이력이 섞이는" 오류를 한 곳에서 막는다. `renderStatus` 주입은 030 `selectImageScreenModel`과 같은 방식이다.

---

## R-16 목록 검색·정렬·페이지네이션 후 선택 행과 하단 패널의 관계

031 R-15 동일: 선택은 행 ID 기준. 정렬·페이지 이동·페이지 크기 변경은 선택·패널 유지. 검색 Enter는 항상 해제. 선택 행이 필터 결과 전체에서 빠지면 effect로 해제. 행위 이력 탭의 검색·정렬·페이지는 목록과 완전히 독립(탭 컴포넌트 로컬 상태, 사용자 plan 지시 "목록과 행위 이력의 검색·페이지 상태 분리").

---

## R-17 AppLayout·디자인 토큰 재사용 범위

031 R-16 동일. 페이지 루트 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 제목·breadcrumb은 handle만. 색·간격은 Tailwind 토큰(`gray-75`·`gray-300`)만. 하단 패널 높이는 탭 내용에 따라 자연 높이(이력 탭 표는 `grid h-[300px]` 고정). 목록 Table 래퍼 `grid h-[520px] shrink-0`.

설치본 재확인 2026-10-12: `@innogrid/ui` 0.0.54 d.ts — `BadgeProps.color` 유니온에 `important`·`neutral` 존재(`dist/components/badge/Badge.d.ts`), Button `variant="iconNext"`·`color`·`disabled`, IconButton `icon` 유니온 `excel`·`refresh`·`tooltip`, SearchInput `onSearch`·`customSize`, Table `emptyMessage`·`getRowId`·`useClientPagination`·`totalCount`·`rowSelection`, Tabs `labels`·`components` 모두 030·031 사용 형태 그대로 존재.

---

## R-18 Figma 스크린샷 기준 시각 검증

`figma-screens/01~04` 4장을 1920 폭에서 대조한다. 의도된 차이: 값(fixture), ID 실값, 목록·상세 IP 주소가 같은 값(Figma는 상충), 상세 breadcrumb 4단계, 상세 페이지 "상세 보기" 버튼 없음, 행위 이력 행 존재(Figma 0건), 상태 Active(초록)·Error 행 존재(Figma Down만), Fixed 주소 실값 행 존재(Figma 전부 "-"), 액션 버튼 비활성 색. 대조 항목은 quickstart 「Figma 대조 체크」 표로 고정한다.

---

## R-19 테스트 범위

`npm test`(node --test, 순수 함수만). 유동 IP feature: 목록 검색 규칙(IP 주소 부분 일치·공백·대소문자·타 컬럼 미검색·"." 단순 포함)·표시 포맷(`textOrDash`·`statusBadgeColor`)·fixture 분포/무결성/참조 무결성/Active↔Fixed 관계/IP 유일성·화면 모델(이력이 ID로 묶임, A→B 잔존 없음, 미존재 null, detailItems 7개 순서·라벨)·선택 규칙·플랫폼 분리(028~031·CMP 모듈 미참조). 화면 동작·탭 전환·Badge 색은 quickstart 브라우저 시나리오.
