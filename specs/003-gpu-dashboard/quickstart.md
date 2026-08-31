# Quickstart: GPU 대시보드 검증 가이드

**Spec**: [spec.md](./spec.md) | **Data model**: [data-model.md](./data-model.md)

## 사전 준비

```bash
npm install        # echarts 의존성 추가 후 최초 1회
npm run dev        # Vite dev 서버
```

브라우저에서 `http://localhost:5173/dashboard/gpu` 접속, 또는 좌측 Navigation
"대시보드 > GPU 대시보드" 클릭으로 진입 (SC-001: 2클릭 이내).

## 정적 게이트 (구현 후 매번)

```bash
npm run lint       # ESLint
npm run build      # tsc -b + vite build (typecheck 포함 — 별도 typecheck 스크립트 없음)
```

## 시각 검증 (Figma 대조)

기준 화면: Figma `PuiZBVgfA7nUCKunjFessY`의 3개 노드. 브라우저 창을 1920px 폭으로 두고
각 상태를 만든 뒤 Figma MCP `get_screenshot`(만료된 경우 재호출)과 나란히 대조한다.
Claude in Chrome(브라우저 자동화)로 스크린샷을 떠서 비교하는 방식을 권장한다.

| 기준 노드 | 재현 방법 | 확인 항목 |
|---|---|---|
| `1:14127` | 기본 진입 + 유형 드롭다운 열기 + 분포 포인트 hover | 레이아웃 계층(브레드크럼→타이틀→필터→카드5→차트2→Top5 6), 카드 치수 비례, 체크박스 메뉴(전체 유형+separator), 분포 툴팁 구성 |
| `1:19119` | 임의 Top5 카드에서 그래프 아이콘 클릭 + 차트 hover | 라인 차트 축(0~100)·시간축, 하단 범례 5개, 범례형 툴팁(색 원+라벨+우측 값) |
| `1:20450` | 요약 카드 1~3의 설정 아이콘 클릭 | 팝업 배치(카드 하단 앵커), 슬라이더+값 표시+규칙 문구, 고활용 팝업만 슬라이더 2개, 취소/적용 버튼 |

토큰 확인: 카드 border `#DEDEDE`, 미수집 행 bg `#F9F9F9`, 선택 수 강조 `#0066FF`,
primary 버튼 `#268EFF` — 하드코딩이 아닌 토큰 클래스 사용 여부를 코드에서 함께 확인.

## 상호작용 검증 체크리스트 (spec 수용 시나리오 대응)

US1 — 진입/표시:
- [ ] Navigation "GPU 대시보드" 클릭 → `/dashboard/gpu` 이동, 메뉴 활성 표시
- [ ] breadcrumb "CMP > 대시보드 > GPU 대시보드" + 제목 표시
- [ ] 최초 진입(필터 미선택) 시 전체 범위 mock 데이터로 5카드·2차트·6카드 모두 채워짐 (FR-016)

US2 — Top5 보기 전환:
- [ ] 6장 카드 각각 리스트↔차트 전환 동작, 카드별 독립 상태
- [ ] GPU 할당 단위 카드 행에 유형 Badge 표시, vm 카드에는 없음
- [ ] 항목 5개 미만 시 "미수집" 행 패딩
- [ ] 차트 hover 시 범례형 툴팁

US3 — 필터:
- [ ] 각 드롭다운 열림/선택 반영, 다중 선택 시 "N 선택됨"(N 파랑)
- [ ] "전체 유형" 체크 → 전체 선택/해제, 일부 선택 시 indeterminate
- [ ] 필터 변경 → 요약·차트·Top5 데이터 갱신 (FR-015)
- [ ] URL Search Params에 조건 반영 → 새로고침 후 유지 (D-4)
- [ ] 전체 해제 → placeholder "선택해주세요." 복귀
- [ ] 새로고침 버튼 → 현재 조건 재로드 / 자동 갱신 토글 on↔off

US4 — 임계값:
- [ ] 카드 1~3 아이콘 → 해당 팝업 열림 (동시에 1개만)
- [ ] 슬라이더 조정 → 값 표시 갱신, 적용 → 카드 값·규칙 문구 재계산
- [ ] 취소/닫기 → 변경 폐기
- [ ] 카드 4·5(VRAM Utilization, Peak VRAM)에는 설정 아이콘 없음

US5 — 분포 툴팁:
- [ ] VM 포인트: 이름/GPU 구성/GPU Util/VRAM Util
- [ ] GPU 포인트: 이름(유형)/가상머신/GPU Util/VRAM Util

아키텍처 확인:
- [ ] 페이지·컴포넌트에서 `fixtures.ts` 직접 import 0건 (SC-006, `grep -r "fixtures" src/pages src/features/gpu-dashboard/components`)
- [ ] AppLayout·Header·Navigation·menuTree 파일 diff 없음 (router.tsx 최소 수정만)
- [ ] Figma asset URL(`figma.com/api/mcp/asset`) 코드 내 0건 — 커밋된 로컬 asset만 사용
```
