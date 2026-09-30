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

---

## 증분 검증: Navigation 인터랙션 애니메이션 (R-014)

계약: `contracts/navigation-motion.md`. 자동화 테스트 하네스가 없으므로 `npm run dev` + 브라우저 육안/DevTools 확인이다.

### 정적 게이트

```powershell
npm run lint
npm run build
```

### 시나리오

| # | 조작 | 기대 결과 |
|---|---|---|
| M-1 | 비선택 2depth 행에 마우스를 올린다 | 배경이 `#F2F2F2`로, 글자가 `#1A1A1A`로 **서서히** 바뀐다. DevTools Computed에서 `transition-duration` 0.2s/0.15s 확인 |
| M-2 | 마우스를 뺀다 | 같은 속도로 원래 상태로 되돌아간다 (즉시 끊기지 않음) |
| M-3 | **선택된** 리프에 마우스를 올린다 | `gray-50` 배경과 `#268EFF` Bold가 유지된다. hover 배경이 덧입혀지지 않는다 |
| M-4 | 아무 행을 누른 채 유지한다 | 글자색이 `#268EFF`로 바뀐다. 크기 변화·리플 없음 |
| M-5 | 접힌 1depth 그룹을 클릭한다 | chevron이 180° **회전하며** 색이 `#666666`→`#1A1A1A`로 바뀌고, 자식 목록이 위에서 아래로 **펼쳐진다**(≈250ms). 점프하지 않는다 |
| M-6 | 같은 그룹을 다시 클릭한다 | 자식 목록이 접히며 사라진다(≈200ms). chevron이 0°로 되돌아간다 |
| M-7 | 1depth 그룹에 마우스를 올린다 | chevron 색만 `#1A1A1A`로, 행 배경은 `#F2F2F2`로 바뀐다. **24px 메뉴 아이콘 색은 그대로다**(R-014-5) |
| M-8 | 접힌 그룹이 있는 상태에서 Tab을 계속 누른다 | 접힌 그룹의 자식 링크에 포커스가 **들어가지 않는다**(`inert`) |
| M-9 | 그룹 두 개를 연속으로 펼친다 | 둘 다 열린 채 유지된다 (FR-010 회귀 없음) |
| M-10 | `/network/ip-address`로 직접 진입한다 | `IP주소`가 선택 상태, `네트워크`가 펼쳐진 상태로 **애니메이션 없이** 최초 렌더된다 (진입 시 펼침이 애니메이션되지 않을 것) |
| M-11 | OS에서 "모션 줄이기"를 켠 뒤 M-1·M-5를 반복한다 | 색·배경·회전·펼침의 **결과는 동일**하고 전환만 즉시 일어난다 |
| M-12 | 임의 leaf를 클릭한다 | 주소가 바뀌고 콘텐츠가 교체된다 (FR-008 회귀 없음) |

### 회귀 확인

- 문서 전체 스크롤바가 생기지 않는다 (`overflow:hidden` 래퍼가 레이아웃을 바꾸지 않았는지)
- 1depth 44px / 2depth 40px 행 높이가 유지된다
- 리프 링크 22개, 그룹 8개
- 콘솔 오류 0건 (mask 미지원 경고 포함)

### 검증 결과 기록 (2026-09-21, `npm run dev` + Chrome)

전제: 이 화면은 인증 가드 뒤에 있다(023). 자격 증명이 없어 `authStore`를 개발 모듈 그래프로 직접 authenticated 상태로 만들고 API 응답을 스텁해 레이아웃만 띄웠다. 인증·API 동작은 이번 증분의 검증 대상이 아니다.

