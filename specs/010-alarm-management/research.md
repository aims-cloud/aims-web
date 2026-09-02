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
