# component: AppShell
platform: nextjs
purpose: 사이드바 + 헤더 + 콘텐츠 3영역 레이아웃을 만든다. 모든 화면이 이 안에 들어간다. 화면 고유 요소는 children 으로만 들어온다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| children | ReactNode | O | — | main 영역에 렌더할 화면 내용 |
| title | string | O | — | TopBar 에 넘길 페이지 제목 |
| breadcrumb | { label: string; href?: string }[] | X | [] | TopBar 상단 경로. 비어 있으면 렌더하지 않는다 |
| headerActions | ReactNode | X | undefined | TopBar 우측에 ThemeToggle 앞으로 끼워 넣을 액션 |
| maxWidth | 960 \| 1440 | X | 1440 | main 콘텐츠 최대 폭. activity/settings 는 960 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | >=1280 | 사이드바 고정(폭 240) + main. bg=--color-bg-canvas, 사이드바 bg=--color-bg-sidebar |
| rail | 1024~1279 | 사이드바가 아이콘 전용 레일(폭 64). 라벨 숨김, tooltip 으로 대체 |
| drawer-closed | <1024 | 사이드바 DOM 에서 제거하지 않고 `hidden` 처리. TopBar 에 햄버거 버튼 노출 (AC-013) |
| drawer-open | <1024 에서 햄버거 클릭 | 사이드바가 좌측에서 슬라이드 인(폭 280) + 배경 스크림 rgba(16,24,40,0.48). body 스크롤 잠금, 포커스 트랩 |
| hover | 해당 없음 | 셸 자체는 호버 상태를 갖지 않는다. 호버는 SideNav·TopBar 가 갖는다 |
| focus-visible | skip-link 로 진입 | skip-link 가 좌상단에 나타난다. outline 2 + offset 2, color=--color-focus-ring |
| disabled | 없음 | 레이아웃 컴포넌트라 비활성 개념이 없다 |
| loading | 없음 | 셸은 로딩되지 않는다. 로딩은 children 영역이 갖는다. 셸은 어떤 상태에서도 유지된다 |
| error | 없음 | 셸은 에러 상태를 갖지 않는다. 에러는 children 영역이 ErrorPanel 로 표시한다 |

## a11y
- a11y:label — 사이드바 `aria-label="주요 메뉴"`, main `aria-label` 없음(제목이 h1 로 존재). 햄버거 버튼 `aria-label="메뉴 열기"` / 열린 상태 "메뉴 닫기", `aria-expanded` 동기화
- a11y:focus — skip-link("본문으로 건너뛰기")가 문서 첫 포커스 대상이며 `#main` 으로 이동한다. drawer-open 에서 포커스를 사이드바 안에 가두고 Esc 로 닫으면 햄버거 버튼으로 포커스를 되돌린다. 라우트 전환 후 포커스는 main 의 h1 으로 이동한다
- a11y:contrast — 셸이 칠하는 면은 --color-bg-canvas / --color-bg-sidebar / --color-bg-surface 세 개다. 그 위의 본문 텍스트 쌍은 tokens.md `## 대비 검증` 에서 4.5:1 이상으로 실측했다. 스크림은 텍스트를 얹지 않으므로 대비 대상이 아니다
- a11y:target — 햄버거 버튼 40x40, 인접 요소와 8px 이상 간격. 최소 기준 24x24 를 넘는다
- a11y:role — `<div>` 컨테이너 + `<nav>`(사이드바) + `<header role="banner">` + `<main id="main">`. 랜드마크는 문서당 하나씩만 둔다

## responsive
- nextjs: <640 — main padding=--space-4, drawer 폭 280
- nextjs: 640~1023 — main padding=--space-6, 사이드바 drawer 모드 (AC-013)
- nextjs: 1024~1279 — 사이드바 레일 64 고정, main padding=--space-8
- nextjs: >=1280 — 사이드바 240 고정, main padding=--space-8, main max-width 는 `maxWidth` prop

## platform-diff
- nextjs: `prefers-color-scheme` + ThemeToggle 의 `data-theme` 를 `<html>` 에 반영한다. `rn` 대상 없음 — 이 프로젝트는 `stack: nextjs` 단일이다
