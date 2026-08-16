# component: FilterBar
platform: nextjs
purpose: 앱·상태 필터를 한 줄에 둔다. 값은 **URL 검색 파라미터와 양방향 동기화한다** (AC-005). 새로고침해도 필터가 남는다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| filters | { key: string; label: string; options: { value: string; label: string }[] }[] | O | — | 필터 정의. `key` 가 곧 검색 파라미터 이름(`app`, `status`) |
| value | Record<string, string> | O | — | 현재 값. 서버에서 `searchParams` 로 받아 넘긴다 |
| onChange | (key: string, value: string) => void | O | — | 선택 시 호출. 구현은 `router.replace(pathname + "?" + params)` |
| onReset | () => void | O | — | 전체 초기화. 모든 필터 파라미터를 URL 에서 제거한다 |
| resultCount | number \| null | X | null | 결과 건수. null 이면 건수 줄을 렌더하지 않는다(로딩 중) |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | 모든 필터가 "전체" | bg=--color-bg-surface, border 1px --color-border-subtle, radius=--radius-lg, padding=--space-4, gap=--space-3. 각 셀렉트 height 36, border --color-border-strong, radius --radius-md. "필터 초기화" 버튼은 숨긴다 |
| active | 필터 하나 이상이 "전체" 가 아님 | 해당 셀렉트 border=--color-accent-primary, bg=--color-accent-primary-subtle, 라벨 fg=--color-text-link, font-weight=--font-weight-medium. "필터 초기화" 버튼(text 버튼)이 나타난다 |
| hover | 셀렉트/버튼 진입 | border=--color-border-strong → --color-accent-primary, bg=--color-bg-hover |
| pressed | `:active` | bg=--color-bg-selected |
| focus-visible | 키보드 포커스 | outline 2 + offset 2, color=--color-focus-ring |
| disabled | 옵션이 1개 이하인 필터 | 셀렉트를 `disabled` 로 두고 bg=--color-bg-subtle, fg=--color-text-muted. 대비 3:1 이상 유지. 필터 자체를 숨기지 않는다 — 사라지면 레이아웃이 흔들린다 |
| loading | 옵션 목록(앱 목록) 미도착 | 앱 필터 자리에 Skeleton(폭 160, 높이 36). 상태 필터는 값이 정적이므로 즉시 렌더한다. FilterBar 는 표 로딩 중에도 조작 가능하게 유지한다 (AC-007) |
| error | 앱 목록 조회 실패 | 앱 필터를 disabled 로 두고 그 아래 --color-status-danger 로 "앱 목록을 불러오지 못했습니다" 1줄. 상태 필터는 계속 동작한다. 표 영역의 ErrorPanel 과 중복 재시도 버튼을 두지 않는다 (AC-008) |

## a11y
- a11y:label — 각 셀렉트에 보이는 `<label>`(예 "앱", "상태")을 연결한다(`htmlFor`/`id`). 보이는 라벨이 있으므로 `aria-label` 을 중복 지정하지 않는다. "필터 초기화" 는 텍스트 버튼이라 추가 라벨이 필요 없다
- a11y:focus — 포커스 순서는 filters 배열 순서 → 초기화 버튼이며 DOM 순서와 같다. 값 변경이 URL 을 바꿔도 **포커스를 잃지 않는다** — `router.replace(..., { scroll: false })` 로 스크롤·포커스를 보존한다. 결과가 바뀌어도 포커스를 표로 옮기지 않는다
- a11y:contrast — 셀렉트 텍스트 `#111827/#FFFFFF`(17.74) · `#E8EDF2/#141A21`(14.86), active 라벨 `#1D4ED8/#E6EEFC`(5.74) · `#93C5FD/#17293F`(8.17), disabled `#667085/#EEF1F6`(약 4.6) · `#8A96A6/#1B222B`(약 5.4) 로 3:1 이상. 활성 필터는 색만으로 표시하지 않는다 — 테두리 + 굵기 + 값 텍스트가 함께 바뀐다
- a11y:target — 셀렉트 높이 36 x 최소 폭 160, 초기화 버튼 높이 36 x 최소 폭 88. 요소 간 간격 --space-3(12)로 인접 8px 기준을 넘는다
- a11y:role — `<form role="search">` 컨테이너 + 네이티브 `<select>`. 커스텀 콤보박스를 만들지 않는다 — 옵션이 10개 이하이고 검색이 필요 없다. 초기화는 `<button type="button">`

## responsive
- nextjs: <640 — 세로 스택, 각 셀렉트 폭 100%, 초기화 버튼 폭 100%, sticky 해제(화면 높이를 너무 먹는다)
- nextjs: 640~1023 — 한 줄 배치, 셀렉트 폭 160 고정, 초기화 버튼 우측. `position: sticky; top: 56`
- nextjs: 1024~1279 — 동일
- nextjs: >=1280 — 동일. 결과 건수 줄이 초기화 버튼 왼쪽에 인라인으로 붙는다

## platform-diff
- nextjs: `useSearchParams()` 로 읽고 `router.replace(..., { scroll: false })` 로 쓴다. 검색 파라미터가 없으면 "전체" 로 해석하고, "전체" 를 고르면 파라미터를 URL 에서 **제거한다**(`?app=all` 을 남기지 않는다). 서버 컴포넌트는 `searchParams` 로 같은 값을 읽어 첫 렌더를 만든다. `rn` 대상 없음
- motion: FilterBar 자체는 애니메이션하지 않는다(조작 대상이 움직이면 안 된다). "필터 초기화" 버튼의 등장만 --motion-duration-fast fade. `prefers-reduced-motion: reduce` 면 fade 없이 즉시 표시 (AC-011)