| # | 결과 | 실측값 |
|---|---|---|
| M-1 | ✅ | 실제 마우스 hover에서 `background-color: rgb(242,242,242)`(#F2F2F2), `color: rgb(26,26,26)`(#1A1A1A) |
| M-2 | ✅ | `transition: background-color 0.2s ease-in-out, color 0.15s ease-in-out` (계약과 일치) |
| M-3 | ✅ | 선택된 `IP주소` 위 hover에서 `rgb(232,232,232)`(gray-50) + `rgb(38,142,255)`(brand) 유지. hover 배경이 덧입혀지지 않음 |
| M-4 | ⚠️ 정적 확인 | 컴파일된 CSS에 `.active\:text-brand:active{color:var(--color-brand)}` 존재, `.hover\:text-gray-900:hover`보다 **뒤**(idx 3346156 > 3344573)라 동일 specificity에서 press가 이긴다. 브라우저 자동화로 버튼을 누른 상태를 유지할 수 없어 live 관찰은 못 했다 |
| M-5 | ✅ | 펼침 중간 샘플 `grid-template-rows: 2.6px → 120px`, `transition: grid-template-rows 0.25s ease-in-out`. chevron `rotate: 180deg → 107.15deg → none`, 색 `#1A1A1A → #393939 → #666666` 보간 확인 |
| M-6 | ✅ | 접힘 `transition: grid-template-rows 0.2s ease-in-out`, `height: 0px` |
| M-7 | ✅ | 그룹 hover 시 chevron 색만 변하고 24px 메뉴 아이콘은 원본 다색 유지(스크린샷 확인) |
| M-8 | ✅ | 접힌 패널의 `<a>`에 `focus()` 호출 시 `document.activeElement`가 바뀌지 않음(`inert` 동작) |
| M-9 | ✅ | 대시보드·토폴로지·네트워크 3개 그룹 동시 펼침 유지 (`aria-expanded=true`, rows 120/80/120px) |
| M-10 | ✅ | 라우트 변경 80ms 후 조상 그룹 `네트워크`가 이미 `120px` — 전환 없이 즉시 펼쳐진 상태로 렌더 |
| M-11 | ⚠️ 정적 확인 | 컴파일된 CSS에 `@media (prefers-reduced-motion:reduce){[data-nav-motion]{transition:none}}` 존재. OS 설정 토글은 자동화로 수행하지 못했다 |
| M-12 | ✅ | 리프 클릭 → `/dashboard/infrastructure`로 이동, 콘텐츠 교체, 해당 항목이 선택 상태 |

**회귀 확인**: 문서 전체 스크롤 없음(`scrollHeight <= innerHeight`), 1depth 44px / 2depth 40px, 콘솔 오류 0건, mask 미지원 경고 없음.

**메뉴 규모 메모**: 현재 `menuTree`는 그룹 6개 / 리프 16개다. plan.md 본문의 "1depth 8 / 2depth 22"는 002 작성 시점 값이며 이후 스펙(003~025)에서 메뉴가 바뀌었다. 이번 증분은 메뉴 데이터를 건드리지 않았다.

**구현 중 발견·수정한 결함 1건**: 계약 초안은 chevron 회전을 `transition: transform`으로 적었으나, Tailwind 4의 `rotate-180`은 `transform: rotate(...)`가 아니라 독립 속성 `rotate: 180deg`를 낸다. `transform`을 전환하면 각도는 바뀌지만 애니메이션이 걸리지 않는다(브라우저 실측). `transition: rotate`로 고치고 contracts/navigation-motion.md 4와 `src/index.css` 주석을 함께 정정했다.


---

## 증분 검증: 플랫폼 전환 CMP ↔ Openstack (R-015)

계약: `contracts/platform-switch.md`, `contracts/routes.md` 「Openstack 플랫폼」. 순수 함수 `resolvePlatform`만 `npm run test`로 검증하고 나머지는 `npm run dev` + 브라우저 육안/DevTools 확인이다.

**script 메모**: `package.json`에는 이제 `dev`/`build`/`lint`/`test`(`node --test "tests/**/*.test.ts"`)/`preview`가 있다. 위 「전제」의 "4개뿐" 문장은 002 작성 시점 값이다.

### 정적 게이트

```powershell
npm run lint
npm run build
npm run test
```

### 시나리오

전제: 로그인된 상태(`/dashboard/gpu`)에서 시작한다.

| # | 조작 | 기대 결과 | FR |
|---|---|---|---|
| P-1 | 로그인 직후 `/` 진입 | `/dashboard/gpu`로 이동. LNB는 증분 이전과 동일한 CMP 메뉴(그룹·리프 개수·라벨 동일), 플랫폼 영역 `CMP` + `#2AE3D4` 점 | FR-026 |
| P-2 | 헤더 좌측 앱 버튼 클릭 | 버튼 아래 좌측 정렬로 패널이 열린다. 제목 `플랫폼`, 항목 `CMP`(선택 표시: `#06f` 글자 + `#f5f9ff` 배경), `Openstack`. 다른 플랫폼 항목 없음. 앱 아이콘 모양은 변하지 않음 | FR-023, FR-025 |
| P-3 | (열린 상태) 바깥 클릭 → 다시 열기 → Esc → 다시 열기 → 앱 버튼 재클릭 | 세 경우 모두 닫힌다. 경로·메뉴·플랫폼 영역 불변 | FR-024 |
| P-4 | 앱 버튼 → `Openstack` 선택 | 패널 닫힘. 주소 `/openstack`. LNB: 플랫폼 영역 `OPENSTACK` + `#FF7500` 점, 그룹 `컴퓨트`·`네트워크`·`스토리지`·`시스템 / 인프라`(모두 접힘, 선택 없음). 콘텐츠: 미구현 안내 문구, breadcrumb·title 비어 있음. CMP 화면 요소 없음 | FR-028, FR-029, FR-030, FR-032 |
| P-5 | `컴퓨트` 펼침 → `키페어` 클릭 | 주소 `/openstack/compute/keypair`. `키페어`가 선택 상태(`gray/50` + `#268EFF` Bold), `컴퓨트` 펼침 유지. 리프 6개 라벨이 routes.md 순서와 같다. 콘텐츠는 미구현 안내, breadcrumb 없음 | FR-031, FR-032, FR-033 |
| P-6 | `네트워크` 클릭 → 다시 클릭 | chevron 회전·펼침/접힘만 일어난다(자식 없음). 주소 불변. `스토리지`·`시스템 / 인프라`도 동일 | FR-029 |
| P-7 | P-5 상태에서 새로고침(F5) | P-5와 동일한 화면(인증 확인 Loading 후). Openstack 메뉴·선택·펼침 동일 | FR-027 |
| P-8 | 주소창에 `/openstack/compute/image` 직접 입력 | Openstack 메뉴, `이미지` 선택, `컴퓨트` 펼침, 미구현 안내 | FR-027 |
| P-9 | P-8 상태 → 앱 버튼 → `CMP` → 뒤로 가기 → 앞으로 가기 | 뒤로: `/openstack/compute/image` + Openstack 메뉴. 앞으로: `/dashboard/gpu` + CMP 메뉴. 메뉴가 경로에 따라 즉시 바뀐다 | FR-027 |
| P-10 | Openstack 상태에서 앱 버튼 → `CMP` 선택 | 주소 `/` → `/dashboard/gpu`. CMP 메뉴, `GPU 대시보드` 선택, GPU 대시보드 페이지 렌더. 패널에서 `CMP` 재선택 시 이동 없음(패널만 닫힘) | FR-028 |
| P-11 | `/openstack/compute/keypair`에서 로그아웃 아이콘 클릭 | `/login`으로 이동(기존 동작). 오류 없음 | FR-035 |
| P-12 | 로그아웃된 상태에서 `/openstack/compute/keypair` 직접 진입 → 로그인 | `/login?returnTo=%2Fopenstack%2Fcompute%2Fkeypair` → 로그인 후 같은 Openstack 경로로 복귀, Openstack 메뉴·선택 상태 | FR-035 |
| P-13 | CMP 경로 5개(`/dashboard/gpu`, `/network/zone`, `/observability/alarm`, `/asset/rack-layout`, `/access/users`) 순회 | 증분 이전과 라벨·선택·펼침·breadcrumb·페이지 컴포넌트가 동일. `menuTree.ts` diff 0 | FR-026, SC-011 |
| P-14 | 주소창에 `/openstack/unknown` 입력 | Openstack 메뉴(선택 없음, 모두 접힘), `OPENSTACK` 표기, 미구현 안내. 문서 전체 스크롤 없음 | FR-014, FR-027 |

### 단위 테스트 (`npm run test`)

`tests/navigation/resolvePlatform.test.ts` — contracts/platform-switch.md §2 표:

| 입력 | 기대 |
|---|---|
| `/openstack` | openstack |
| `/openstack/compute/keypair` | openstack |
| `/openstackx` | cmp |
| `/`, `/dashboard/gpu`, `/unknown` | cmp |

### 회귀 확인

- 문서 전체 스크롤바 없음, 1depth 44px / 2depth 40px, 콘솔 오류 0건 — 두 플랫폼 모두
- CMP: `menuTree.ts`·`pageElements`·`pageHandles`·상세 라우트 diff 0
- Openstack 라우트 8개(`/openstack`, 리프 6, `/openstack/*`)에서 CMP 페이지 컴포넌트 마운트 0건(SC-012)
- R-014 애니메이션(hover·chevron·펼침)이 Openstack 트리에서도 동일하게 동작

### 검증 결과 기록 (2026-09-30, `npm run dev`(포트 5173) + Chrome MCP)

정적 게이트: `npm run lint` ✅ / `npm run build`(tsc -b + vite build) ✅ / `npm run test` ✅ 45 pass(신규 4 포함).

전제: 자격 증명이 없어 `authStore.setSession`으로 authenticated 상태를 만들고 `window.fetch`를 감싸 `/api/v1/auth/validate`만 성공 응답, 그 외 `/api/*`는 404로 스텁했다(R-014 검증과 같은 방식, 백엔드 데이터 무변경). **전체 리로드는 스텁이 사라져 실제 백엔드 validate가 실패하므로 P-7·P-12의 인증 복원은 확인할 수 없었다.** 직접 URL 진입(P-8)은 `history.pushState` + `popstate`로 라우터에 동일하게 전달해 확인했다. Chrome MCP 탭은 `visibilityState: hidden`이라 CSS 전환·exit 애니메이션이 멈춘 채 측정될 수 있어, 스타일 값은 스크린샷 후 재측정했다.

| # | 결과 | 실측 |
|---|---|---|
| P-1 | ✅ | `/` → `/dashboard/gpu`. LNB 그룹 7 / 리프 19(증분 전과 동일), `플랫폼 CMP`. 트리거 `aria-haspopup="menu" aria-expanded="false" data-testid="dropdownMenu-trigger"` |
| P-2 | ✅ | 패널 x=14(트리거 x=14, start 정렬), top=51(트리거 bottom 46 → 5px 아래), 106×119px. 제목 `플랫폼`, 항목 `CMP`(`role=menuitemcheckbox aria-checked=true`, `rgb(0,102,255)` / `rgb(245,249,255)`), `Openstack`(`rgb(82,82,82)`). 체크 표시(indicator) 없음. 항목 높이 36px. 앱 아이콘 불변 |
| P-3 | ✅ | Esc → `aria-expanded=false`, 패널 제거. 바깥 클릭 → 닫힘, 경로·플랫폼 불변. 트리거 재클릭 → 토글. Openstack 상태에서 `Openstack` 재선택 → 경로 `/openstack` 유지, `history.length` 불변, 패널 닫힘 |
| 키보드 | ✅ | 트리거 포커스 + Enter → 열림, 포커스 `CMP`(menuitemcheckbox) → ArrowDown → `Openstack` → Enter → `/openstack` 이동·닫힘. Esc 후 포커스는 트리거로 강제 복귀하지 않음(`DDM-SYS-FOCUS` 규약 그대로) |
| P-4 | ✅ | `/openstack`. LNB `OPENSTACK` + 점 `rgb(255,117,0)`. 그룹 `컴퓨트`·`네트워크`·`스토리지`·`시스템 / 인프라`, 배포영역 `Select` placeholder 표시·`disabled`. 콘텐츠 `준비 중인 화면입니다.`, `h1` 없음, breadcrumb 없음 |
| P-5 | ✅ | `컴퓨트` 펼침 → `키페어` 클릭 → `/openstack/compute/keypair`, `aria-current=page`, `rgb(232,232,232)` 배경 + `rgb(38,142,255)` Bold. 리프 6개 순서 routes.md와 동일 |
| P-6 | ✅ | `네트워크` 클릭 → `aria-expanded=true`, 자식 `li` 0개, 경로 불변. 재클릭 → 접힘 |
| P-7 | ⚠️ 부분 | 전체 리로드 시 실제 validate 실패로 `/login?returnTo=%2Fopenstack%2Fcompute%2Fkeypair`로 이동 — Openstack 경로가 `returnTo`에 보존됨은 확인. 인증 유지 상태의 리로드는 실제 로그인으로 재확인 필요 |
| P-8 | ✅ | `/openstack/compute/image`(SPA 진입) → Openstack 메뉴, `이미지` 선택, `컴퓨트` 펼침, 미구현 안내 |
| P-9 | ✅ | 뒤로 ×4: `/openstack/compute/image`(이미지 선택) → `/openstack/compute/keypair`(키페어) → `/openstack`(선택 없음) → `/dashboard/gpu`(CMP, `GPU 대시보드` 선택, `h1` GPU 대시보드, 리프 19). 앞으로 → `/openstack` OPENSTACK. 매 단계 플랫폼·메뉴·콘텐츠·h1이 경로와 일치 |
| P-10 | ✅ | 패널 → `CMP` 클릭 → `/` → `/dashboard/gpu`, CMP 메뉴 그룹 7/리프 19, `GPU 대시보드` 선택·h1, 배포영역 Select 없음 |
| P-11 | ✅ | `/openstack/compute/keypair`에서 로그아웃 → `/login`, 오류 없음 |
| P-12 | ⚠️ 부분 | `/login?returnTo=%2Fopenstack%2Fcompute%2Fkeypair` 생성 확인. 실제 로그인 후 복귀는 자격 증명 부재로 미확인 |
| P-13 | ✅ | `menuTree.ts` diff 0(git). CMP 라우트 블록 무변경. `/dashboard/gpu` 라벨·선택·h1 동일 |
| P-14 | ✅ | `/openstack/unknown` → OPENSTACK, 선택 없음, 미구현 안내. 문서 전체 스크롤 없음(`scrollHeight <= innerHeight`) |

**회귀**: 콘솔 오류 0건(추적 시작 이후). Openstack 라우트 8종 모두 `준비 중인 화면입니다.`만 렌더(SC-012). `expandedGroups`는 플랫폼 전환 후에도 유지되어 `/openstack` 복귀 시 `컴퓨트`가 펼쳐진 채 남는다(data-model 9 의도 동작).
