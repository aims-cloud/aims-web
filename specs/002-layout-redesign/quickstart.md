# Quickstart: 공통 레이아웃 재구현 검증

**Feature**: 002-layout-redesign

자동화 테스트 하네스가 없는 프로젝트다. 검증은 정적 게이트 2개 + 시각·동작 시나리오 8개로 한다.

## 전제

```bash
npm install          # @innogrid/ui는 file:./innogrid-ui-0.0.54.tgz 로 설치된다
node -e "console.log(require('./node_modules/@innogrid/ui/package.json').version)"   # 0.0.54 확인
```

`package.json`에 정의된 script는 `dev` / `build` / `lint` / `preview` 뿐이다. 다른 명령을 만들지 않는다.

## 정적 게이트

```bash
npm run lint     # ESLint
npm run build    # tsc -b && vite build (타입 + 프로덕션 빌드)
```

둘 다 통과해야 시각 검증으로 넘어간다.

## 시각·동작 시나리오

```bash
npm run dev
```

브라우저 폭은 Figma 기준인 1920px에 맞춘다.

### S1. 레이아웃 골격 (FR-001, FR-002, SC-001)

`/dashboard/infrastructure`와 `/asset/physical`에 각각 접근한다.

기대: 두 경로에서 Header(60px)와 Navigation(248px)이 동일한 위치·구성으로 표시되고, 우측 콘텐츠 영역만 달라진다.

### S2. Header 대조 (FR-006, SC-002)

Figma 노드 `9:11828` 스크린샷과 나란히 놓고 확인한다.

기대: 좌측 fold → app → 로고 → `2.3.7` 뱃지, 중앙 220×32 검색창(placeholder `Search`), 우측 setting → alarm → logout → more → 프로필(36px 원형). 배경 `#1F242E`.

### S3. Navigation 대조 (FR-007, SC-002)

Figma 노드 `14:179909`(CMP variant) 스크린샷과 대조한다.

기대: 상단 플랫폼 영역 58px + 상태 점 + `CMP`, 1depth 8개 행(44px, 아이콘 24px, 우측 chevron), 2depth 행 40px에 좌측 들여쓰기 40px. 배경 `#F9F9F9`, 우측 보더 `#E8E8E8`.

### S4. 메뉴 이동 (FR-008, FR-009, SC-004)

1depth `네트워크`를 클릭한다 → 펼침/접힘만 일어나고 주소가 바뀌지 않는다.
펼쳐진 `IP주소`를 클릭한다 → 주소가 `/network/ip-address`로 바뀌고 그 행이 선택 상태(`#268EFF` Bold + `gray/50` 배경)가 된다.

전체 22개 leaf는 [contracts/routes.md](./contracts/routes.md) 표로 대조한다.

### S5. 다중 펼침 유지 (FR-010, SC-007)

`네트워크`를 펼친 뒤 `자산 관리`를 펼친다.

기대: 두 그룹이 모두 열린 채 유지된다. 이후 페이지를 10회 이동해도 열린 상태와 Navigation 스크롤 위치가 그대로다.

### S6. 직접 진입·새로고침 (FR-011, FR-012, SC-005)

주소창에 `/observability/log`를 직접 입력하고 새로고침한다.

기대: `로그 관리`가 선택 상태, 상위 `관측`이 자동으로 펼쳐져 있다. 브라우저 뒤로/앞으로에서도 동일하다.

### S7. 미정의 경로 (FR-014)

`/no-such-page`로 진입한다.

기대: 선택 상태 없이 Header/Navigation/빈 콘텐츠가 정상 표시된다. 콘솔 오류가 없다.

### S8. 스크롤 분리 (FR-004, FR-005, SC-006)

Navigation의 모든 그룹을 펼쳐 메뉴 높이를 화면보다 크게 만든다.

기대: Navigation만 스크롤되고 Header는 상단에 고정된 채 콘텐츠 영역 스크롤 위치도 변하지 않는다. 문서(body) 전체 스크롤바가 나타나지 않는다.

## 검증 결과 기록

`research.md` R-012의 미해결 항목은 이 검증에서 확인만 하고 임의로 결정하지 않는다.

- 렌더된 선택 색이 `#268EFF`와 다르면 `InnogridUIProvider theme` 값을 재검토 대상으로 보고한다(R-012-2).
- `MainContent`의 상단 여백(58+28px)이 문제로 보이면 Figma에 콘텐츠 영역 정의를 요청한다(R-012-3).
