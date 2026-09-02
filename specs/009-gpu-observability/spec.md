# Feature Specification: 자원 탐색기 확장 — 자원별 개요·모니터링과 GPU 관측·진단

**Feature Branch**: `009-gpu-observability`

**Created**: 2026-09-01

**Status**: Draft

**Input**: User description: "기존 AIMS Cloud 자원 탐색기에 자원별 개요·모니터링과 GPU 관측·장애 진단 기능을 확장한다. Figma: 기본 자원 탐색기 10-44081(008 기구현), GPU 관측·진단 확장 10-77078, 자원 종류별 상세 10-46611. 백엔드 API 미연동 — 표시용 ViewModel fixture, 실시간 수집·polling·자동 갱신 미구현, 진단 후보·안내 문구는 Figma 내용만."

> 008(specs/008-resource-explorer)에서 구현한 자원 탐색기를 확장한다. 노드 계열 화면·트리·알람은 기구현 — 이 기능은 **가상머신 계열 화면 활성화**와 **GPU 상태 요약 카드의 사이드패널 관측·진단**을 추가한다.

## 화면 인벤토리 (Figma 근거 — 이번 확장 범위)

### A. 자원 종류별 상세 (루트 10:46611 — 주석 라벨 "자원 탐색기 > 가상머신 전체/선택/GPU")

| 화면 | Node ID | 내용 |
|---|---|---|
| 가상머신 그룹 개요 | 10:47114 | 탭 [개요·알람], 상태 카드 4(가상머신 수·Running·Stop·Error), Top 5, 목록. 트리에 vm 하위 전체 + GPU 항목 유형 칩(GPU 01 `PassThrough`, GPU 02 `MIG`) |
| 개별 가상머신(vm 01) 개요 | 10:46612 | 탭 [개요·모니터링], 주요 지표 카드 5(CPU·Memory·File System·Network Traffic·GPU — VRAM 없음)+최근 업데이트, 모니터링 요약 그래프 6, 정보 Key-Value 11필드(ID·배포영역·IP·네트워크·이미지·시스템 상태 칩·가상 시스템명 링크·프로젝트·사양·노드명·카탈로그)+우측 장식(빨강 아이콘·IaaS 배지) |
| 가상머신 GPU 그룹 개요 | 10:46787 | 헤더 "GPU · … vm 01 (가상머신)", 탭 [개요·모니터링], 카드 6(총 GPU 수·최대/평균 GPU Utilization·평균/최대 GPU Memory Utilization·최근 알람 수), "GPU 인스턴스 목록" 테이블 7컬럼(인스턴스·타입·GPU util(현재/평균)·GPU Mem util(현재/평균)·VRAM(사용/할당)·수집 상태 칩·최근 알람 수)+페이지네이션 |
| 가상머신 GPU 인스턴스(GPU-01) 개요 | 10:46948 | 탭 [개요·모니터링], 카드 6(GPU Utilization·GPU Memory Utilization·RAM Used/Total·Power·Temperature·Fan Speed), "가상머신 할당 정보" Key-Value 7(인스턴스·가상머신 링크·타입·매핑된 물리 GPU·VRAM 할당·VRAM 사용·라이선스 상태 칩 "활성화"), "GPU 기본 정보" Key-Value 6(모델·UUID·CUDA 버전·NVIDIA Driver 버전·수집 상태 칩·마지막 수집) |

### B. GPU 관측·진단 사이드패널 (루트 10:77078 — 주석 라벨 "자원 탐색기 > 사이드패널 (XID)")

본문은 노드의 GPU 카테고리 화면(10:45444 — 008 기구현, 상태 요약 카드 4종: 수집 상태·ECC DBE Errors·PCIe Replay Counter·Clocks Event Reasons) 위에 우측 780px 패널이 겹친 구조다.

