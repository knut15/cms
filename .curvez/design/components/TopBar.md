# component: TopBar
platform: nextjs
purpose: 상단 바. 페이지 제목(h1)·브레드크럼·테마 토글을 담는다. <1024 에서는 사이드바 햄버거도 여기에 있다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| title | string | O | — | 페이지 제목. `<h1>` 으로 렌더한다. 문서당 1개 |
| breadcrumb | { label: string; href?: string }[] | X | [] | 제목 위 한 줄. `href` 없는 마지막 항목은 링크가 아니다 |
| titleBadge | ReactNode | X | undefined | 제목 우측 뱃지 슬롯. app-detail 이 StatusBadge 를 넣는다 |
| actions | ReactNode | X | undefined | 우측 액션 슬롯. ThemeToggle 왼쪽에 놓인다 |
| onMenuClick | () => void | X | undefined | 햄버거 클릭. <1024 에서만 렌더된다. 없으면 햄버거를 그리지 않는다 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | — | height 56, bg=--color-bg-surface, border-bottom 1px --color-border-subtle, padding-inline=--space-6. title fg=--color-text-primary, size=--font-size-heading, weight=--font-weight-bold |
| scrolled | main 스크롤 top > 0 | border-bottom 유지 + box-shadow=--elevation-card. transition --motion-duration-fast |
| hover | 브레드크럼 링크·햄버거 진입 | 링크 fg=--color-text-link + underline, 햄버거 bg=--color-bg-hover |
| pressed | `:active` | 햄버거 bg=--color-bg-selected |
| focus-visible | 키보드 포커스 | outline 2 + offset 2, color=--color-focus-ring |
| disabled | 없음 | 상단 바 요소는 비활성화되지 않는다. 조작 불가면 렌더하지 않는다 |
| loading | title 미확정(app-detail 진입 직후) | 제목 자리에 Skeleton(폭 160, 높이 24, radius=--radius-md). 브레드크럼·테마 토글은 유지한다 |
| error | 없음 | 상단 바는 에러 상태를 갖지 않는다. 데이터에 의존하는 것은 title 뿐이고 실패 시 라우트 자체가 ErrorPanel/404 로 간다 |

## a11y
- a11y:label — 햄버거는 아이콘만이므로 `aria-label="메뉴 열기"` / 열린 상태 "메뉴 닫기" + `aria-expanded`. 브레드크럼 컨테이너 `aria-label="현재 위치"`. 제목은 텍스트가 보이므로 `aria-label` 을 중복 지정하지 않는다
- a11y:focus — 포커스 순서는 햄버거 → 브레드크럼 링크 → actions → ThemeToggle 이며 DOM 순서와 같다. 라우트 전환 후 AppShell 이 h1 으로 포커스를 옮기므로 TopBar 는 포커스를 가로채지 않는다
- a11y:contrast — title `#111827/#FFFFFF`(라이트 17.74) · `#E8EDF2/#141A21`(다크 14.86). 브레드크럼 링크 `#1D4ED8/#FFFFFF`(6.70) · `#93C5FD/#141A21`(9.71). 모두 4.5:1 이상
- a11y:target — 햄버거 40x40, ThemeToggle 40x40, 두 요소 간격 --space-2(8) 이상. 브레드크럼 링크는 텍스트 링크로 높이 24 + 상하 패딩 --space-1 로 24x24 를 만족한다
- a11y:role — `<header role="banner">` > `<nav aria-label="현재 위치">`(브레드크럼, `<ol>`) + `<h1>` + 액션 영역. 제목을 링크로 만들지 않는다

## responsive
- nextjs: <640 — padding-inline=--space-4, 브레드크럼 숨김(제목만), 햄버거 노출
- nextjs: 640~1023 — 브레드크럼 노출, 햄버거 노출 (AC-013)
- nextjs: 1024~1279 — 햄버거 숨김, 브레드크럼 노출
- nextjs: >=1280 — 동일. height 56 고정 (AC-013)

## platform-diff
- nextjs: `position: sticky; top: 0` 로 고정하고 `z-index` 는 drawer 스크림보다 낮게 둔다. hover/focus-visible 정의. `rn` 대상 없음
