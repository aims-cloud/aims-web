# Quickstart: 공통 레이아웃 검증

**Date**: 2026-08-27 | **Plan**: [plan.md](./plan.md)

## 사전 조건

프로젝트에 테스트 러너가 없다. `package.json`의 실제 스크립트는 `dev`, `build`, `lint`, `preview` 뿐이며 존재하지 않는 스크립트를 실행하지 않는다(CLAUDE.md 13장).

```bash
npm install
```

## 정적 검증

```bash
npm run build   # tsc -b + vite build — 타입 오류와 빌드 오류를 함께 확인
npm run lint    # eslint
```

두 명령이 모두 오류 없이 끝나야 한다.

### 디자인 시스템 사용 검증 (Constitution Principle I)

```bash
grep -rn "from 'innogrid-ui'" src/
```

최소한 다음이 나타나야 한다.

| 파일 | 사용 심볼 |
|---|---|
| `src/app/providers.tsx` | `InnogridUIProvider` |
| `src/shared/components/layout/Header.tsx` | `SearchInput`, `Badge` |

이어서 **중복 직접 구현이 남아 있지 않은지** 확인한다.

```bash
grep -n "rounded-[100px]|rounded-[20px]" src/shared/components/layout/Header.tsx
grep -rn "dangerouslySetInnerHTML" src/
```

세 명령 모두 결과가 없어야 한다 — 검색창 pill과 버전 뱃지의 Tailwind 재구현이 제거되었고(R-002), 메뉴 아이콘이 정적 import로 전환되었다는(R-012) 뜻이다.

## 실행

```bash
npm run dev
```

## 수동 검증 시나리오

각 항목은 spec의 요구사항에 대응한다.

### 1. 레이아웃 골격 (FR-001, FR-005, US1)

`/dashboard/compute/node`로 접속한다.

- Header가 상단에 높이 `60px`, 배경 `#1F242E`로 표시된다
- Navigation이 좌측에 폭 `248px`로 표시된다
- 나머지 영역이 빈 콘텐츠 영역이다

### 2. 레이아웃 유지 (FR-006, SC-005)

Navigation에서 다른 메뉴로 이동한다.

- 주소가 바뀌고 콘텐츠 영역만 교체된다
- Header와 Navigation이 깜빡이지 않는다
- **Navigation 스크롤 위치가 유지된다** — 아래쪽 메뉴로 스크롤한 뒤 이동해 확인한다. 위치가 초기화되면 레이아웃이 재마운트되고 있다는 뜻이다

### 3. 활성 상태 — 접두어 매칭 (FR-008, SC-003)

`/dashboard/compute/node`로 **주소를 직접 입력**해 진입한다.

- `노드`만 선택 상태다
- `대시보드`와 `컴퓨트`는 선택 상태가 **아니다**(자동 펼침만 적용)
- 동시에 선택 상태인 항목이 2개 이상이면 실패다

이어서 `/dashboard/compute/node/detail`처럼 정의되지 않은 하위 경로로 진입한다.

- `노드`가 여전히 선택 상태다 (가장 깊은 접두어 매칭)

경계 검사: `/asset/physical`에서 `물리 자산`이 선택되고, `/asset`만으로는 어떤 항목도 선택되지 않는다(그룹이므로).

### 4. 자동 펼침 (FR-014, US3)

`/permission/resource/by-user`로 주소를 직접 입력해 진입한다.

- `권한 관리`와 `자원 권한`이 펼쳐진 상태다
- `사용자별 권한`이 화면에 보이고 선택 상태다
- 새로고침해도 동일하다

### 5. 다중 펼침 (FR-009)

`대시보드`를 펼친 뒤 `시스템 관리`를 펼친다.

- 두 그룹이 **동시에** 펼쳐져 있다. `대시보드`가 접히면 실패다

이어서 현재 위치의 조상 그룹을 사용자가 직접 접었다가 다른 페이지로 이동한다.

- 사용자가 직접 펼쳐 둔 다른 그룹이 접히지 않는다