| 패널 | Node ID | 내용 |
|---|---|---|
| 수집 상태 (카테고리 변형) | 10:81578 내 10:81829, 독립 10:81986는 단일 변형 | 요약 표(수집 대상 GPU 수·정상 수집 GPU 수·오류 GPU 수·최근 수집 시각·수집 주기) + "GPU별 수집 상태" 카드 목록(GPU 이름·모델 / 수집 상태 ●**Failed** 빨강·●**Healthy** 초록·●**NO DATA** 회색 / 마지막 수집 / 수집 지표 수 n/7) |
| 수집 상태 (단일 GPU 변형) | 10:81986 | GPU 정보 표(GPU 이름·모델·수집 상태 칩 "성공,완료"·최근 수집 시각·수집 주기·수집 지표 수 11/12) + "수집 지표 상세" 체크리스트(지표별 ✅수집/❌미수집 — GPU Utilization·Temperature·Fan Speed·PCIe Replay Counter·Clocks Event Reasons / NVLink Throughput·Memory Utilization) |
| PCIe Replay Counter | 10:82148 내 10:82399 | "GPU별 현황" 매트릭스(누적값·최근 1시간(+n)·최근 24시간(+n) × GPU-01/GPU-02 열) + "증가 추이 (최근 24시간)" 라인 차트(범례, 단위: 회/h) |
| Clocks Event Reasons (카테고리 변형) | 10:82512 내 10:82763 | "활성 이벤트 현황" 매트릭스(이벤트 9종: DISPLAY_CLK·HW_PWR_BRAKE·HW_THERMAL·SW_THERMAL·SYNC_BOOST·HW_SLOWDOWN·SW_POWER_CAP·APP_CLOCKS·GPU_IDLE × GPU 열, 체크 아이콘) + "GPU별 상세 안내" 카드(GPU 이름·모델 / 발생 이유 칩들 / 안내 텍스트) |
| Clocks Event Reasons (단일 GPU 변형) | 10:82856 | 매트릭스 GPU 1열 + "상세 안내"(안내 텍스트 1건) |
| XID Errors (해석 후보 다중) | 10:82936 내 10:83187 | 요약 표(총 발생 건수·최근 발생) + "XID Error 상세" Accordion 목록(`XID 4 | GPU 01 | 3시간 전`) — 펼침: "발생 컨텍스트"(재발 빈도(24시간)·워크로드 Util %·VRAM %) + "오류 내용"(안내 박스 "해석 후보 N개 — 실제 원인은 하나입니다. 로그·맥락으로 직접 확인하세요." + 후보 카드: 제목·영문 부제·원인 칩들(드라이버 오류·시스템 메모리 손상·버스 오류·FB 손상 등)) + "XID Errors 자세히 보기" 링크 |
| XID Errors (단일 해석) | 10:83559 | Accordion 펼침: 발생 컨텍스트 + "오류 내용"(발생 이유/즉시 조치/원인 조사 문단) + "정밀 진단 안내" 회색 박스 + "XID Errors 자세히 보기" 링크 |
| 상태 카드 인터랙션 가이드 | 10:83962 | 상태 요약 카드 상태 변형 5종(✅정상 / 개수 / ⚠노랑 이상 개수(#FDFAE3 배경·#F5AB00 보더) / 🔴빨강 이상 / ⊘회색 **중지**) + 각 카드 hover 커서 표시(클릭 가능 시사) |

패널 공통: 흰 배경·좌측 그림자·우상단 X 닫기. 하단 "모달 버튼 조합"(취소·확인)은 전 패널에서 hidden — 사용하지 않는다.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 자원 트리 탐색 확장 (Priority: P1)

사용자는 자원 트리를 검색·확장하고 가상머신 계열 자원을 선택한다. 008에서 빈 상태였던 가상머신 계열이 실제 화면으로 전환되며, 트리의 GPU 인스턴스 항목에 유형 칩이 표시된다.

**Why this priority**: 트리 선택이 이번 확장 화면들의 유일한 진입 경로다.

**Independent Test**: 트리 fixture만으로 vm 계열 선택 → 각 화면 전환·칩 표시를 검증할 수 있다.

**Acceptance Scenarios**:

1. **Given** 자원 트리, **When** "가상머신 (배포영역: Openstack-GPU)" 그룹을 선택하면, **Then** 가상머신 그룹 개요 화면으로 전환된다 (10:47114 — 008의 빈 상태 대체).
2. **Given** 트리, **When** vm 01 / vm의 GPU 그룹 / GPU 01·GPU 02를 선택하면, **Then** 각각 개별 가상머신·GPU 그룹·GPU 인스턴스 개요로 전환되고 헤더 경로에 "vm 01 (가상머신)"이 표시된다 (10:46612·10:46787·10:46948).
3. **Given** 트리의 vm GPU 인스턴스 항목, **Then** 라벨 우측에 유형 칩(GPU 01=`PassThrough`, GPU 02=`MIG`)이 표시된다 (10:47114 트리).
4. **Given** 트리 검색·확장·노드 GPU 계열 선택, **Then** 008의 기존 동작이 그대로 유지된다(회귀 없음).

---

### User Story 2 - 자원 종류별 개요·기본 정보 확인 (Priority: P1)

사용자는 선택한 자원 종류(가상머신 그룹·가상머신·GPU 그룹·GPU 인스턴스)에 맞는 개요 구성과 기본 정보를 확인한다.

**Why this priority**: 이번 확장의 본체 — 자원 종류별 화면 4종.

**Independent Test**: 종류별 fixture로 각 화면 카드·목록·Key-Value 구성을 독립 검증할 수 있다.

**Acceptance Scenarios**:

1. **Given** 가상머신 그룹 개요 (10:47114), **Then** 상태 카드 4종(가상머신 수·Running·Stop·Error — fixture 집계)과 Top 5·목록 섹션이 표시된다. 섹션 제목·데이터는 가상머신 기준이다(Clarifications Q2).
2. **Given** 개별 가상머신 개요 (10:46612), **Then** 주요 지표 카드 5종(VRAM 카드 없음)+최근 업데이트, 정보 Key-Value 11필드(시스템 상태 칩, 가상 시스템명 링크 시각, 우측 장식)가 표시된다.
3. **Given** 가상머신 GPU 그룹 개요 (10:46787), **Then** 집계 카드 6종과 "GPU 인스턴스 목록" 7컬럼 테이블(타입 텍스트, 수집 상태 초록 칩 "정상", 페이지네이션)이 표시된다.
4. **Given** GPU 인스턴스 개요 (10:46948), **Then** 지표 카드 6종, "가상머신 할당 정보" 7필드(가상머신 링크 시각, 라이선스 상태 칩 "활성화"), "GPU 기본 정보" 6필드(수집 상태 칩)가 표시된다.

---

### User Story 3 - 개요/모니터링 탭의 관측 지표 확인 (Priority: P1)

사용자는 개요 탭의 모니터링 요약 그래프와 탭 구조로 관측 지표를 확인한다.

**Why this priority**: 지표 시각화는 관측 화면의 핵심 가치.

**Independent Test**: 시계열 fixture로 그래프 렌더와 탭 구성을 검증할 수 있다.

**Acceptance Scenarios**:

1. **Given** 개별 가상머신 개요 (10:46612), **Then** "모니터링 요약" 섹션에 시계열 그래프 6종(CPU·Memory·File System·Network Traffic·GPU·VRAM Utilization)이 표시된다.
2. **Given** vm 계열 화면들, **Then** 탭 구성은 Figma 그대로다 — 가상머신 그룹 [개요·알람], 개별 가상머신·GPU 그룹·GPU 인스턴스 [개요·모니터링]. 모니터링 탭 콘텐츠는 Figma 미정의로 준비 중 빈 상태를 표시한다(FR-008 — 008 FR-024 논리 준용).
3. **Given** 가상머신 그룹의 알람 탭, **Then** 008의 알람 탭(발생 이력·정책)과 동일한 구성이 그룹 소속 자원 스코프로 표시된다.

---

### User Story 4 - GPU별 데이터 수집 상태 확인 (Priority: P1)

사용자는 노드 GPU 카테고리·GPU 인스턴스 화면의 "수집 상태" 카드를 클릭해 사이드패널에서 GPU별 수집 상태(Healthy·Failed·NO DATA)와 수집 지표 상세를 확인한다.

**Why this priority**: GPU 관측의 출발점 — 수집이 안 되면 다른 지표를 신뢰할 수 없다.

**Independent Test**: 수집 상태 fixture로 카드 클릭 → 패널 열림 → 상태 3종 표시를 검증할 수 있다.

**Acceptance Scenarios**:

1. **Given** 노드 GPU 카테고리 화면(008 기구현 10:45444)의 상태 요약 카드, **When** 카드에 hover하면, **Then** 클릭 가능함이 표시된다(커서) (10:83962 가이드).
2. **Given** "수집 상태" 카드, **When** 클릭하면, **Then** 우측에 "수집 상태" 사이드패널이 열린다 — 요약 표 5항목 + GPU별 수집 상태 카드(●Failed 빨강 / ●Healthy 초록 / ●NO DATA 회색, 마지막 수집, 수집 지표 수 n/7) (10:81578).
3. **Given** GPU 인스턴스 화면(10:45695)의 "수집 상태" 카드, **When** 클릭하면, **Then** 단일 GPU 변형 패널이 열린다 — GPU 정보 표 6항목 + 수집 지표 상세 체크리스트(✅/❌) (10:81986).
4. **Given** 열린 패널, **When** 우상단 X를 클릭하면, **Then** 패널이 닫히고 본문 화면은 불변이다.

---

### User Story 5 - GPU 이상 지표의 세부 현황·추이 확인 (Priority: P2)

사용자는 PCIe Replay Counter·Clocks Event Reasons 카드를 클릭해 사이드패널에서 GPU별 세부 현황과 추이를 확인한다.

**Why this priority**: 이상 감지 후의 드릴다운 — 수집 상태(US4) 다음 단계.

**Independent Test**: 지표 fixture로 각 패널의 매트릭스·차트·안내 렌더를 검증할 수 있다.

**Acceptance Scenarios**:

1. **Given** "PCIe Replay Counter" 카드, **When** 클릭하면, **Then** 패널에 "GPU별 현황" 매트릭스(누적값·최근 1시간·최근 24시간, 증가분 "+n" 표기)와 "증가 추이 (최근 24시간)" 라인 차트(단위: 회/h)가 표시된다 (10:82148).
2. **Given** "Clocks Event Reasons" 카드(카테고리 화면), **When** 클릭하면, **Then** "활성 이벤트 현황" 매트릭스(이벤트 9종 × GPU 열, 활성=체크)와 "GPU별 상세 안내" 카드(발생 이유 칩들+안내 텍스트)가 표시된다 (10:82512).
3. **Given** GPU 인스턴스 화면의 "Clocks Event Reasons" 카드, **When** 클릭하면, **Then** 단일 GPU 변형(1열 매트릭스+상세 안내 1건)이 표시된다 (10:82856).
4. **Given** 상태 요약 카드, **Then** 상태별 시각 변형이 fixture로 재현된다 — 정상(초록 체크)·개수(중립)·이상 개수(노랑 배경·보더)·이상(빨강)·중지(회색 ⊘) (10:83962).

---

### User Story 6 - XID Error 원인 후보·진단 안내 확인 (Priority: P2)

사용자는 XID Errors 사이드패널에서 발생 이력을 Accordion으로 펼쳐 발생 컨텍스트·원인 후보·진단 안내를 확인한다.

**Why this priority**: 장애 진단의 심화 기능 — 세부 지표(US5) 이후의 흐름.

**Independent Test**: XID fixture로 Accordion 펼침/접힘과 두 가지 오류 내용 변형 렌더를 검증할 수 있다.

**Acceptance Scenarios**:

1. **Given** ECC DBE Errors 카드, **When** 클릭하면, **Then** "XID Errors" 패널이 열린다(Clarifications Q1 — 소거법 기본값). 요약 표(총 발생 건수·최근 발생)와 Accordion 목록(`XID 4 | GPU 01 | 3시간 전`)이 표시된다 (10:82936).
2. **Given** Accordion 항목, **When** 펼치면, **Then** "발생 컨텍스트"(재발 빈도(24시간)·워크로드 Util/VRAM)와 "오류 내용"이 표시된다. 해석 후보가 여럿이면 안내 박스("해석 후보 N개 — 실제 원인은 하나입니다. 로그·맥락으로 직접 확인하세요.")와 후보 카드(제목·영문 부제·원인 칩들)가, 단일 해석이면 발생 이유·즉시 조치·원인 조사 문단과 "정밀 진단 안내" 박스가 표시된다 (10:82936·10:83559 — fixture로 두 변형 모두 재현).
3. **Given** 펼친 항목의 "XID Errors 자세히 보기" 링크, **Then** 링크 시각만 재현한다(목적지 Figma 미정의 — 이동하지 않음).
4. **Given** 진단 후보·안내 문구, **Then** Figma에 있는 문구만 사용한다(placeholder 문구는 fixture 예시 텍스트로 대체하되 새로운 진단 규칙을 만들지 않는다).

---

### User Story 7 - 목록 탐색과 예외 상태 확인 (Priority: P3)

사용자는 GPU 인스턴스 목록 등에서 정렬·페이지 이동을 사용하고, 수집 실패·중지 같은 예외 상태 표현을 확인한다.

**Why this priority**: 보조 탐색·예외 커버리지.

**Independent Test**: fixture 분기로 정렬·페이징·예외 상태 렌더를 검증할 수 있다.

**Acceptance Scenarios**:

1. **Given** GPU 인스턴스 목록 (10:46787), **Then** 컬럼 정렬과 페이지네이션이 동작한다.
2. **Given** 상태 요약 카드 fixture, **Then** "중지"(회색 ⊘) 상태를 포함한 5종 변형이 최소 1곳씩 렌더된다 (10:83962).
3. **Given** 수집 상태 패널 fixture, **Then** Healthy·Failed·NO DATA 3종이 모두 표시된다 (10:81578).
4. **Given** 가상머신 그룹 목록의 검색·필터, **Then** 008 목록과 동일하게 AND 사전 필터링과 빈 상태 문구가 동작한다.

---

### Edge Cases

- 상태 요약 카드가 "중지" 상태면? → 카드 클릭·패널 열림 여부는 Figma 미정의 — 클릭은 열리되 패널 데이터는 fixture 그대로 표시한다(Assumptions).
- XID 발생 건수가 0이면? → 패널 빈 상태 문구는 Figma 미정의 — Accordion 없이 요약 표만(총 발생 건수 0) 표시한다.
- 수집 지표 수 분모 차이(카테고리 n/7 vs 단일 11/12) → fixture 값 그대로 표시(계산하지 않음).
- 노드의 GPU 카테고리 vs 가상머신의 GPU 그룹 → 서로 다른 화면(전자는 008 카드 4종+상태 요약, 후자는 카드 6종+인스턴스 목록). 혼동하지 않는다.
- 패널이 열린 상태에서 트리로 다른 자원을 선택하면? → Figma 미정의 — 패널을 닫고 화면을 전환한다(Assumptions).

## Requirements *(mandatory)*

### Functional Requirements

**트리·전환 (US1)**

- **FR-001**: 가상머신 그룹·개별 가상머신(vm 01)·가상머신 GPU 그룹·GPU 인스턴스(GPU 01·02) 트리 항목을 정의된 화면으로 전환한다(008의 defined=false 해제). vm 하위의 나머지 카테고리(CPU·Disk·Disk I/O·Memory·Network·Process·Process status·Swap·System)는 화면 미정의로 빈 상태를 유지한다.
- **FR-002**: 트리의 vm GPU 인스턴스 항목에 유형 칩(PassThrough·MIG)을 표시한다 (10:47114). *(구현 노트: innogrid-ui Tree의 label이 string 전용이라 칩 렌더 불가 — plan Complexity Tracking에 정당화, 미표시. 유형 정보는 GPU 인스턴스 목록 "타입" 컬럼·상세 필드로 제공.)*
- **FR-003**: 메트릭 계층 헤더 경로는 소속 자원 종류를 병기한다 — "GPU · 역할 A > Openstack-GPU > vm 01 (가상머신)" (10:46787).

**가상머신 계열 화면 (US2·US3)**

- **FR-004**: 가상머신 그룹 개요 — 탭 [개요·알람], 상태 카드 4종(가상머신 수는 vm fixture 집계), Top 5·목록 섹션(가상머신 기준 제목·데이터 — Clarifications Q2), 알람 탭은 그룹 소속 스코프 (10:47114).
- **FR-005**: 개별 가상머신 개요 — 탭 [개요·모니터링], 주요 지표 카드 5종(CPU·Memory·File System·Network Traffic·GPU)+최근 업데이트, 모니터링 요약 그래프 6종, "가상머신 정보" Key-Value 11필드(시스템 상태 칩·가상 시스템명 링크 시각·우측 장식 — 제목 교정은 Clarifications Q3) (10:46612).
- **FR-006**: 가상머신 GPU 그룹 개요 — 카드 6종(총 GPU 수·최대/평균 GPU Utilization·평균/최대 GPU Memory Utilization·최근 알람 수), "GPU 인스턴스 목록" 7컬럼(인스턴스·타입·GPU util 현재/평균·GPU Mem util 현재/평균·VRAM 사용/할당·수집 상태 칩·최근 알람 수)+정렬·페이지네이션 (10:46787).
- **FR-007**: GPU 인스턴스 개요 — 카드 6종, "가상머신 할당 정보" 7필드(가상머신 링크 시각·라이선스 상태 칩), "GPU 기본 정보" 6필드(수집 상태 칩·마지막 수집) (10:46948).
- **FR-008**: vm 계열의 모니터링 탭 콘텐츠는 Figma 미정의 — 준비 중 빈 상태를 표시한다(008 FR-024 논리 준용).

**상태 요약 카드 인터랙션 (US4·US5·US7)**

- **FR-009**: 상태 요약 카드는 상태 5종을 표현한다 — 정상(초록 체크)·개수(중립)·이상 개수(노랑 #FDFAE3 배경·#F5AB00 보더)·이상(빨강)·중지(회색 ⊘) (10:83962). fixture로 5종 전부 재현 가능해야 한다.
- **FR-010**: 노드 GPU 카테고리(10:45444)·GPU 인스턴스(10:45695) 화면의 상태 요약 카드는 hover 시 클릭 가능함을 표시하고, 클릭 시 대응 사이드패널을 연다 — 수집 상태→수집 상태 패널, PCIe Replay Counter→PCIe 패널, Clocks Event Reasons→Clocks 패널, ECC DBE Errors→XID Errors 패널(Clarifications Q1).
- **FR-011**: 카테고리 화면 카드는 카테고리 변형 패널(전체 GPU 스코프)을, GPU 인스턴스 화면 카드는 해당 GPU 스코프의 패널을 연다 — 수집 상태·Clocks는 정의된 단일 GPU 변형 레이아웃을 사용하고, PCIe·XID는 카테고리형 레이아웃 그대로 데이터만 해당 GPU 1개로 필터한다(PCIe 매트릭스 1열·XID 목록 해당 GPU 이력만 — Clarifications 확정).

**사이드패널 (US4·US5·US6)**

- **FR-012**: 패널 공통 — 우측 780px, 흰 배경·좌측 그림자·우상단 X 닫기. 하단 버튼은 표시하지 않는다(Figma hidden). 열림 상태에서 X 클릭 시 닫히고 본문 불변. 트리로 다른 자원 선택 시 패널을 닫는다(Assumptions).
- **FR-013**: 수집 상태 패널(카테고리) — 요약 표 5항목(수집 대상/정상 수집/오류 GPU 수·최근 수집 시각·수집 주기) + GPU별 수집 상태 카드(상태 점 Failed 빨강/Healthy 초록/NO DATA 회색·마지막 수집·수집 지표 수) (10:81578).
- **FR-014**: 수집 상태 패널(단일) — GPU 정보 표 6항목(수집 상태 칩 포함) + "수집 지표 상세" 체크리스트(지표별 수집 ✅/미수집 ❌) (10:81986).
- **FR-015**: PCIe Replay Counter 패널 — GPU별 현황 매트릭스(누적값·최근 1시간·최근 24시간, "+n" 증가 표기) + 증가 추이 라인 차트(범례·"단위: 회/h") (10:82148).
- **FR-016**: Clocks Event Reasons 패널 — 활성 이벤트 현황 매트릭스(이벤트 9종 × GPU 열, 활성 체크 아이콘) + GPU별 상세 안내 카드(발생 이유 칩들+안내). 단일 변형은 1열+상세 안내 1건 (10:82512·10:82856).
- **FR-017**: XID Errors 패널 — 요약 표(총 발생 건수·최근 발생) + Accordion 목록(XID 번호·GPU·상대 시각). 펼침 시: 발생 컨텍스트(재발 빈도·워크로드) + 오류 내용(해석 후보 다중: 안내 박스+후보 카드(제목·부제·원인 칩들) / 단일 해석: 발생 이유·즉시 조치·원인 조사+정밀 진단 안내 박스) + "XID Errors 자세히 보기" 링크 시각(이동 없음 — 목적지 미정의) (10:82936·10:83559). fixture로 두 변형 모두 재현한다.
- **FR-018**: 진단 후보·안내 문구는 Figma에 있는 내용만 사용한다. Figma placeholder("…텍스트가 들어갑니다")는 fixture 예시 문장으로 대체하되 새 진단 규칙·원인 분류를 창작하지 않는다.

**데이터·동작 경계**

- **FR-019**: 모든 데이터는 표시용 ViewModel fixture — 실시간 수집·polling·자동 갱신 없음, 최근 수집·갱신 시각은 고정 fixture 값("5초 전"·"3시간 전" 등 표시 문자열), 가짜 네트워크 요청·지연 없음.
- **FR-020**: 가상머신 fixture는 008 노드 fixture와 같은 정합 원칙을 따른다 — 트리·목록·집계 카드가 같은 vm 집합을 공유하고, GPU 인스턴스 목록·트리 칩·패널 데이터가 서로 모순되지 않는다.
- **FR-021**: 검색·필터·정렬·페이지네이션·Accordion 펼침·패널 열기/닫기 등 클라이언트에서 완결되는 동작만 구현한다.

### Key Entities

- **VmSummary**: 가상머신 요약(그룹 화면 목록·Top 5·집계) — 이름·별칭·상태·IP·지표 3종 (008 NodeSummary와 동형).
- **VmDetail**: 개별 가상머신 — 지표 카드 5종 값, 모니터링 요약 시계열 6종, 정보 11필드.
- **VmGpuGroupSummary**: vm GPU 그룹 — 집계 카드 6종 값 + GPU 인스턴스 목록.
- **GpuInstanceItem**: 인스턴스 목록 행 — 인스턴스·타입(PassThrough/MIG)·util 현재/평균 2종·VRAM 사용/할당·수집 상태·최근 알람 수.
- **GpuInstanceDetail**: GPU 인스턴스 — 지표 카드 6종, 할당 정보 7필드, 기본 정보 6필드.
- **HealthCardState**: 상태 요약 카드 — 종류(수집 상태·ECC·PCIe·Clocks)·상태(normal/count/warning/critical/stopped)·표시 값.
- **GpuCollectStatus**: GPU별 수집 상태 — 상태(healthy/failed/no-data)·마지막 수집·수집 지표 수(수집/전체)·지표별 수집 여부 목록.
- **PcieReplayStat**: GPU별 누적값·최근 1시간·최근 24시간 증가 + 추이 시계열.
- **ClocksEventStatus**: 이벤트 종류 9종 × GPU 활성 여부 + GPU별 발생 이유·안내.
- **XidErrorEntry**: XID 번호·GPU·발생 상대 시각·재발 빈도·워크로드(Util/VRAM)·해석(후보 목록(제목·부제·원인 태그들) 또는 단일 해석(발생 이유·즉시 조치·원인 조사·정밀 진단 안내)).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 트리에서 가상머신 계열 4개 대상(그룹·vm 01·GPU 그룹·GPU 01/02)을 선택하면 각각 정의된 개요 화면이 표시된다(008에서 빈 상태였던 4종 전부).
- **SC-002**: 상태 요약 카드 4종 각각에서 클릭 한 번으로 대응 사이드패널이 열리고, X 한 번으로 닫힌다.
- **SC-003**: Figma에 정의된 확장 화면 4종·패널 변형 7종·카드 상태 5종이 렌더 화면과 시각적으로 일치한다(레이아웃·칩·상태 색 기준).
- **SC-004**: 수집 상태 3종(Healthy/Failed/NO DATA)과 XID 해석 2변형(후보 다중/단일)이 fixture로 모두 확인 가능하다.
- **SC-005**: 데이터 변경·실시간 갱신으로 오인될 표시가 없고, 008 기존 화면의 동작이 회귀 없이 유지된다(lint·build 통과 포함).

## Clarifications

### Session 2026-09-01

- Q1: XID Errors 패널의 진입 트리거가 Figma에 연결되어 있지 않다(카드 4종 중 XID 카드 없음) → A: **ECC DBE Errors 카드 클릭으로 연다** — 카드 4종 중 유일하게 패널 대응이 없는 카드이고, 패널 4종 중 유일하게 카드 대응이 없는 패널이므로 소거법으로 대응시킨다(수집 상태·PCIe·Clocks는 제목이 1:1 일치). **[사용자 확정 2026-09-02]** 디자인 변경 시 이 배선만 수정.
- Q2: 가상머신 그룹 화면(10:47114)의 섹션 제목이 "노드 Top 5"·"노드 목록"으로 표기 → A: 컴포넌트 재사용 잔재(오기)로 판단 — 상태 카드가 "가상머신 수"이고 트리 선택이 가상머신 그룹이므로 "가상머신 Top 5"·"가상머신 목록"으로 표시하고 데이터도 vm fixture를 사용한다.
- Q3: 개별 가상머신 화면(10:46612)의 정보 섹션 제목이 "노드 정보" → A: 필드 구성(가상 시스템명·프로젝트·이미지·카탈로그 등)이 가상머신 속성이므로 "가상머신 정보"로 교정해 표시한다(008의 "File system 정보"→"GPU 정보" 교정 선례). "노드명" 필드는 그대로 유지한다.
- Q: GPU 인스턴스 화면에서 PCIe·XID 패널을 열면 해당 GPU로 데이터를 좁히는가? → A: 좁힌다 — 레이아웃은 카테고리형 그대로 두고 데이터 스코프만 해당 GPU 1개로 필터한다(PCIe 매트릭스 1열·XID 목록 해당 GPU 이력만). 수집 상태·Clocks의 단일 변형 패턴과 일관. **[사용자 확정 2026-09-02]**

## Assumptions

- **008 기반 확장**: 노드 계열 화면·트리·알람·라우트는 008 그대로 재사용하며 이 기능은 defined 전환·카드 인터랙션·패널 추가만 한다. 기존 화면의 회귀 없음이 완료 조건(SC-005).
- **패널 하단 버튼**: 전 패널에서 Figma hidden — 렌더하지 않는다.
- **패널 상호 배타**: 한 번에 패널 하나만 열린다(다른 카드 클릭 시 교체). 트리 선택 변경 시 닫는다. 열림 상태는 URL 미반영(008 Clarifications 승계).
- **"중지" 상태 카드**: 가이드(10:83962)에 상태 변형만 정의 — 클릭 시 동작 차단 근거가 없어 동일하게 패널을 연다.
- **XID 빈 상태**: 발생 0건이면 요약 표만 표시(Accordion 없음) — Figma 미정의, 합리 기본값.
- **placeholder 문구**: Figma의 "…텍스트가 들어갑니다"류는 fixture 예시 문장으로 대체(새 진단 규칙 창작 금지 — FR-018).
- **모니터링 탭**: vm 계열 전부 콘텐츠 미정의 — 빈 상태(FR-008). 노드 CPU 모니터링(008)은 기구현 유지.
- **vm 그룹 화면의 Top 5·목록**: 008 노드 그룹의 구성(지표 탭 3종·7컬럼)과 동일 구조로 vm 데이터를 표시한다(Figma 10:47114가 동일 컴포넌트 구성을 보여줌).
- **기존 시스템 재사용**: AppLayout·Header·Navigation·라우트(`/observability/resource-explorer`) 무변경.
