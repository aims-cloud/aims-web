# Implementation Plan: 공통 Mutation 결과 토스트

**Branch**: `025-common-mutation-toast` | **Date**: 2026-09-09 | **Spec**: [spec.md](./spec.md)

## Summary

TanStack Query `MutationCache` 전역 `onSuccess`/`onError`에서 `mutation.meta.toast`를 읽어 innogrid-ui 토스트를 연다. React 트리 밖에서 토스트를 열기 위해 `ToastBridge`가 `useToast().open`을 모듈 레지스트리에 등록한다. 각 feature는 meta만 선언한다.

## Technical Context

- React 19 + TanStack Query v5(`Register.mutationMeta` 확장), innogrid-ui `ToastProvider`/`useToast`(MCP Toast 문서 확인), 023 `ApiError`.
- 신규 패키지 없음. 신규 Provider는 innogrid-ui 것 1개(`ToastProvider`)만.

## Constitution Check

| 원칙 | 판정 |
|---|---|
| I Design System First | Toast는 innogrid-ui `ToastProvider`/`useToast` 사용(MCP 확인). 직접 구현 없음 ✅ |
| II Spec-Driven | 오류 응답 형태는 023 실측(envelope message)만 사용, 4xx/5xx 노출 기준 명시 ✅ |
| III Reuse | 기존 `ApiError`·`isAbortError`·`StaleSessionError`·queryClient 확장. 라이브러리 추가 없음 ✅ |
| IV Type Safety | `Register` 확장으로 meta 타입 검사, `unknown` 기반 오류 분류 ✅ |
| V Minimal Scope | 변경 mutation 11개 + 중복 inline 알림 제거만. 조회 오류 토스트화·optimistic 제외 ✅ |

## Project Structure

```text
src/shared/notification/
├── mutationToast.ts   # 타입·문구·오류 분류·createMutationCache
├── toastOpener.ts     # registerToastOpener / showToast (React 밖 연결점)
└── ToastBridge.tsx    # ToastProvider 내부에서 opener 등록
src/app/queryClient.ts # mutationCache 주입
src/app/providers.tsx  # <ToastProvider><ToastBridge/>…</ToastProvider>
```

의존 방향: shared/notification → shared/api(ApiError)만. features → shared/notification(meta 선언). app → shared.

## Design Decisions

| 결정 | 근거 | 대안 |
|---|---|---|
| MutationCache 전역 콜백 | 재시도 종료 후 최종 1회, mutation onSuccess(invalidate)보다 먼저 실행 → 재조회 대기 없음, feature 코드 중복 없음 | 각 훅 onSuccess/onError에서 useToast — 중복·누락 위험 |
| opt-in meta | HTTP method 일괄 토스트 금지(로그인·갱신·조회 POST 구분) | client interceptor — 업무/비업무 구분 불가 |
| 모듈 레지스트리(ToastBridge) | MutationCache는 React 밖. Provider는 라우터보다 상위라 모달·이동에 무관 | Context를 QueryClient 생성 시 주입 불가 |
| 4xx message 노출, 5xx 기본 문구 | 023 실측 4xx message는 사용자 문구. 5xx는 내부 예외 가능 | 모두 기본 문구 — 중복 그룹명 등 사용자 원인 안내 불가 |
| inline 실패 문구 제거 | 동일 목적 알림 중복 방지(요구 6) | 둘 다 유지 — 중복 |
| AlertDialog `return false` | 확인 즉시 닫히면 실패 시 유지 불가·pending 문구 미표시 | 자체 열림 상태 관리 |

## Phase 0/1 산출물

- `contracts/mutation-toast-contract.md` — 타입·사용 예·예외 처리
- `quickstart.md` — 검증 시나리오·실행 기록
