# Research: Openstack 컴퓨트 > 가상서버 UI

**Date**: 2026-10-02 | **Plan**: [plan.md](./plan.md)

조사 근거: 설치본 `node_modules/@innogrid/ui` 0.0.54 `.d.ts`·빌드 산출물, innogrid-ui MCP(snapshot 2026-08-27), 기존 코드(`router.tsx`, 022 가상서버 그룹, 020 물리 자산), Figma 섹션 606:179064.

## R-01 Openstack 라우트 예외 매핑 방식

- **Decision**: `router.tsx`에 `openstackPageElements: Partial<Record<string, ReactElement>>`와 `openstackPageHandles: Partial<Record<string, AppRouteHandle>>`를 신설한다. `openstackLeafRoutes`는 `openstackPageElements[item.path] ?? <NotImplementedPage />`와 `handle: openstackPageHandles[item.path]`를 사용한다. 상세 라우트 `openstack/compute/virtual-server/:serverId`는 `...openstackLeafRoutes` 뒤, `openstack/*` 앞에 handle과 함께 1건 추가한다.
- **Rationale**: 002 라우터 규칙은 "CMP `pageElements`를 조회하지 않는다"이지 "Openstack 페이지를 연결하지 않는다"가 아니다. 별도 맵이면 CMP 요소가 Openstack에 연결될 가능성(SC-012)이 구조적으로 차단되고, 미구현 리프는 그대로 `NotImplementedPage`다. 현재 `openstackMenuTree`에 있는 다른 리프 5개(사양·이미지·보안 그룹·유동 IP·볼륨)는 맵에 없으므로 동작 불변.
- **Alternatives considered**: (a) `...openstackLeafRoutes` 앞에 가상서버 라우트를 개별 선언 — 같은 path가 두 번 등록되어 react-router가 먼저 선언된 것을 쓰므로 동작은 하지만 중복 라우트가 남아 혼란. (b) CMP `pageElements`에 추가 — SC-012 위반. 모두 기각.
- **Side effect**: `openstackMenuTree.ts`와 `specs/002/contracts/routes.md`의 리프 표가 이미 어긋나 있음(코드: 사양·이미지 + 네트워크 2·스토리지 1 / 문서: 컴퓨트 6, 나머지 빈 그룹). 이 feature는 가상서버 행만 "구현(028)"으로 갱신하고 나머지 차이는 **기록만** 한다(헌장 V).

## R-02 Tabs 활성 탭 유지와 제어 방식

- **Finding**: 설치본 `Tabs`는 `labels`·`components`·`type`·`onValueChange(index, label)` 외 Radix `TabsProps`를 그대로 루트에 전달한다. 빌드 산출물 확인 결과 탭 value는 인덱스 문자열(`"0"`~`"8"`)이고, 패널 표시용 내부 상태는 `activationMode === 'automatic'`(기본)일 때 **항상 0으로 초기화**되며 `onValueChange`에서만 갱신된다. 따라서 `value`를 외부에서 제어해도 첫 렌더의 패널은 0번을 보여 트리거와 어긋날 수 있다.
- **Decision**: Tabs는 **비제어**로 사용하고, 선택 가상서버가 바뀌어도 하단 패널 컴포넌트를 재마운트하지 않는다(022의 `key={group.id}` 방식을 쓰지 않음). 탭 콘텐츠 컴포넌트(각 탭 표)에만 `key={serverId}`를 주어 탭 내부 검색어·정렬·페이지를 초기화한다(FR-022·045). 선택 해제로 패널이 언마운트되면 다음 선택은 상세 탭(0번)부터 시작한다(FR-021).
- **Tabs `type`**: Figma `탭_small_세트`(13px, 하단 2px 밑줄). MCP 명세의 4종(`primary|secondary|tertiary|quaternary`) 중 어느 것이 small 밑줄형인지 문서만으로 확정되지 않는다. 022·014 하단 패널은 기본값(`primary`)을 사용했고 같은 Figma 컴포넌트를 참조하므로 **기본값 유지**. 구현 중 렌더 결과가 Figma와 다르면 MCP `screen` 탭 데모와 대조해 교체한다(tasks에 검증 항목).
- **Alternatives considered**: 활성 인덱스를 페이지로 끌어올려 `value` 제어 — 위 초기화 특성 때문에 기각. 탭 라이브러리 직접 사용 — 헌장 I 위반.

## R-03 Table 고정 높이·스크롤 수치

