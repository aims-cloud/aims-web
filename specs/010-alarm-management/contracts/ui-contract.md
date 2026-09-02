# UI Contract: 관측 알람 관리

화면·컴포넌트 단위의 동작 계약. Figma 노드가 시각 기준, innogrid-ui MCP가 컴포넌트 기준이다(plan 매핑표). API 계약이 아니다.

## C-1. AlarmPage (`/observability/alarm`)

- 라우트 handle: breadcrumb `['CMP','관측','알람']`, title `'알람'`. AppLayout 슬롯 렌더(기존 패턴).
- Tabs(large) `발생 이력 | 정책` — 페이지 내 상태, URL 불변(Clarification C).

### C-1a. AlarmHistoryPanel (US1, Figma 10:22537)

- 필터 행: Select(label '알람 레벨') · Select(label '역할') · Select(label '배포영역') · Select(label '기간') · DateField(isRange,'date') │ Select(검색대상 100px)+SearchInput │ 우측 Excel 버튼(시각만)·IconButton refresh.
- 필터·검색은 페이지 수준 사전 필터(listFilters) — 모든 조건 AND. refresh = 필터 초기화(toolbarKey 재마운트, 005 선례).
- AlarmHistoryTable: `Table useExpand`, 컬럼 = R-01a의 11개. 정렬: 발생 일시~정책명(알림 전송 이력·알람 확인 제외).
  - 알림 전송 이력 셀: 파랑 숫자 버튼 → `row.toggleExpanded()`. `getRowCanExpand = transmissions.length > 0`.
  - renderSubComponent → TransmissionSubTable: 대상(이름+RecipientTypeChip) / 전송 결과(TransmissionResultChip[]) / 메시지(채널별 tertiary Button → MessageDetailModal).
  - 알람 확인 셀: `ack.status==='unacked'` → secondary Button '미확인' → AlarmAckModal. `'acked'` → tertiary Button '확인' → AlarmAckHistoryModal (R-05).
  - 빈 상태: Table 내장 emptyMessage/emptySearchMessage (US9).

### C-1b. AlarmPolicyPanel (US3·US4, Figma 10:31004)

- AlarmPolicyToolbar: 생성(primary, 항상 활성) · 편집·복제·삭제(secondary, **정확히 1건 선택 시 활성** — R 합리 기본) │ 역할·배포영역 Select │ 검색대상 Select+SearchInput │ refresh.
- AlarmPolicyTable: useTableSelection 다중(체크박스 컬럼), 전 컬럼 정렬, 레벨 칩 = AlarmLevelBadge.
- 행 1건 선택 시 PolicyBottomPanel 표시: 탭_small `상세 | 대상 자원 | 전송 대상 | 발생 이력` + '상세 보기' tertiary → `navigate(policy/:id)`.
  - 상세: KeyValueTable 6행(R-01c). 대상 자원: PolicyTargetTable. 전송 대상: PolicyRecipientTable. 발생 이력: AlarmHistoryTable 재사용(policyName 사전 필터 + 축소 필터 행, R-01d).
- 생성 → `policy/create`, 편집 → `policy/:id/edit`, 복제 → `policy/:id/clone`, 삭제 → PolicyDeleteDialog(AlertDialog) — 확정 시 닫힘·선택 해제만(R-06).

## C-2. Modal 계약 (US2)

| Modal | 크기 | 열림 조건 | 닫힘 |
|-------|------|-----------|------|
| AlarmAckModal | 480 | 미확인 버튼 | X·취소·확인(입력 시 활성). 확인 = 닫힘만 |
| AlarmAckHistoryModal | 720 | 확인 버튼(acked) | X |
| MessageDetailModal | 720 | 확장 행 이메일/SMS 버튼 | X. 변형은 MessageDetailViewModel(orgSummary null 여부·channel)로 분기. 실패 수신자 = 칩 옆 TooltipIcon(failReason) |

## C-3. AlarmPolicyDetailPage (`policy/:policyId`, Figma 10:35625)

- handle: breadcrumb `['CMP','관측','알람']` + title `'알람 정책 상세'`.
- 카드 1 '상세 정보': 헤더 44px + KeyValueTable 6행.
- 카드 2 '알람 정책 상세': 탭_small `대상 자원 | 전송 대상 | 발생 이력` + 탭별 필터(Select+SearchInput)+refresh + Table(내장 페이징).
- 존재하지 않는 policyId → 목록으로 안내(기존 상세 페이지 패턴 준용).

## C-4. AlarmPolicyWizardPage (US4~US8)

- handle: breadcrumb `['CMP','관측','알람','생성'|'편집'|'복제']`, title `'알람 정책 생성'|'…편집'|'…복제'` (R-04).
- 레이아웃: 좌 Stepper(steps 4, step=현재) │ 콘텐츠 │ 하단 바: 취소(secondary) | 이전(tertiary, step 0 disabled) 다음/생성(primary).
- 다음: 현재 단계 필수 충족 시 step+1, 미충족 시 진행 차단 + 필드 오류 표시(FR-022). 이전: 무조건 step-1, 입력 유지(FR-021).
- 생성(4단계) / 취소: `/observability/alarm` navigate — fixture 불변(R-06).

### 단계 계약

| 단계 | 컴포넌트 | 필수 |
|------|----------|------|
| 1 대상 선택 | 알람 종류 카드(메트릭만 선택 가능·로그 2장 비활성 시각 포함), Input 정책명, Select 역할·배포영역·대상 자원 유형, RadioGroupButton 대상 범위, (개별)Select isMulti 대상 자원, Textarea 설명 | name·role·deployZone·resourceType·(개별)targetIds |
| 2 조건 설정 | Select 유형·메트릭, 미리보기 카드(미선택=빈 상태 문구/선택=제목+기간 Select+LineChart), Select 임계값·연산자, RadioGroupButton(vertical) 알람 레벨 | metricType·metric·threshold·operator |
| 3 전송 설정 | RecipientSelector(조직 트리+멤버 체크+추가/제거+선택 테이블), Checkbox Email·SMS | 채널 ≥1 (수신자는 Figma 필수 표기 없음 — 강제하지 않음) |
| 4 요약 | SectionTitle 3개 + KeyValueTable + 조건 지속 시간 '즉시' 고정 + PolicyRecipientTable | — |

## C-5. router.tsx 변경 계약

- pageElements/pageHandles에 `/observability/alarm` 추가.
- children에 상세·create·edit·clone 4개 라우트 추가(005 R-9 방식). 그 외 라우터·AppLayout·Navigation 무수정.
