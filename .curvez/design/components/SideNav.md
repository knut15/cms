# component: SideNav
platform: nextjs
purpose: 좌측 네비게이션. 화면 6종으로 이동하고 **현재 경로를 시각적으로 표시한다** (AC-010)

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| items | { id: string; label: string; href: string; icon: ReactNode }[] | O | — | 상단 고정 메뉴. 순서 = 개요/콘텐츠/사용자/활동/설정 |
| apps | { appId: string; name: string; seriesToken: string }[] | X | [] | "앱" 그룹에 나열할 항목. `/apps/[appId]` 로 이동. 비어 있으면 그룹 자체를 렌더하지 않는다 |
| collapsed | boolean | X | false | true 면 아이콘 전용 레일(폭 64). 라벨 숨김 |
| currentPath | string | O | — | 현재 경로. 서버에서 넘기거나 `usePathname()` 결과 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | — | 항목 높이 40, padding-inline=--space-3, radius=--radius-md, fg=--color-text-secondary, 아이콘 20 |
| current | `currentPath` 가 항목 href 와 일치(`/` 는 완전 일치, 나머지는 prefix 일치) | bg=--color-bg-selected, fg=--color-text-link, font-weight=--font-weight-medium, 좌측 3px 인디케이터 바(bg=--color-accent-primary, radius=--radius-pill). **색만으로 표시하지 않는다** — 인디케이터 바 + 굵기 + `aria-current="page"` 세 채널을 같이 쓴다 (AC-010) |
| hover | 포인터 진입 | bg=--color-bg-hover, fg=--color-text-primary. transition --motion-duration-instant --motion-easing-standard |
| pressed | `:active` | bg=--color-bg-selected, transform 없음 |
| focus-visible | 키보드 포커스 | outline 2 + offset 2, color=--color-focus-ring. bg 변화는 hover 와 동일 |
| disabled | 없음 | 네비 항목은 비활성화하지 않는다. 갈 수 없는 화면은 렌더하지 않는다 |
| loading | apps 가 undefined | 앱 그룹 자리에 Skeleton 행 2개(높이 40, radius=--radius-md). 상단 고정 메뉴 5개는 정적이므로 항상 즉시 렌더한다 |
| error | apps 조회 실패 | 앱 그룹 자리에 --color-text-muted 로 "앱 목록을 불러오지 못했습니다" 1줄. 상단 고정 메뉴는 유지한다. 재시도 버튼은 두지 않는다 — 네비게이션은 항상 동작해야 하므로 실패를 조용히 축소 표시한다 |

## a11y
- a11y:label — `<nav aria-label="주요 메뉴">`. `collapsed=true` 일 때 각 항목은 아이콘만 보이므로 `aria-label`(=label 원문) 필수이고 hover/focus 시 tooltip 을 함께 띄운다. 라벨이 보이는 상태에서는 `aria-label` 을 중복 지정하지 않는다
- a11y:focus — 포커스 순서는 DOM 순서(고정 메뉴 → 앱 그룹)와 같다. drawer 모드에서는 AppShell 이 포커스를 가둔다. 현재 항목이 첫 포커스 대상이 아니다 — 순서를 바꾸지 않는다
- a11y:contrast — current 상태 쌍은 `fg=#1D4ED8 bg=#E6EEFC` (라이트, 실측 5.74) / `fg=#93C5FD bg=#17293F` (다크, 실측 8.17)로 4.5:1 을 넘는다. default 상태 쌍은 --color-text-secondary / --color-bg-sidebar 로 7:1 이상
- a11y:target — 항목 클릭 영역 높이 40, 폭은 사이드바 폭 - --space-2 * 2. 항목 간 세로 간격 --space-1(4). 최소 24x24 + 인접 8px 기준은 항목 높이 40 으로 충족한다
- a11y:role — `<nav>` > `<ul>` > `<li>` > `<a>`. 현재 항목에 `aria-current="page"`. 버튼으로 만들지 않는다

## responsive
- nextjs: <1024 — 렌더는 하되 AppShell 이 drawer 로 감싼다. 폭 280, 라벨 노출 (AC-013)
- nextjs: 1024~1279 — `collapsed=true`, 폭 64, 라벨 숨김 + tooltip
- nextjs: >=1280 — `collapsed=false`, 폭 240, 라벨 노출 (AC-013)

## platform-diff
- nextjs: `next/link` 로 렌더하고 `usePathname()` 으로 current 를 판정한다. hover/focus-visible 정의. `rn` 대상 없음