- **Finding**: innogrid `Table`은 가상 스크롤이라 높이가 확정된 컨테이너가 필요하다(메모리: 통합 토폴로지 노트). 022는 목록 `grid h-[520px] shrink-0`(헤더 42 + 행 42×10 + 페이징), 하단 읽기 전용 표 `grid h-[260px]`(페이징 없음)을 사용했다. Figma 목록 프레임(606:179133) 표 영역 높이 504(헤더 42 + 10행 420 + 페이징 32 + 간격 10).
- **Decision**: 목록 표 래퍼 `h-[520px]`(022 동일). 탭 표 래퍼는 페이징이 있으므로 `h-[300px]`(헤더 42 + 본문 약 210 + 페이징 32 + 간격). 하단 패널·상세 페이지 전체는 높이를 고정하지 않고 페이지 컨테이너 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`가 스크롤을 담당한다. 콘솔 패널은 `min-h-[450px]`.
- **Rationale**: Figma 탭 프레임(1482 높이)은 목록 아래 패널이 페이지 스크롤로 이어지는 구조. 상세 탭 15행(630px)은 고정 높이 안에 넣으면 내부 스크롤이 생겨 Figma와 달라진다.
- **Alternatives considered**: 하단 패널 고정 높이 + 내부 스크롤 — Figma 상세 탭 전체 노출과 불일치, 기각.

## R-04 비활성 버튼 안내 수단

- **Finding**: 설치본 `Button`·`IconButton`은 `className`·`style`만 제외하고 네이티브 button 속성을 받으므로 `title`·`aria-disabled`·`disabled` 사용 가능. innogrid `Tooltip`은 트리거에 포커스/호버 이벤트가 필요해 `disabled` 요소에서는 열리지 않는다(브라우저가 disabled 요소의 pointer 이벤트를 막음). 022 "동작" 버튼은 `disabled title="메뉴 항목 확인 필요"`로 처리했다.
- **Decision**: 모든 비활성 동작 버튼은 `disabled` + `title`(네이티브 툴팁) 통일. 문구 2종으로 고정: 후속 화면 미정의 → `"후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다."`, API 연동 필요(콘솔 연결) → `"API 연동 단계에서 제공됩니다."`. 콘솔 탭은 버튼 아래 같은 문구를 텍스트로도 표시한다(FR-051: 인접 안내).
- **Alternatives considered**: 버튼을 활성으로 두고 클릭 시 토스트 "미지원" — 025 Mutation 토스트는 mutation 전용이며 클릭 가능한 버튼은 "동작하는 것처럼" 보여 사용자 요구에 반함. 기각. 버튼 숨김 — Figma 불일치, 기각.

## R-05 fixture 분포 설계

- **Decision**: 가상서버 23건(10건/페이지 기준 3페이지, FR-062). 배포영역 2종(`Openstack-A팜`·`Openstack-B팜`), 상태·전원 `Active/Running` 18건·`Shutoff/Shutdown` 5건, 잠금 `예` 3건, 별칭 있음 6건, 이미지명 3종, 사양 4종(`small`·`medium`·`large`·`xlarge`), 가용 구역 2종(`nova`·`az-2`), 생성 일시는 2026-06-01~2026-06-25 사이 서로 다른 값. ID는 UUID v4 형식의 **고정 문자열**(난수 생성 금지).
- **하위 fixture 분포**(가상서버 ID 참조): 볼륨 — 12건을 9개 서버에 분산(최대 3건 서버 1개, 0건 서버 14개). 파티션 — 4개 서버에 2~4행. 액션 로그 — 6개 서버에 1~12행(12행 서버로 탭 페이징 검증). 알람 정책 — 3개 서버에 1~2행. 태그 — 5개 서버에 1~3행. 행위 이력 — 4개 서버에 1~11행(11행 서버로 탭 페이징 검증). 로그·콘솔은 fixture 없음.
- **검색 검증용**: 가상서버명에 `nfs`·`web`·`db` 접두어 혼합, 별칭에만 포함되는 토큰 `backup` 1건, IP 대역 `192.168.110.x`·`10.0.20.x` 혼합.
- **Rationale**: Figma 값(`cmp-nfs-dev` 반복, 326건)은 자리표시자. 분포는 페이징·정렬·검색·빈 결과(FR-062)를 모두 한 fixture로 검증하기 위한 최소치.
- **무결성 검사**: `fixtureIntegrity.test.ts`가 (1) 모든 하위 fixture의 `serverId`가 서버 목록에 존재, (2) 서버 `volumeIds`가 볼륨 fixture에 존재하고 역방향도 일치, (3) 서버 ID 유일, (4) 서버 23건 이상·볼륨 0건 서버 존재·탭 표 11행 이상 서버 존재를 검증한다(FR-061·062).

## R-06 상태 Badge 색 규칙

- **Finding**: 설치본 `BadgeProps.color = 'important'|'error'|'warning'|'normal'|'neutral'|'purple'|'pink'`. MCP 사용법: `important` = 강조·완료·긍정, `neutral` = 중립·기본. 022 `statusBadgeColor`는 `powered-on → important`, 그 외 `neutral`. 021 `VM_STATUS_TONES`는 Nova 원문(`ACTIVE → important`, `SHUTOFF → neutral`, `ERROR → error`).
- **Decision**: feature 내 `openstackServerPresentation.ts`에 `serverStatusBadgeColor(Active→important, Shutoff→neutral)`, `powerStateBadgeColor(Running→important, Shutdown→neutral)`, `volumeStatusBadgeColor(In Use→important, 그 외→neutral)`를 정의한다. 라벨은 Figma 영문 원문 그대로(변환 없음).
- **Rationale**: feature 간 import 금지라 021·022 함수를 가져올 수 없고, 상태 집합도 다르다(Figma 표기 `Active`/`Shutoff` vs 021 대문자 Nova). 색 의미는 세 feature가 동일하게 유지된다(MCP BDG-LAYOUT-COLOR "동일 도메인 같은 의미 같은 색").
- **Alternatives considered**: `shared/`로 상태 색 유틸 승격 — 범위 밖(헌장 V), 기각.

## R-07 (보조) 알람 탭 헤더 체크박스

- **Finding**: 설치본 `HeaderCheckbox`는 전체 페이지 선택(메모리: innogrid Table HeaderCheckbox 범위). Figma 알람 탭은 헤더 체크박스 + 데이터 0행.
- **Decision**: `useMultiSelect` + `HeaderCheckbox`/`CellCheckbox` 컬럼을 Figma대로 두되 선택 상태는 탭 로컬이고 어떤 동작과도 연결하지 않는다(FR-043). 현재 페이지만 선택하는 커스텀은 필요 없다(동작이 없으므로).

## 요약: 미해결 없음

R-01~R-07 모두 결정됨. Phase 1 산출물(data-model·contracts·quickstart)은 이 결정을 전제로 작성한다.
