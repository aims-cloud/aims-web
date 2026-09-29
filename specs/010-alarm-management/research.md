# Research: 관측 알람 관리 UI

조사일: 2026-09-02. Figma 11개 대표 노드(get_design_context 9건 + screenshot 7건) + innogrid-ui MCP(props/examples/spec) + `@innogrid/ui@0.0.54` 설치본 d.ts + 기존 코드(003~009)를 교차 조사했다.

## R-01. Figma 화면 조사 결과

### R-01a. 발생 이력 (10:22537)

- 페이지: 타이틀 "알람" + 탭_large_세트(발생 이력 | 정책) + 필터 행 + 테이블 + 페이징.
- 필터 행: 라벨 내장 드롭다운 4종 — 알람 레벨(180px)·역할(160px)·배포영역(180px)·기간(160px) + 날짜 범위 캘린더(YYYY-MM-DD ~ YYYY-MM-DD, 234px) | 구분선 | 검색대상 드롭다운(100px)+검색창(240px) | 우측 Excel·새로고침 아이콘 버튼(32px).
- 테이블 컬럼: 발생 일시(180)·알람 레벨(130, 칩)·대상 자원 유형·대상 자원(파랑 링크 시각)·기준(`CPU Used > 80%`)·관측값(120)·역할·배포영역·정책명(링크 시각)·알림 전송 이력(120, 파랑 숫자 링크 — 정렬 없음)·알람 확인(104, secondary 버튼 "미확인" — 정렬 없음). 숨김 44px 체크박스 컬럼 존재(hidden) — 렌더하지 않는다.
- **확장 행**(10:24004): 알림 전송 이력 클릭 시 행 아래에 중첩 테이블(들여쓰기 16px, 테두리 박스). 컬럼: 대상(이름+개인/조직 칩) | 전송 결과(칩들) | 메시지(190px, tertiary 버튼 "이메일"/"SMS" — 채널 보유 여부에 따라 1~2개).
- 전송 결과 칩: 개인 = `Email: [아이콘] 성공` 형태(성공 초록 #31AB17·실패 빨강 #DC4646·전송중 파랑 #0066FF, 아이콘 svg 3종). 조직 = `Email: 성공 99 전송중 0 실패 0` 카운터 형태(라벨 회색 #999 + 수치 상태색).

### R-01b. 알람 확인·메시지 상세 Modal (10:24847 — 7변형)

| 노드 | 크기 | 내용 |
|------|------|------|
| 10:24848·24879 | 480×471 | **알람 확인**: 회색 요약 박스(발생 일시/알람 레벨/대상 자원 유형/대상 자원/기준/관측값) + 필수 "확인 내용" Input(+ helper "확인 내용 입력 시 확인자와 확인 시각이 저장됩니다.") + 취소/확인. 미입력 시 확인 버튼 disabled(#D4E8FF 표현) |
| 10:24910 | 720×334 | **알람 확인 내역**: KV 표 — 발생 일시/알람 레벨(칩)/대상 자원 유형/대상 자원/기준/관측값/확인 일시/확인자/확인 내용 |
| 10:24972 | 720×682 | **메시지 상세 Email·개인**: KV(정책명/대상 자원/알람 방식 Email/전송 대상 이름+개인칩) + ●메시지(제목 헤더 + Email 본문 템플릿) + ●전송 대상 목록 표(이름/ID/수신 주소 이메일/전송 결과 칩/전송 일시) |
| 10:25160 | 720×682 | **SMS·개인**: 수신 주소=전화번호, 전송중 파랑 칩, 전송 일시 "-" |
| 10:25046 | 720×850 | **Email·조직**: KV에 총 대상자 수 + 전송 결과(성공 99 실패 99 카운터) 행 추가, 목록 4행, **실패 칩에 ⓘ 아이콘 + 툴팁 "실패 사유가 들어갑니다."** |
| 10:25234 | 720×700 | **조직·SMS형**: 본문이 SMS 템플릿(`[TabCloudit 알림] {대상 자원} 자원에서 모니터링 알람이 발생했습니다. {메트릭}: {관측값} {조건} …콘솔에서 확인해 주세요.`), 수신 주소 전화번호. ※ Figma의 알람 방식 셀은 "Email"로 표기 — 본문·주소와 모순되므로 SMS·조직 변형으로 처리(사소한 디자인 불일치, 기존 패턴 기준 합리 처리) |

- Email 본문 템플릿(그대로 fixture화): 제목 `[TabCloudit 알림] {metric_name} 모니터링 알람 발생 안내`, 본문 "안녕하세요. / 모니터링 중인 대상 자원에서 알람이 발생했습니다. / 정책명·대상 자원·메트릭·조건·관측값·발생 시각 placeholder 나열 / 자세한 내용은 TabCloudit 포털에서 확인해 주세요."

### R-01c. 정책 목록·상세 (10:31004)

- 상단 툴바: 생성(primary)·편집·복제·삭제(secondary) | 역할(160)·배포영역(200) 드롭다운 | 검색대상(120)+검색창(240) | 새로고침.
- 테이블: 체크박스(44, 표시) + 정책명·역할·배포영역·대상 자원 유형·기준·알람 레벨(칩)·생성자·생성 일시 (전 컬럼 정렬). 선택 행 하이라이트 존재.
- 하단 패널: 탭_small_세트(상세 | 대상 자원 | 전송 대상 | 발생 이력) + "상세 보기" tertiary 버튼. 상세 탭 = 테이블_좌우 KV(정책명/역할, 배포영역/대상 자원 유형, 기준/알람 레벨 칩, 알림 방식 "Email + SMS"/생성자, 생성 일시/수정 일시, 설명). 라벨 컬럼 160px.

### R-01d. 정책 발생 이력 탭 (10:33320)

하단 패널 발생 이력 탭 = 발생 이력 화면과 **동일한 컬럼·확장 행 테이블**을 재사용, 필터는 축소(알람 레벨·기간 드롭다운 + 캘린더 + 검색대상+검색창 + Excel·새로고침). 역할·배포영역 필터 없음(정책 컨텍스트 고정).

### R-01e. 정책 상세 페이지 (10:35625)

- breadcrumb CMP > 관측 > 알람(활성), 타이틀 "알람 정책 상세".
- 카드 1 "상세 정보"(컨텐츠_헤더 44px + 테이블_좌우 6행 — 하단 패널 상세 탭과 동일 항목, 알림 방식 "Email / SMS").
- 카드 2 "알람 정책 상세": 탭_small(대상 자원 | 전송 대상 | 발생 이력) + 필터(선택 드롭다운 120 + 검색창) + 새로고침 + 테이블(대상 자원: 이름(링크)/별칭/ID 정렬) + 페이징(페이지 크기 10·전체 326·페이지 입력 1/58·prev/next).

### R-01f. 생성 마법사 (24:74640·74566·74178·74245·74311·74463)

- 공통 레이아웃: breadcrumb CMP > 관측 > 알람 > 생성, 타이틀 "알람 정책 생성", 좌측 스텝퍼(224px, border-r: ① 대상 선택 ② 조건 설정 ③ 전송 설정 ④ 요약 — 완료 단계 체크 아이콘), 콘텐츠 폭 560px(3단계는 광폭), 하단 고정 바(border-t): 취소(secondary, 좌) | 이전(tertiary+좌화살표, 1단계 disabled) 다음(primary+우화살표, 4단계는 "생성").
- **1단계** (74640·74566): 알람 종류 카드 3장 — "메트릭 알람 / CPU · Memory · File System 등 수치 지표 임계값"(선택: 파랑 테두리+#F5F9FF), "로그 알람 / 로그 레벨 · 키워드 조합"(기본), 동일 로그 알람(비활성: #F9F9F9+회색 테두리) → 메트릭 알람만 선택 가능. 정책명*(Input) · 적용 범위 박스(역할*·배포영역* Select 2열) · 대상 선택 박스(대상 자원 유형* Select + 대상 범위* 라디오 전체/개별 + **개별 시 대상 자원* 다중 선택 — 선택 항목이 X 제거 칩으로 나열**) · 설명 Textarea(80px).
- **2단계** (74178·74245): 메트릭 선택 박스(유형*·메트릭* Select + 미리보기 카드 — 미선택 시 회색 빈 상태 "유형과 메트릭을 선택해주세요.", 선택 시 "CPU Utilization" 제목 + 기간 Select + 0~100 라인 차트) · 조건 박스(임계값*·연산자* Select + 알람 레벨 라디오 정보/주의/심각 — 세로, 기본 정보).
- **3단계** (74311): "수신자 선택" 카드(필터 드롭다운+검색창+새로고침 / 좌: 조직 트리 — 펼침 화살표+체크박스, 이노그리드>개발본부·운영본부>팀 A~D / 우: "멤버: {팀명}" 체크박스 목록) + 중앙 "추가 ≫"·"≪ 제거" 버튼 + "선택된 수신자" 카드(검색창+새로고침 + 체크박스/이름/유형(조직·개인) 정렬 테이블). 하단 알림 방식* 체크박스 Email·SMS.
- **4단계** (74463): ● 대상 선택(정책명/역할/배포영역/대상 자원 유형/범위/대상 자원/설명 KV) · ● 조건 설정(메트릭 유형/메트릭/조건 "80 초과 시"/알람 레벨 — 빨강 점+심각) · ● 전송 설정(조건 지속 시간 "즉시"/알람 방식 + 대상·유형 테이블). 완료 버튼 "생성".
- 요약의 "조건 지속 시간: 즉시"는 2단계 화면에 대응 입력이 없음 → fixture 고정값 "즉시"로 표시(입력 UI를 발명하지 않는다 — 요구사항 추측 금지).

## R-02. innogrid-ui 검증 (MCP + 설치본 교차)

### R-02a. 신규 검증 컴포넌트

| 컴포넌트 | MCP 근거 | 설치본 | 핵심 API |
|----------|----------|--------|----------|
| **Stepper** | STP-LAYOUT-STRUCTURE(세로 단계 목록)·STP-LAYOUT-STEP-NUMBER(완료 체크) | exports/form.d.ts:31 | `steps: {title, description?}[]`, `step: number(0-based)` — Figma 스텝퍼와 구조 일치 |
| **RadioGroupButton** | RAD-LAYOUT-GROUP·RAD-LAYOUT-ORIENTATION | form.d.ts:19 | `id, options[{label,value,disabled?}], value, onValueChange, orientation:'vertical'` |
| **Checkbox** | CheckboxProps | form.d.ts | `id*(라벨 연결), checked*(true·false·'indeterminate'), label, onCheckedChange, disabled`. className 제외 |
| **TooltipIcon** | TTI-LAYOUT-ICON·TTI-INTERACTION-TRIGGER | overlay.d.ts:23 | `content*`(필수), trigger 기본 hover, side/align. 실패 사유 ⓘ에 사용 |
| **Table 확장 행** | **TBL-INTERACTION-EXPAND**(스펙 명시) + usage 예시 | table/type.d.ts:49-52 | `useExpand`, `getRowCanExpand`, `renderSubComponent(row)`. `ExpandCellButton/ExpandHeaderButton` export 존재 — 010은 전용 화살표 컬럼 대신 "알림 전송 이력" 셀의 링크 버튼에서 `row.toggleExpanded()`(tanstack Row, cell renderer 인자)로 토글: Figma 트리거와 일치, TBL-SYS-GUARD(셀 액션과 행 선택 분리) 준수 |

### R-02b. 기검증 재사용 (003~009 research 참조)

Tabs(labels+components) · Select(label prop, isMulti=칩) · SearchInput · DateField(isRange, 'date') · IconButton('refresh') · Button(variant·size) · Modal(size {width} 커스텀, 720/480) · Badge · Input · Textarea · AlertDialog · Table(선택·정렬·페이징·빈 상태 내장, 페이지네이션 없는 테이블은 usePagination={false}) · LineChart(charts, CHART_COLORS.light) · useTableSelection/useTableSort/useTablePagination.

### R-02c. Badge 색 매핑

설치본 union: `'important'|'error'|'warning'|'normal'|'neutral'|'purple'|'pink'`.
- 알람 레벨: 심각='error'(빨강)·주의='warning'(노랑)·정보='important'(초록) — 008 AlarmLevelBadge에서 렌더 대조 확정된 매핑 재사용.
- Modal 전송 결과 칩(단색): 성공='important', 실패='error', **전송중(파랑 #E5F0FF/#0066FF)='normal' 가정 — 구현 시 렌더 대조로 확정**(선례 R-08a 방식). 'normal'이 파랑이 아니면 나머지 색 중 근접값 선택 후 기록.

### R-02d. Excel 아이콘 버튼

IconButton icon union(003 검증: refresh/list/graph/filter_sm/close_sm 등)에 excel 없음 → Figma 원본 excel svg를 asset으로 받아 테두리 버튼 직접 구성. Complexity Tracking 등재.

### R-02e. Tree 부적합 (전송 설정 조직 트리)

Tree는 label string 전용(009 재확인)·checkbox 슬롯 없음(search_docs "checkbox" 0건). 조직 트리(펼침+체크박스+행 하이라이트)는 직접 구현하되 체크박스는 innogrid `Checkbox` 사용. Complexity Tracking 등재.

### R-02f. 필드 오류 상태 (US9)

Input·Select·Textarea는 오류 표시 prop(Figma 컴포넌트도 errorMessage variant 보유)을 가진다 — 구현 시 각 컴포넌트 props의 오류 관련 prop(예: errorMessage)을 확인해 필수 누락 표시에 사용한다. Figma에 없는 validation 규칙(형식·길이 등)은 추가하지 않는다(FR-022).

### R-02g. 탭_small_세트

Tabs의 type 4종(TabsProps.type — 006 검증) 중 소형 변형이 Figma 탭_small(13px, 하단 2px 파랑 보더)과 일치하는지 구현 시 렌더 대조. 불일치 시 008 PillTabs처럼 경량 탭바 직접 구성(하단 패널 전용) — 그 경우 Complexity에 추가 기록.

## R-03. 기존 코드 재사용

- **R-03a. NetworkZonePage 패턴** (005): 툴바(생성/편집/삭제+검색) + useTableSelection 테이블 + 선택 시 하단 패널 + FormModal/DeleteDialog + 새로고침 시 toolbarKey 재마운트 + 페이지 수준 사전 필터(listFilters, R-11b) — 정책 탭이 이 구조를 그대로 따른다(단일→다중 선택, Modal→라우트 이동 차이만).
- **R-03b. 008 AlarmHistoryTab 패턴**: Select+DateField+SearchInput 필터 → filtered → Table (LinkText 링크 시각, AlarmLevelBadge). 010 발생 이력 패널의 골격으로 동일 패턴 사용. 단 008 컴포넌트를 import하지 않고 alarm feature에 독립 구현 — 컬럼·확장 행·fixture가 다르고 feature 간 의존을 만들지 않는다.
- **R-03c. AlarmLevelBadge 중복 정의**: 알람 도메인 칩이라 shared 승격 부적합(styling 규칙 — 도메인 컴포넌트 shared 금지), resource-explorer import는 feature 간 의존 → 6줄 매핑을 features/alarm에 재정의. 매핑 값은 008과 동일 유지.
- **R-03d. KV 표·● 섹션 타이틀**: 008 PolicyTargetModal·009 InfoGrid/PanelSection과 같은 마크업 패턴 — alarm feature 내 KeyValueTable·SectionTitle로 구성.
- **R-03e. 라우트 추가 방식**: router.tsx의 pageElements/pageHandles(리프) + 상세 라우트 별도 children 추가(005 R-9 선례). LNB 활성은 prefix 매칭 유지(R-11a).

## R-04. 편집·복제 라우트 라벨

Figma는 생성 마법사만 정의(breadcrumb 마지막 "생성"). 편집·복제는 동일 마법사 재사용(spec Assumption). breadcrumb·타이틀만 "편집"/"복제", "알람 정책 편집"/"알람 정책 복제"로 파생한다 — 구현에 영향 없는 사소한 문구 차이로 기존 상세 페이지 패턴("~ 상세")에 준해 합리 처리(spec-driven 규칙 허용 범위). 그 외 화면 구성·버튼 문구("생성" 포함)는 Figma 그대로 두면 편집 모드에서 어색하므로 완료 버튼도 모드별 "생성/저장/생성"으로… **하지 않는다** — 완료 버튼 문구는 Figma 정의값 "생성"을 3모드 공통 사용(추측 금지 우선, 완료 동작은 어차피 UI 데모).

## R-05. 확인(acked) 상태 행의 알람 확인 셀

Figma 발생 이력의 표본 행은 "미확인" secondary 버튼만 노출. "알람 확인 내역" Modal(10:24910)의 존재로 확인된 알람의 진입점이 필요 → 확인된 행은 동일 위치에 tertiary 스타일 "확인" 버튼으로 두고 클릭 시 내역 Modal을 연다. 구현 중 10:24041~ 나머지 행에서 확인 상태 셀 시각이 발견되면 그에 맞춘다(implement 단계 Figma 스크린샷 대조 항목).

## R-06. 순수 UI 데모 동작 정의 (Clarifications 반영)

| 동작 | 완료 시 |
|------|---------|
| 알람 확인 Modal 확인 | Modal 닫힘. ackState 불변 |
| 마법사 생성/편집/복제 완료 | `/observability/alarm`으로 navigate(정책 탭 표시). 목록 불변 |
| 마법사 취소 | 동일 복귀. Draft 폐기(라우트 unmount로 자동) |
| 정책 삭제 확정 | AlertDialog 닫힘 + 선택 해제. 목록 불변 |

## R-07. Figma asset 목록 (구현 시 다운로드·커밋)

전송결과 아이콘 3종(성공 초록 체크·실패 빨강·전송중 파랑 — 10:24005의 Property1=complete/fail/ing), Excel 아이콘, 필요 시 모달 닫기 X·정렬 화살표(기존 shared/asset 재사용 우선 확인). `figma.com/api/mcp` 임시 URL을 코드에 남기지 않는다.

## 최종 판정 (2026-09-02 구현 완료 후 확정)

- **R-02c 전송중 Badge 색: `'normal'` = 파랑 확정** — 메시지 상세(SMS·개인) 렌더 대조에서 연한 파랑 배경+파랑 텍스트로 Figma #E5F0FF/#0066FF와 일치.
- **R-02g 탭 유형: Tabs 문서(TAB-LAYOUT-VARIANT)로 확정** — 탭_large_세트 = `type="secondary"`(큰 테두리형), 탭_small_세트 = 기본 `'primary'`(작은 밑줄형). 렌더 대조 일치, PillTabs 직접 구현 불필요.
- **R-05 확인됨 행 셀: tertiary '확인' 버튼 채택** — 클릭 시 알람 확인 내역 Modal. Figma에 확인됨 행 표본이 없어 미확인(secondary)과 대비되는 최소 표현으로 확정.

### 구현 중 발견 사항 (추가)

- **Select `isError`는 검증 오류용이 아니다** — SEL-FEEDBACK-ERROR는 "조회 실패" 상태로 필드를 **비활성**(`select__control--is-disabled`)시키고 실패 placeholder를 적용한다. 필수 검증 오류는 `errMessage`(하단 문구+오류 테두리)만 사용한다. 마법사 Select 5곳에서 실증.
- **TooltipIcon을 Modal 안에서 쓰려면 `zIndex` 지정 필요**(TTI-SYS-PORTAL) — 미지정 시 말풍선이 Modal 아래에 깔려 보이지 않는다. 메시지 상세 실패 사유 ⓘ에서 `zIndex={10000}`으로 해결.
- **Tailwind 4 + Vite: 서버 기동 후 새로 생성된 파일의 유틸리티 클래스가 스캔되지 않는 경우 발생** — 기존 파일 편집분은 HMR 반영되지만 신규 파일의 새 클래스(w-[560px]·bg-blue-10 등)는 dev 서버 재시작으로 해결. 구현 중 위저드 화면에서 실증.
- **shared/components/KeyValueTable은 재사용하지 않고 alarm 지역 변형을 뒀다** — 공용본은 라벨 160px 고정·홀수 항목 시 마지막 셀 절반 폭인데, 이번 화면은 Modal 120px 라벨과 단일 쌍 전체 폭 행(확인 내용·설명)이 필요했다. 공용본 옵션 확장은 005~007 화면 회귀 위험이 있어 feature 지역 변형으로 결정(공통화 기준 규칙 — API 복잡화 시 중복 허용).
- **가상 스크롤 Table 높이**: Modal·패널 내 소형 테이블은 `style={{height: 42*(행+1)+2}}` 런타임 계산 래퍼로 처리(008 h-[604px] 선례의 동적 변형).

---

# Phase 2 Research: API 연동 조사·판단 근거 (2026-09-08)

조사 범위: Figma 280-75600 재확인, Swagger MCP·`/v3/api-docs`(알람 13 endpoint + 옵션·trend API), 023 공통 Client·인증 실제 구현, 현재 `src/features/alarm` 구현. 서비스 계정으로 **읽기 호출만** 수행(정책 변경·확인·발송 없음), 값·토큰 미기록. 산출물: contracts/api-contract.md, api-ui-differences.md, spec.md FR-028~044.

## R-08. Figma 280-75600 vs Phase 1

- Decision: UI 변경 없음. Section 1 하위 프레임이 Phase 1 R-01이 조사한 노드(10:22537·10:24847의 7 Modal·10:31004·10:33320·10:35625·24:74640/74566/74178/74245/74311/74463)와 동일 ID.

## R-09. 공통 Client·인증 실제 구현 확인 (명세 존재 ≠ 구현 완료 원칙)

- 확인: `src/shared/api/index.ts` — `apiClient.get/post/put/patch/delete<T>`(envelope data 반환, 비-2xx·success=false → `ApiError`), `getRaw/postRaw`, signal 전달, Bearer 자동 주입, 401/403 갱신·재시도. `src/features/auth/hooks/useAuth.ts`. lint·build 통과 커밋(a27cbe3·e41609a).
- Decision: 010은 `features/alarm/api/*.ts`에서 `apiClient`만 import. 중복 Client·인증 없음(DIFF-029). 011과 동일 패턴(`api/` DTO·mapper·queries).

## R-10. 사용 API 식별

- 태그 `관측 > 알람 (발생 이력)`(getHistories·getDeliveries·getMessageDetail·getAcknowledgement·acknowledge)과 `(정책)`(getPolicies·getPolicy_1·createPolicy_1·updatePolicy_1·deletePolicies·duplicatePolicy·getPolicyResources·getPolicyRecipients·getRecipientCandidates·getMetricCatalog). description이 화면 요소(확장 서브테이블·모달·위저드 단계·하단 탭)를 명시.
- 배제: 태그 `알람`(`/alarms/rules*`, `/alarms/history`, `/history/{id}/status`) — 파라미터(mdcId·status)·응답(`ApiResponseObject`)이 화면과 무관한 다른 세대. `resourceId` 필터는 자원 탐색기용.

## R-11. 실측 결과와 차단

- 알람 13 endpoint 중 GET 10종 전부 **403 빈 body**(유효 ADMIN 토큰). 같은 토큰으로 `root/roles`·`deploy-zones`·legacy `alarms/history`·`/users`는 200 → 컨트롤러 권한 설정 문제(011 감사 로그와 동일). 응답 표본·정렬 필드·from/to 포맷·오류 형태 실측 불가 → 스키마 기준 기록, 임시 처리는 011 결정 준용(오늘~오늘, 기본 정렬 필드만, `YYYY-MM-DD` 임시).

## R-12. 판단 원칙과 주요 판단 (api-ui-differences 상세)

- 필드명·enum·포맷 차이 → mapper(DIFF-002·006·008·014·016·019·021·024).
- 데이터 구조 차이(내장 배열 → 별도 endpoint) → 지연 조회 query + 로딩/오류 상태(DIFF-007·011·015·017).
- API 미지원 → 비활성·표시 유지 + 이유(검색대상 Select DIFF-004, Excel DIFF-012, 미리보기 5분 옵션 DIFF-022).
- 화면 흐름 유지 우선: 복제는 `duplicate`(즉시 생성) 대신 프리필 마법사+생성(DIFF-026); 삭제는 1건 유지(DIFF-027); 목록 알림 방식 컬럼은 목록 API에 없어 상세 KV로 이동(DIFF-013 — 컬럼에 "-" 채우지 않음).
- 기간 프리셋: Phase 1 월 prefix 옵션은 Figma 미정의 fixture였음 → 오늘/최근 7일/최근 30일/직접 선택으로 재정의해 from/to 한 쌍으로 직렬화(DIFF-003).

## R-13. 미확정(계약 모순·의미 불명 — 백엔드 확인)

1. 메시지 상세 `recipients`가 `{targetType,targetId}`만 — description(주소·결과·사유·일시)과 불일치(DIFF-009).
2. ~~요청 `roleId` vs 응답 `roleName`, deploy-zones `Map<String,Object>` 키(DIFF-005).~~ → **2026-09-29 해소**: 알람 태그 `role-candidates`(value roleName/label name)·`area-candidates?roleName`(value areaId/label name). 요청·상세 키도 `roleName·areaId`로 변경됨(R-23).
3. `resourceType` 값 체계(2026-09-29 `node|vm|gpu` 확정)·`targetResourceIds` 후보 API(부재 유지)(DIFF-019·050).
4. 상세 응답에 condition 구조 없음 → 편집 프리필 불가(DIFF-025).
5. 카탈로그 `metricType` ↔ trend `metric` enum(DIFF-022).
6. `OrgNode` 하위 조직 필드 없음(description 불일치 — 1단 트리로 확정 구현, 기록만).
7. 403 권한(DIFF-031).
각 항목의 임시 UI = 비활성·안내. 값 추측·fixture 대체 금지.

## R-14. 상태 관리·구조 방향 (plan 단계 확정)

- 서버 상태 TanStack Query. query key에 조회 조건 전체(레벨·역할·배포영역·from/to·keyword·page·size·sort·policyId). 입력(draft)/적용 조건 분리(011 `AppliedLogQuery` 패턴).
- 변경 3종(acknowledge·policy create/update·delete)은 `useMutation` + invalidate. 자동 재시도 없음(023 FR-024).
- 파일 구조: `features/alarm/api/alarmApi.ts`(DTO·fetch), `alarmMapper.ts`, `alarmQueries.ts`; `model/listFilters.ts`의 클라이언트 필터 제거, `fixtures.ts`는 옵션 라벨 상수 외 삭제 후보.

## R-15. 후속

- 백엔드 확인 요청 7건(R-13). 권한 해결 후 실측 → api-contract "미기재" 갱신 → `/speckit-plan`·`/speckit-tasks`(T040~).


## Phase 2 Plan Research (2026-09-08, /speckit-plan)

## R-16. 조회 조건·query key 설계

- Decision: 011 `AppliedLogQuery` 패턴 준용 — `AppliedHistoryQuery`/`AppliedPolicyQuery`/`AppliedResourceQuery`. key는 조건 객체 전체. 이력·전송·메시지·확인·정책·상세·대상·수신자·후보·카탈로그·옵션 key를 분리해 invalidate 범위를 최소화한다(확인 → histories만, 정책 변경 → policies+policy(id)).
- Rationale: 조건이 빨리 바뀔 때 이전 응답 덮어쓰기 방지(키 분리 + signal). 정책 발생 이력은 `policyId`가 key에 들어가 목록 캐시와 분리.

## R-17. 지연 조회 컴포넌트가 훅을 직접 소비

- Decision: 확장 행·Modal 3종·하단 패널 탭·대상 자원 표·수신자 선택기·2단계 카탈로그는 자체 query. HTTP는 `alarmApi.ts`에만 있어 규칙 §9 준수. 011 LogBottomPanel과 같은 예외.
- Alternatives: 페이지가 모두 조회 후 props — 확장 행·Modal마다 페이지 상태가 늘어 기각.

## R-18. 알람 확인 mutation과 캐시 갱신

- Decision: 성공 시 `setQueryData(ack(alarmId))`로 확인 내역을 즉시 채우고 `invalidateQueries(histories)`로 행 `acknowledged`를 서버 값으로 갱신. 낙관적 업데이트는 하지 않음(실패 시 완료 표시 금지 원칙).
- 발송·재발송: endpoint 부재 — 어떤 GET도 발송을 유발하지 않으며 UI에 재발송 버튼을 두지 않는다(DIFF-041).

## R-19. 마법사 저장·보존·복구

- 편집 PUT 전체 교체: draft에 없는 서버 값(`alarmType`, `durationSeconds`, INDIVIDUAL 대상 목록)을 `preserve`로 보존해 요청에 포함. 대상 목록은 `getPolicyResources` size 100 페이징 전량 순회. `targetResourceCount`가 100 초과면 여러 페이지 요청(부분 실패 시 편집 진입 자체를 오류로 처리 — 불완전 목록으로 PUT하지 않음).
- 복제(clarify): `duplicate` → `navigate(policy/:newId/edit?from=duplicate)`. 취소 시 `deletePolicies([newId])`; 삭제 실패는 안내 후 목록 복귀(복구 경로 = 목록에서 삭제).
- 저장 실패: 단계·draft 유지, 서버 message 표시. 필드별 오류 연결은 오류 스키마 미문서화(전 endpoint 200만)라 message 키워드 매핑을 하지 않음. 실측 후 `{ field, message }` 형태가 확인되면 단계·필드 연결 추가.
- 상위 변경 시 하위 초기화: `resourceType` → 조건·대상 초기화 + 단계 상단 안내 텍스트 1회(Toast는 Phase 1 미검증 컴포넌트라 사용하지 않음). `metricType` → `metric` 초기화.

## R-20. 옵션 API와 미확정 처리

- 역할 `root/roles`(200 실측)·배포영역 `deploy-zones`(200, Map 키 미정의)·자원 유형(API 없음, Figma 라벨 3종 유지)·대상 자원 후보(미정). DIFF-005·019 확인 전: 해당 Select는 `isError`(=조회 실패·비활성, Phase 1 발견 사항) + 문구, 값을 가정한 매핑 없음. 훅과 fetch 함수는 준비해 두고 매핑만 비운다.
- 미리보기 trend: `metricType↔metric` 대응 미기재(DIFF-022) → 확인 전 미호출·안내 문구. 기간 옵션은 API enum(LAST_10M/LAST_1H)으로 교체.

## R-21. fixture 정리

- Decision: `fixtures.ts` 삭제, Figma 라벨 상수만 `model/options.ts`. `listFilters.ts` 삭제. 테스트용 fixture는 이 프로젝트에 테스트 코드가 없어 유지 대상이 없다. 실 경로에 하드코딩 대상·메트릭·수신자 없음, fallback 없음.

## R-22. innogrid-ui 재검증 필요 여부

- Table `isLoading/isError`(011 확인), Select `isError`=조회 실패 비활성(010 Phase 1 발견), Modal·Stepper·Checkbox·RadioGroupButton·LineChart는 Phase 1 검증. 신규 컴포넌트 없음 → MCP 재조회 불필요. 단계 상단 안내 텍스트는 기존 오류 문구 스타일(text-xs red-500) 대신 회색 안내(gray-600) 텍스트 — 디자인 시스템 Toast/Alert 미검증이라 텍스트로 처리(보고 시 명시).

## R-23. 역할·배포영역 옵션 재조사 (2026-09-29, 문서 기준)

- **Decision**: 옵션 출처 = `GET /monitoring/alarms/policies/role-candidates`(List, 페이징 없음; `roleName` 값·`name` 표시명·`areaCount`) + `GET .../area-candidates?roleName=`(List; `areaId` 값·`name` 표시명·`areaKind`·행 `roleName`). 배포영역은 역할 종속(역할 변경 → 재조회·초기화). 목록 필터·정책 요청 모두 `roleName`·`areaId` 단일 string, '전체' = 미전달. 요청 body·상세 응답의 `roleId·deploymentId`가 `roleName·areaId`로 바뀐 드리프트를 함께 반영한다.
- **Rationale**: 두 endpoint description이 "위저드 적용 범위·이력/정책 탭 필터의 드롭다운"과 "roleName/areaId가 정책·필터에 보내는 값"을 명시한다. `root/roles`는 페이징 테이블용, `topology/deploy-zones`는 `DeployZone{name,provider,configured}`(022에서 확정)로 `areaId` 체계(mdcId/TB:{nsId})와 다른 도메인이다.
- **Alternatives**: `resource-explorer/role/{roleName}/areas`(값 체계 동일하나 페이징·집계 컬럼, description이 탐색기용) — 알람이 지정한 `area-candidates` 우선. `/api/v1/roles`(숫자 id, 사용자 관리) — 토큰 스코프 아님.
- **미결**: 배포영역 필수 여부(Figma `*` ↔ API "없으면 역할 전체") — 사용자 결정(DIFF-045). 실측은 계정 미보유로 미수행(무인증 403만).

### R-23 보강 (2026-09-29 /speckit-plan — 설계 결정)

- **R-23a 동명 구분**: 식별은 항상 `OptionItem.value`(`roleName`/`areaId`, Select 기본 `getOptionValue`). 한 목록 안에 같은 `name`이 2개 이상일 때만 그 항목들의 라벨을 `name (areaId)`/`name (roleName)`로 구분(mapper). Alternatives: 항상 식별자 병기(Figma 라벨과 불일치), `areaKind` 배지(Figma 없음·미검증 UI) — 기각.
- **R-23b 경합 방지**: 배포영역 key `['alarms','options','areas', roleName]` + `useQuery` abort `signal` + `placeholderData` 미사용. 이전 역할 응답은 이전 key에만 저장되고 현재 Select는 현재 key만 읽는다. Alternatives: 요청 시퀀스 ref 가드 — 라이브러리 보장과 중복(헌법 III) — 기각.
- **R-23c key 문맥**: 옵션 범위를 정하는 것은 토큰 역할(서버)과 `roleName`(영역 조회 인자). key에는 `roleName`만. 사용자 id는 넣지 않음 — `src/features/auth/model/authSession.ts`가 로그아웃·세션 교체 시 `queryClient.clear()`로 캐시를 비우므로(023) 사용자 간 옵션 재사용 경로가 없다. 탐색기 `AlarmScope`는 옵션 key와 무관(스코프 모드는 Select 숨김). 세션 중 서버측 역할 회수는 staleTime 5분 내 옛 옵션이 남을 수 있다 → area 404/403 시 역할 옵션 1회 invalidate(T109 ②).
- **R-23d Select 상태**: innogrid-ui Select MCP 재확인 — `isLoading`(조회 중), `isError`(조회 실패·비활성), `variant='err'`+`errMessage`(입력 검증), `description`(안내). 로딩/없음/오류/권한/검증 5상태를 이 prop만으로 표현(plan Phase 3 §6). 토스트 없음(025는 Mutation 전용).
- **R-23e 선택 상태 분리**: 옵션 캐시(TanStack) ↔ 필터 선택(`applied`) ↔ 마법사 선택(`draft`)을 분리. 전역 store 없음. 역할 변경 시 하위 정리 규칙은 기존 `resourceType` 변경 → 조건 초기화 패턴(Phase 2 §5)을 따른다.
