# Implementation Plan: 물리 자산 UI

**Branch**: `develop` | **Date**: 2026-09-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/020-physical-assets/spec.md`

## Summary

자산 관리 > 물리 자산 화면(`/asset/physical`)을 구현한다. 목록은 확장 전용 첫 컬럼(설치 ExpandCellButton — stopPropagation 내장으로 선택과 분리) + 데이터 11컬럼, 단일 펼침(onClick 훅에서 이전 확장 행 접기), 하위 자산은 columns를 공유하는 중첩 innogrid Table(renderSubComponent — nested host로 클릭 버블 차단)로 표시한다. 행 클릭 단일 선택 + 편집/삭제(자식 있으면 info 다이얼로그 차단), '동작'은 disabled Button seam. 생성/편집은 PhysicalAssetFormModal(720px, 본문 스크롤 내장) 10개 섹션 폼 — 상위자산 2줄 custom option(formatOptionLabel 첫 사용), IP/비고 동적 행(clientId + plus/minus), 검증·mapper·순환 검사는 model 순수 함수로 분리한다. 데이터는 mutable fixture repository(list/create/update/remove + subscribe).

## Technical Context

**Language/Version**: TypeScript 5.x + React 19

**Primary Dependencies**: @innogrid/ui@0.0.54(Table·ExpandCellButton·useTableSort/Pagination/Selection·Select(formatOptionLabel)·SearchInput·IconButton·Button·Modal·Input·NumberField·DateField·AlertDialog), react-router, Tailwind CSS 4 — 신규 패키지 없음

**Storage**: mutable fixture repository(모듈 상태 + useSyncExternalStore — 015/017 선례)

**Testing**: 브라우저 수동 검증(quickstart.md) + `npm run build` + `npm run lint`

**Target Platform**: 데스크톱 웹(1920px 기준)

**Project Type**: React SPA 프론트엔드(features/pages 구조)

**Constraints**: API·fetch/axios·서버 URL·인증 헤더 금지(FR-018), Math.random 금지(clientId·자산 id는 카운터), Excel no-op seam·라이브러리 금지, 서버 IP 중복 확인 미수행, required 표시 추가 금지(FR-013), 임의 동작 메뉴 금지(FR-011), Figma 코드 복사 금지

**Scale/Scope**: 화면 1개 + 모달 1개(mode 2종), 라우트 1개(router 2줄), feature 신규 파일 ~17개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 전 UI가 설치 d.ts·dist 검증 innogrid 컴포넌트(research R-2 — ExpandCellButton·formatOptionLabel 첫 사용 포함). 직접 구현은 SectionTitle·FieldLabel 로컬 헬퍼(기존 4개 모달의 확립된 복제 관례)와 IP/비고 행 레이아웃(대응 컴포넌트 부재)뿐. |
| II. Spec-Driven | PASS(충돌 1건 명시) | 클럭(GHz)·메모리(GB): Figma 스테퍼 시각 vs 스펙 명시 Select — 스펙 우선 채택, R-1c 기록·보고 명시. 기타 더미 판정 4건 기록. |
| III. Reuse | PASS | 008 확장·014/015 모달 폼·015 유지 wrapper·mutable repo·router 1줄·SectionTitle/FieldLabel 관례 재사용. |
| IV. Type Safety | PASS | 10개 타입(데이터 모델) 명시, formatOptionLabel 제네릭 활용. |
| V. Minimal Scope | PASS | 동작 메뉴·연쇄 삭제·IP 중복 확인·영속화 미구현(명시 seam/제외). |

**Post-Design Re-check**: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/020-physical-assets/
├── spec.md
├── plan.md              # 이 파일
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── physical-asset-repository.md
│   └── ui-contract.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                    # [수정] pageElements/pageHandles 각 1줄
├── pages/
│   └── PhysicalAssetPage.tsx                         # [신규] 검색·선택·모달·삭제 상태 조합
└── features/physical-assets/
    ├── types/physicalAsset.ts                        # [신규] 데이터 모델 10종
    ├── repository/
    │   ├── physicalAssetRepository.ts                # [신규] interface(list/create/update/remove/subscribe)
    │   └── fixturePhysicalAssetRepository.ts         # [신규] mutable fixture(top 6+·하위 다수, 결정적 id)
    ├── model/
    │   ├── physicalAssetColumns.ts                   # [신규] 데이터 11컬럼 ColDef — 본표·하위 표 공유
    │   ├── physicalAssetFilters.ts                   # [신규] SearchField·filterAssetTree(부모/자식 매칭 순수 함수)·childrenById
    │   ├── physicalAssetValidation.ts                # [신규] 숫자·날짜·IP 쌍·descendantIds(순환) 순수 함수
    │   └── physicalAssetFormMapper.ts                # [신규] asset↔draft 변환·빈 반복 행 제거(submit)
    └── components/
        ├── PhysicalAssetToolbar.tsx                  # [신규] 버튼 4종('동작 ▾' disabled seam)+검색 대상 Select+검색+Excel/새로고침
        ├── PhysicalAssetTable.tsx                    # [신규] ExpandCellButton 컬럼+11컬럼, 단일 펼침·단일 선택, renderSubComponent
        ├── PhysicalAssetSubTable.tsx                 # [신규] 중첩 Table(columns 공유, 확장·페이지네이션 없음)
        ├── PhysicalAssetFormModal.tsx                # [신규] 720px 모달 — 10개 섹션, mode 분기, buttonDisabled=형식 오류
        ├── PhysicalAssetFormSection.tsx              # [신규] SectionTitle(bullet)+2열 그리드 래퍼
        ├── ParentAssetSelect.tsx                     # [신규] formatOptionLabel 2줄 옵션 + 후보 제외
        ├── IpAddressFields.tsx                       # [신규] IP 동적 행(clientId·plus/minus·쌍 오류)
        └── RemarkFields.tsx                          # [신규] 비고 동적 행(동일 패턴)
```

**Structure Decision**: 기능 중심 구조(사용자 지정 구성 그대로). columns·필터·검증·mapper는 model 순수 함수로 분리, 페이지는 상태 조합만 담당한다.

## Complexity Tracking

위반 없음 — SectionTitle·FieldLabel 로컬 헬퍼는 기존 4개 모달에서 확립된 복제 관례(cross-feature import 금지 규칙 준수)이고, IP/비고 행 레이아웃은 디자인 시스템 부재 판정(대응 컴포넌트 없음 — Input/IconButton 조합).
