# Research: Openstack 컴퓨트 > 이미지 UI — 확인되지 않는 항목과 구현 결정

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-10-12

Figma 섹션 611:19611(3프레임 + 라벨)과 기존 코드(029 사양·028 가상서버)로 확정되지 않는 항목을 정리한다. 사용자 clarify 세션(2026-10-02)에서 확정된 5건은 결정만 인용하고, 그 외 구현에 필요한 항목은 029 선례를 기준으로 결정한다. 모든 결정은 "API 미연동 상태에서 서버 작업이 완료된 것처럼 표시하지 않는다"는 제약 아래에 있다.

판정 기준(헌장 II 우선순위): 현재 사용자 요청 → spec(clarify 포함) → 기존 프로젝트 패턴(029·028) → 외부 문서(OpenStack Glance 용어) → 추론.

---

## R-01 행 선택 해제·다른 행 선택 시 하단 영역 상태

**Figma**: 611:19612에서 3번째 행 하이라이트 + 하단 탭 영역(탭 "상세" 1개). 611:18317(선택 없음)에는 하단 영역이 없다. 닫기 수단·재클릭 동작은 없다.

**결정** (spec Clarification "단일 선택", 029 R-01 동일):

| 상황 | 하단 영역 | 비고 |
|---|---|---|
| 선택 없음 | 안내 문구 `"이미지를 선택하면 상세 정보가 표시됩니다."`, `min-h-[120px]` | 목록 높이 변동 방지 |
| 행 A 클릭 | 탭 "상세" 1개 + "상세 보기" | 탭이 하나라 활성 탭 유지 문제 없음 |
| A 선택 중 B 클릭 | 내용이 B로 교체. 패널은 재마운트하지 않고 탭 콘텐츠만 `key={imageId}` | 029 D-2 패턴 유지(탭이 늘어나도 동일하게 동작) |
| 같은 행 재클릭 | 선택 유지(`keepCurrentIfEmpty`) | |
| 검색·새로고침으로 A가 필터 결과에서 사라짐 | 선택 해제 → 안내 | `reconcileSelection` |
| 닫기 수단 | 없음 | |

탭이 1개뿐이어도 Figma가 `탭_small_세트` 컴포넌트를 쓰므로 `Tabs labels={['상세']}`로 그린다. 탭 컴포넌트 없이 제목만 쓰는 대안은 Figma 밑줄 스타일(Openstack 주황)과 불일치해 기각.

---

## R-02 "상세 보기" → 별도 상세 경로와 목록 복귀

**Figma**: 611:19612 우측 tertiary "상세 보기", 611:20395 상세 페이지. 프로토타입 연결·뒤로 가기·목록 링크 없음.

**결정** (029 R-02·R-03 동일):

| 항목 | 결정 |
|---|---|
| URL | `/openstack/compute/image/:imageId` (imageId = fixture 결정적 UUID 원문) |
| 이동 | 같은 창 `navigate`. 새 창·모달 아님 |
| 라우트 위치 | 029 상세 라우트 바로 뒤, `openstack/*` 폴백 앞 |
| handle | `breadcrumb: ['OPENSTACK','컴퓨트','이미지','상세']`, `title: '이미지 상세'` (spec DIFF-004) |
| LNB 활성 | 접두어 매칭으로 "이미지" 유지 |
| 목록 복귀 | 브라우저 뒤로 가기, LNB "이미지", breadcrumb 링크(공통 레이아웃이 제공하는 경우). 전용 "목록으로" 버튼은 정상 상태에 두지 않음 |
| 복귀 후 상태 | 초기 상태(검색 없음·정렬 없음·1페이지·선택 없음). 선택 복원 없음 |
| 미존재 ID | `"존재하지 않는 이미지입니다."` + "목록으로 이동" 링크 |

---

## R-03 검색 대상·적용 시점 (clarify 확정)

가상서버 이미지명 단일 컬럼 부분 일치, `trim().toLowerCase()`, Enter(`SearchInput onSearch`) 적용. 적용 시 1페이지·선택 해제. 공백만이면 전체. 029 `matchesFlavorSearch`와 같은 형태의 `matchesImageSearch(image, keyword)`.

---

## R-04 새로고침 (clarify 확정)

목록 툴바 새로고침 = 검색어 `''`·선택 `{}`·`pageResetKey++`·`refreshKey++`(툴바·Table 재마운트로 정렬·페이지 초기화). 데이터는 fixture 동일. 지연·스피너·토스트 없음. 이 feature에는 탭 새로고침이 없다(행위 이력 탭 없음).

---

## R-05 생성·편집·삭제·액션·엑셀의 UI 범위 (clarify 확정)

