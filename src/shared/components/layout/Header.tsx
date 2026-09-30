import type { ReactNode } from 'react'
import appIcon from '../../assets/icons/gnb-app.svg'
import logoutIcon from '../../assets/icons/gnb-logout.svg'
import profileIcon from '../../assets/icons/gnb-profile.svg'
import logo from '../../assets/icons/logo.svg'

/**
 * 공통 Header (GNB).
 *
 * Figma: PuiZBVgfA7nUCKunjFessY 9:11828
 * 치수 근거: specs/002-layout-redesign/research.md R-001
 *
 * Fragment를 반환한다 — 좌·중·우 세 블록이 `MainHeader`의 직계 flex 자식이
 * 되어야 `justify-content: space-between`이 Figma의 3분할 배치를 만든다.
 * 래퍼로 감싸면 세 블록이 한 덩어리가 되어 배치가 무너진다.
 *
 * 표시 전용이다. 클릭 이후 열리는 패널·드롭다운·이동 대상이 참조 노드에
 * 정의되어 있지 않아 이번 범위에 포함하지 않는다(spec Assumptions).
 * 예외: 좌측 앱 버튼은 플랫폼 전환 UI를 연다(specs/002 FR-023, 증분
 * 2026-09-30, Figma 593:79754). shared는 features를 import하지 않으므로
 * 전환 컴포넌트는 `platformSwitcher` 슬롯으로 app 계층이 주입한다 — 슬롯이
 * 비어 있으면 동작 없는 앱 버튼을 그대로 렌더한다.
 *
 * 디자인 시스템 사용 (Constitution I, plan.md 매핑표):
 * - 검색창 → `SearchInput` (research R-006)
 * - 버전 뱃지 → `Badge` (research R-007)
 * - 아이콘 버튼·로고 → 직접 구현. 근거는 ACTION_ICONS 주석 참조.
 */

/**
 * Figma 액션 아이콘 순서: 설정 → 알림 → 로그아웃 → 더보기.
 *
 * 직접 구현 근거 (research R-008, FR-017):
 * `IconButtonProps.icon`은 54개 고정 문자열 union이며 Figma가 요구하는
 * `app`(앱 그리드)·`alarm`(종)·`logout`·`more`(⋯)·프로필 글리프가 없다.
 * 커스텀 SVG를 넘길 prop도 없고 `className`·`style`은 타입에서 제외된다.
 * `Icon` 컴포넌트도 `prev|next|prevWhite|nextWhite` 4종뿐이라 대체 불가다.
 * 이름이 존재하는 `fold`·`setting`도 글리프 일치를 확인할 수단이 없어
 * 이름만 보고 대체하지 않는다.
 */
const ACTION_ICONS = [
  // { src: settingIcon, label: '설정' },
  // { src: alarmIcon, label: '알림' },
  { src: logoutIcon, label: '로그아웃' },
  // { src: moreIcon, label: '더보기' },
] as const

interface HeaderProps {
  /** 로그아웃 아이콘 클릭. shared 는 features 를 import 하지 않으므로 app 계층이 주입한다(specs/023 FR-013). */
  onLogout?: () => void
  /** 좌측 앱 버튼 자리에 렌더할 플랫폼 전환 컴포넌트(specs/002 FR-023). 미주입 시 동작 없는 앱 버튼. */
  platformSwitcher?: ReactNode
}

export default function Header({ onLogout, platformSwitcher }: HeaderProps) {
  /** 검색창 입력값. 이 컴포넌트 밖에서 쓰이지 않는 지역 상태다. */
  // const [keyword, setKeyword] = useState('')

  return (
    <>
      {/* 좌측: 접기 토글 + 앱 그리드 + 로고 + 버전 뱃지 */}
      <div className="flex shrink-0 items-center gap-[12px]">
        <div className="flex items-center">
          {/*
            onClick을 붙이지 않는다. 두 Figma 노드 어디에도 접힌 LNB 디자인이
            없어 FR-021의 「정의 없음」 분기가 적용되며, 이에 따라 SC-008은
            조건 미충족으로 N/A다(research R-012-5).
          */}

          {/* <button
            type="button"
            aria-label="Navigation 접기"
            className="flex size-[32px] items-center justify-center pl-px"
          >
            <img src={foldIcon} alt="" aria-hidden className="size-[16px]" />
          </button> */}
          {platformSwitcher ?? (
            <button
              type="button"
              aria-label="앱"
              className="flex size-[32px] items-center justify-center"
            >
              <img src={appIcon} alt="" aria-hidden className="size-[32px]" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-[12px]">
          {/* 로고는 이미지 자산이다 — 대응하는 디자인 시스템 컴포넌트 개념이 없다. */}
          <img src={logo} alt="AIMS Cloud" className="h-[18px] w-[123px]" />
          {/*
            `color`를 명시 전달한다. MCP 문서의 color 행은 타입 문자열이 잘려
            있고 기본값을 'warning'으로 싣고 있어 신뢰할 수 없다. 설치본
            `BadgeProps`의 7값 union을 기준으로 한다(research R-007, R-013-2).
          */}
          {/* <Badge color="important">2.3.7</Badge> */}
        </div>
      </div>

      {/*
        메뉴 검색창.

        size="medium"은 32px로 Figma와 일치하고, 폭 220px은 customSize로 준다
        (MCP `SRH-LAYOUT-SIZE`, `SRH-LAYOUT-CUSTOM-SIZE`).

        onSearch는 연결하지 않는다 — 입력만 가능하고 필터링·결과 목록·결과
        선택 이동은 이번 범위 밖이다(spec Assumptions).

        `className`이 타입에서 제외되어 있어 다크 GNB용 배경·radius 100px를
        컴포넌트에 강제할 수 없다. 덮어쓰지 않고 기본 표현을 쓴다
        (Constitution I: 디자인 시스템 컴포넌트를 Tailwind로 재현하지 않는다).
      */}
      {/* <div className="shrink-0">
        <SearchInput
          placeholder="Search"
          size="medium"
          customSize={{ width: 220 }}
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
      </div> */}

      {/* 우측: 액션 아이콘 4개 + 프로필 */}
      <div className="flex w-[288px] shrink-0 items-center justify-end gap-[12px]">
        <div className="flex items-center gap-[2px]">
          {ACTION_ICONS.map((icon) => (
            <button
              key={icon.label}
              type="button"
              aria-label={icon.label}
              className="flex size-[32px] items-center justify-center cursor-pointer"
              onClick={icon.label === '로그아웃' ? onLogout : undefined}
            >
              <img src={icon.src} alt="" aria-hidden className="size-[32px]" />
            </button>
          ))}
        </div>
        {/*
          프로필. Figma에 클릭 동작이 정의되어 있지 않아 버튼이 아니라
          표시 요소로 둔다. 대응 컴포넌트 부재 근거는 ACTION_ICONS와 동일하다.
        */}
        <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[14px] bg-neutral-500">
          <img src={profileIcon} alt="프로필" className="h-[14.5px] w-[12px]" />
        </span>
      </div>
    </>
  )
}
