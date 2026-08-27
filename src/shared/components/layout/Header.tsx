import { Badge, SearchInput } from 'innogrid-ui'
import { useState } from 'react'
import alarmIcon from '../../assets/icons/gnb-alarm.svg'
import appIcon from '../../assets/icons/gnb-app.svg'
import foldIcon from '../../assets/icons/gnb-fold.svg'
import logoutIcon from '../../assets/icons/gnb-logout.svg'
import moreIcon from '../../assets/icons/gnb-more.svg'
import profileIcon from '../../assets/icons/gnb-profile.svg'
import settingIcon from '../../assets/icons/gnb-setting.svg'
import logo from '../../assets/icons/logo.svg'

/**
 * 공통 Header (GNB).
 *
 * Figma: 4766-58566 (`Property 1=tabcloudit, theme=off`)
 * 치수 근거: specs/001-common-layout/research.md R-003
 *
 * 표시 전용이다. 클릭 이후 열리는 패널·드롭다운·이동 대상은 참조 노드에
 * 정의되어 있지 않아 이번 범위에 포함하지 않는다(FR-011).
 * 접기 토글도 아이콘만 표시하며 동작하지 않는다(FR-015).
 *
 * 디자인 시스템 사용 (Constitution Principle I, plan.md 매핑표):
 * - 검색창 → `SearchInput`
 * - 버전 뱃지 → `Badge`
 * - 아이콘 버튼 → 직접 구현. `IconButtonProps.icon`이 31개 고정 union이고
 *   Figma가 요구하는 글리프가 없으며 커스텀 SVG를 넘길 Prop도 없다(R-009).
 * - 로고·프로필 → 대응 컴포넌트 없음
 *
 * 두 innogrid-ui 컴포넌트는 라이트 테마 기준이라 다크 GNB의 Figma 색·radius와
 * 다르게 보인다. 사용자 결정(2026-08-27)에 따라 스타일을 덮어쓰지 않고
 * 컴포넌트 기본 표현을 그대로 쓴다. 상세는 research.md R-014.
 */

/** Figma 액션 아이콘 순서: 설정 → 알림 → 로그아웃 → 더보기 */
const ACTION_ICONS = [
  { src: settingIcon, label: '설정' },
  { src: alarmIcon, label: '알림' },
  { src: logoutIcon, label: '로그아웃' },
  { src: moreIcon, label: '더보기' },
]

export default function Header() {
  /** 검색창 입력값. 이 컴포넌트 밖에서 쓰이지 않는 지역 상태다. */
  const [keyword, setKeyword] = useState('')

  return (
    <header className="flex h-[60px] shrink-0 items-center justify-between bg-neutral-800 pl-[14px] pr-[16px]">
      {/* 좌측: 접기 토글 + 앱 그리드 + 로고 + 버전 */}
      <div className="flex shrink-0 items-center gap-[12px]">
        <div className="flex items-center">
          {/*
            onClick을 붙이지 않는다 — 접힘 동작은 이번 범위 밖이고(FR-015),
            Figma에 disabled 상태 정의가 없어 비활성 처리도 하지 않는다.
          */}
          <button
            type="button"
            aria-label="Navigation 접기"
            className="flex size-[32px] items-center justify-center pl-px"
          >
            <img src={foldIcon} alt="" aria-hidden className="size-[16px]" />
          </button>
          <button type="button" aria-label="앱" className="flex size-[32px] items-center justify-center">
            <img src={appIcon} alt="" aria-hidden className="size-[32px]" />
          </button>
        </div>
        <div className="flex items-center gap-[12px]">
          <img src={logo} alt="TabCLOUDit" className="h-[22px] w-[157px]" />
          <Badge variant="outline" color="neutral" size="medium">
            2.3.7
          </Badge>
        </div>
      </div>

      {/*
        메뉴 검색창.

        size는 프리셋 문자열을 쓴다. 설치본 구현에서 size에 객체를 넘기면
        그 값이 내부 <input>에만 style로 적용되고 바깥 wrapper는
        data-size="[object Object]"가 되어 크기 CSS가 하나도 매칭되지 않는다.
        `m-medium`은 240×32로 Figma의 220×32와 높이가 일치한다(폭 +20px).

        MCP 문서 기준 value·onChange는 controlled 패턴이 권장이라 지역 상태를
        둔다. onSearch는 연결하지 않는다 — 입력만 가능하고 필터링·결과 목록·
        결과 선택 이동은 이번 범위 밖이다(FR-011).
      */}
      <div className="shrink-0">
        <SearchInput
          size="m-medium"
          placeholder="Search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
      </div>

      {/* 우측: 액션 아이콘 4개 + 프로필 */}
      <div className="flex w-[288px] shrink-0 items-center justify-end gap-[12px]">
        <div className="flex items-center gap-[2px]">
          {ACTION_ICONS.map((icon) => (
            <button
              key={icon.label}
              type="button"
              aria-label={icon.label}
              className="flex size-[32px] items-center justify-center"
            >
              <img src={icon.src} alt="" aria-hidden className="size-[32px]" />
            </button>
          ))}
        </div>
        <span className="flex size-[36px] shrink-0 flex-col items-center justify-center rounded-[14px] bg-neutral-500">
          <img src={profileIcon} alt="프로필" className="h-[14.5px] w-[12px]" />
        </span>
      </div>
    </header>
  )
}