| 버튼 | 위치 | 컴포넌트 | 상태 | `title` |
|---|---|---|---|---|
| 생성 | 목록 | `Button color="primary"` | disabled | `DISABLED_TITLE_UNDEFINED` |
| 편집 | 목록·상세 | `Button color="secondary"` | disabled | 동일 |
| 삭제 | 목록·상세 | `Button color="secondary"` | disabled | 동일 |
| 액션 | 목록·상세 | `Button color="secondary" variant="iconNext"` | disabled | 동일 |
| 엑셀 | 목록 | `IconButton icon="excel"` | disabled | 동일 |
| 새로고침 | 목록 | `IconButton icon="refresh"` | enabled | – |

`DropdownMenu`·`AlertDialog`·`Modal`·토스트 미사용. repository 쓰기 메서드 없음. 상세 페이지 우측 아이콘 영역은 Figma가 빈 프레임이므로 아무것도 두지 않는다(029 상세 페이지와 동일).

---

## R-06 상세 정보 라벨 "상세"의 의미 (spec DIFF-001)

Figma 611:19612·611:20395의 우열 두 번째 라벨은 "상세"이고 값은 상태 Badge다. 목록 컬럼 "상태"와 같은 값이므로 라벨을 **"상태"**로 표시한다. `buildImageDetailItems`의 라벨 상수에 `'상태'`를 쓰고 Figma 원문 "상세"는 spec DIFF에만 남긴다.

---

## R-07 가시성·보호됨·상태의 표시값 (clarify 확정 + DIFF-002)

| 필드 | 저장 값 | 표시 | Badge |
|---|---|---|---|
| `status` | `'Active' \| 'Queued' \| 'Saving' \| 'Deactivated'` | 원문 | Active → `important`(028 Active와 동일 초록), 그 외 → `neutral` |
| `visibility` | `'public' \| 'private'` | `visibilityLabel`: public → "공용", private → "비공용" | 텍스트 |
| `isProtected` | `boolean` | `yesNo`: "예"/"아니오" | 텍스트 |

상세 정보의 보호됨에 가시성 값("공용")을 넣은 Figma 예시는 오기로 보고 fixture boolean을 쓴다. Badge 색 값은 028 `serverStatusBadgeColor`가 설치본에서 검증한 `BadgeProps['color']` 유니온(`important`·`neutral`)만 사용한다. 상세 탭·카드의 상태 값은 목록 셀과 **같은 `ImageStatusBadge` 요소**를 `KeyValueItem.value`(ReactNode)로 넣어 FR-031(Badge 포함 동일)을 만족한다.

---

## R-08 크기 표시 규칙 (spec DIFF-008, [제안] 유지)

`sizeMb: number`(정수 MB) 저장, `formatSize(mb)`: `mb % 1024 === 0 ? "N GB" : "N MB"`. 029 `formatMemory`와 같은 규칙이나 feature 간 import 금지라 이미지 feature에 재정의한다. 정렬은 `accessorKey: 'sizeMb'` 원시 숫자. API 연동 시 응답 단위(Glance `size`는 바이트)에 맞춰 변환 함수만 교체한다.

---

## R-09 디스크 포맷 값 집합 ([제안])

`diskFormat: 'qcow2' | 'raw' | 'iso' | 'vmdk'` 소문자 유니온, 표시는 원문. Figma에는 qcow2만 있으므로 fixture는 qcow2 다수 + 나머지 소수. 정렬은 문자열.

---

## R-10 긴 이미지명 처리 (사용자 plan 지시)

**관찰**: Figma 예시 `OP-Rocky-9.6-Minimal-10G`(24자)는 232px 컬럼에 들어간다. 실제 Glance 이미지명은 60자를 넘기도 한다.

**결정**:
- 목록 셀: 설치본 Table 셀의 기본 overflow 처리에 맡기되, 이미지명 셀은 `cell`에서 `<span title={name} className="block truncate">{name}</span>`으로 렌더해 잘림 시 전체 이름을 네이티브 툴팁으로 노출한다. 컬럼 폭은 변경하지 않는다(`ColDef.size` 미반영 — 메모리 028 노트).
- 상세 정보: `KeyValueTable` 값 셀이 이미 `truncate`이므로 그대로 쓰고, 이미지명 항목만 `value`에 `title` 속성이 있는 span을 넣는다.
- fixture: 60자 이상 이미지명 1건, 공백·점·하이픈을 섞은 이름 포함. 줄바꿈·2행 표시·폭 자동 확장은 Figma에 없으므로 하지 않는다.

---

## R-11 라우트 등록 방식

029 D-1과 동일: `openstackPageElements`·`openstackPageHandles` 맵에 `/openstack/compute/image` 항목 추가 + 상세 라우트 1건 추가(029 상세 라우트 바로 뒤). `openstackMenuTree.ts`(이미 "이미지" 리프 존재)·`NotImplementedPage`·CMP 맵·028·029 항목은 수정하지 않는다. 002 `contracts/routes.md`의 이미지 행을 "구현 — specs/030"으로 갱신.