### 6. 브라우저 히스토리 (FR-010)

메뉴 두 개를 차례로 이동한 뒤 뒤로 가기, 앞으로 가기를 누른다.

- 선택 상태가 매번 변경된 경로와 일치한다

### 7. 스크롤 소유 (FR-018, SC-007)

- 문서 전체(body)에 세로 스크롤바가 없다
- Navigation 영역을 스크롤하면 Navigation만 움직이고 Header와 콘텐츠는 그대로다
- Navigation 자체 스크롤만으로 마지막 메뉴(`작업 알람`)까지 도달한다
- 콘텐츠 영역에 화면 높이를 넘는 내용을 임시로 넣고 스크롤하면 Header와 Navigation이 움직이지 않는다

### 8. 범위 외 동작 확인 (FR-011, FR-012, FR-015, FR-017)

- Header 접기 토글을 클릭해도 레이아웃이 변하지 않는다
- Header 검색창·설정·알림·로그아웃·더보기·프로필을 클릭해도 패널이 열리거나 이동하지 않는다
- Navigation 상단 플랫폼 선택 영역(`CMP`)을 클릭해도 아무 일도 일어나지 않는다
- Figma에 없는 요소(브레드크럼, 푸터, 테마 토글 등)가 화면에 없다

### 9. 정의되지 않은 경로 (spec Edge Cases)

`/unknown-path`로 진입한다.

- Header와 Navigation은 정상 표시된다
- 어떤 메뉴도 선택 상태가 아니다

### 10. 디자인 대조 (FR-002, FR-003, SC-006)

Figma [Header](https://figma.com/design/K3qRxU9stf6u004snUry8c/TabCloudit?node-id=4766-58566) / [Navigation](https://www.figma.com/design/K3qRxU9stf6u004snUry8c/TabCloudit?node-id=4784-59106)과 나란히 놓고 대조한다. 기준값은 [research.md](./research.md) R-003 표를 사용한다.

- 1depth `44px`, 2depth `40px`, 3depth `38px` 높이
- 2·3depth 좌측 패딩 `40px`, 3depth 대시 인디케이터 `8×1.5px`
- 타이포 Pretendard Medium `13px` / line-height `1.4`
- Header 액션 아이콘 순서: 설정, 알림, 로그아웃, 더보기

### 11. innogrid-ui 스타일 로드 (research.md R-013)

`SearchInput`과 `Badge`가 스타일 없이 렌더링되지 않는지 확인한다.

- 검색창이 pill 형태와 배경·보더를 갖춘 채 표시된다
- 버전 뱃지가 테두리와 라운드를 갖춘 채 표시된다
- `npm run build` 산출물의 CSS에 innogrid-ui 스타일이 포함된다

별도의 CSS import를 추가할 필요는 없다. 각 컴포넌트 모듈이 자신의 CSS를 직접 import한다.

### 12. 테마 적용 (FR-002)

`InnogridUIProvider`에 `theme='tabcloudit'`가 적용되어 Figma의 `Property 1=tabcloudit`와 대응하는지 확인한다. Provider가 주석 처리된 상태로 남아 있으면 이 시나리오는 실패다.

## 알려진 미확정 항목

`Badge`가 다크 헤더 배경(`#1F242E`) 위에서 Figma의 버전 뱃지(보더 `#424957`, 텍스트 `#A5ABB6`)와 일치하는지는 구현 중 시각 대조로 확정한다. 불일치 시 `Badge`를 유지한 채 색 조정이 가능한지 먼저 확인하고, 불가능하면 그 사실을 근거로 기록한 뒤 직접 구현으로 전환한다(plan.md 매핑표 비고).

hover·selected 상태의 정확한 색 값은 Figma 컴포넌트 세트에서 아직 추출되지 않았다(research.md R-004). 해당 값이 확정되기 전까지 시나리오 3·4의 **선택 여부 판정**은 검증 가능하지만 **색상 대조**는 보류한다.