---

## R-12 공용 컴포넌트 재사용 범위

- `shared/components/KeyValueTable`·`ContentCard` 그대로 재사용. `EmptyTabContent`는 이 feature에 빈 탭이 없어 사용하지 않는다.
- 029 feature의 `OpenstackFlavorToolbar`·`OpenstackFlavorTable`·`OpenstackFlavorDetailPanel`·`OpenstackFlavorUnavailable`·`flavorSelection.ts`는 도메인 타입에 결합돼 있고 feature 간 import를 금지하므로 이미지 feature에 같은 형태로 둔다(029 R-11과 같은 판단). `OpenstackFlavorTabToolbar`·`OpenstackFlavorTabTable`·`useTabTableState`는 행위 이력 탭이 없어 **복제하지 않는다**.
- 선택 규칙 순수 함수(`reconcileSelection`·`selectedIdOf`·`keepCurrentIfEmpty`)는 도메인 비의존이지만 세 번째 복제가 된다. `shared/`로 승격하는 것은 029·028 파일 수정(불변 요구)을 수반하므로 이번에는 복제하고, plan 「남은 문제」에 승격 후보로 기록한다(헌장 V).

---

## R-13 안정적인 상세 경로와 fixture ID 매핑

029 R-13 동일. ID는 `00000000-0000-4000-8001-0000000000NN` 형식의 결정적 UUID(029는 `-8000-` 세그먼트를 쓰므로 `-8001-`로 구분해 두 feature의 ID가 우연히 겹치지 않게 한다). 페이지는 `useParams().imageId`로 `repository.getImage(id)` 조회, `undefined`면 안내. 무결성 테스트가 ID 유일성·형식을 검증한다.

---

## R-14 목록·하단 상세·별도 상세가 공유하는 하나의 화면 모델

`model/imageScreenModel.ts`에 `selectImageScreenModel(repository, imageId): OsImageScreenModel | null`. `OsImageScreenModel = { image: OsImage; detailItems: KeyValueItem[] }`. 하단 패널과 상세 페이지는 이 모델만 받는다. 목록 셀과 `detailItems`는 `openstackImagePresentation.ts`의 같은 함수(`formatSize`·`visibilityLabel`·`yesNo`)와 같은 `ImageStatusBadge` 컴포넌트를 쓴다. 029와 달리 `histories` 필드는 없다.

---

## R-15 검색·정렬·페이지네이션 후 선택 행과 상세 정보의 관계

029 R-15 동일: 선택은 행 ID 기준. 정렬·페이지 이동·페이지 크기 변경은 선택과 패널을 유지(선택 행이 현재 페이지에 없으면 하이라이트만 안 보임). 검색 Enter는 항상 해제. 선택 행이 필터 결과 전체에서 빠지면 effect로 해제. 하단 패널에 별도 식별 헤더는 두지 않는다(첫 행 배포영역·ID / 이미지명·상태가 식별).

---

## R-16 AppLayout·디자인 토큰 재사용 범위

029 R-16 동일. 페이지 루트 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 제목·breadcrumb은 handle만. 색·간격은 Tailwind 토큰(`gray-75`·`gray-300`·`status-positive`)만.

---

- 설치본 재확인 2026-10-12: `@innogrid/ui` 0.0.54 d.ts에서 Badge `color: important|neutral`, Button `variant: iconNext`, IconButton `icon: 'excel'|'refresh'`, SearchInput `onSearch`·`customSize`, Table `rowSelection`·`setRowSelection`·`emptyMessage`·`useClientPagination`·`getRowId`, Tabs `labels`·`components` 존재 확인(T002).

---

## R-17 Figma 스크린샷 기준 시각 검증

`figma-screens/01~03` 3장을 1920 폭에서 대조한다. 의도된 차이: 값(fixture), 상세 라벨 "상태"(Figma "상세"), 보호됨 값 예/아니오(Figma "공용"), ID(Figma "-"), 상세 breadcrumb 4단계. 대조 항목은 quickstart 「Figma 대조 체크」 표로 고정한다.

---

## R-18 테스트 범위

`npm test`(node --test, 순수 함수만). 이미지 feature: 검색 규칙·fixture 분포/무결성·표시 포맷(`formatSize`·`visibilityLabel`·`statusBadgeColor`)·화면 모델(값 일치·잔존 방지)·선택 규칙·플랫폼 분리(028·029·CMP 모듈 미참조, 028 fixture의 `image` 필드 미참조). 화면 동작·Badge 렌더는 quickstart 브라우저 시나리오.
