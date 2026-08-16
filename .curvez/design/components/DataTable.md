# component: DataTable
platform: nextjs
purpose: 목록을 표로 보여준다. **정렬 없음, 페이지네이션 없음** — 이번 범위 밖이다. 표시 전용이며 행 선택·인라인 편집도 없다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| columns | { key: string; header: string; align?: "left" \| "right"; width?: string; numeric?: boolean }[] | O | — | 열 정의. `numeric=true` 면 --font-numeric-tabular 적용 |
| rows | Record<string, ReactNode>[] | O | — | 행 데이터. 셀 내용은 이미 렌더된 노드다 |
| rowKey | (row) => string | O | — | React key. 인덱스를 쓰지 않는다 |
| caption | string | O | — | 표의 목적. 화면에는 시각적으로 숨기고 스크린리더에만 노출한다 |
| rowHref | (row) => string \| undefined | X | undefined | 있으면 행 전체가 링크. 없으면 행은 정적이다 |
| density | comfortable \| compact | X | comfortable | comfortable=행 높이 48, compact=행 높이 40 |
| stickyHeader | boolean | X | true | 헤더를 스크롤에 고정 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | rows.length >= 1 | 헤더 bg=--color-bg-subtle, 헤더 텍스트 --font-size-caption/--font-weight-medium/--color-text-secondary/letter-spacing 0.02em. 본문 셀 --font-size-body-sm/--color-text-primary, 행 구분선 1px --color-divider, 셀 padding --space-3 --space-4 |
| hover | `rowHref` 가 있고 행에 포인터 진입 | bg=--color-bg-hover. transition --motion-duration-instant. `rowHref` 가 없으면 행은 호버에 반응하지 않는다 |
| pressed | `rowHref` 가 있고 `:active` | bg=--color-bg-selected |
| focus-visible | 행 링크에 키보드 포커스 | outline 2 + offset -2(행 안쪽), color=--color-focus-ring |
| disabled | 없음 | 행을 비활성화하지 않는다. 접근 불가한 항목은 rows 에 넣지 않는다 |
| loading | rows 미도착 | 헤더는 유지하고 본문만 Skeleton 행 8개(높이=density 높이, 셀별 폭 60/40/20/24/16%)로 치환한다. 표 전체가 사라지지 않는다 (AC-007) |
| empty | rows.length === 0 | 본문 자리에 EmptyState 를 `colSpan=columns.length` 셀로 렌더한다. **variant 는 호출 화면이 필터 적용 여부로 결정한다**(no-data / no-result) (AC-006). 헤더는 유지한다 |
| error | 조회 실패 | 표 전체를 ErrorPanel 로 치환한다. 헤더만 남기면 열 이름이 데이터가 있다는 오해를 준다 (AC-008) |

## a11y
- a11y:label — `<caption>` 에 `caption` 원문을 넣고 시각적으로만 숨긴다(`sr-only`). 열 헤더는 `<th scope="col">` 텍스트가 이름이므로 `aria-label` 을 중복 지정하지 않는다. 행 링크는 셀 텍스트만으로 목적이 모호하면 `aria-label="<첫 열 값> 상세 보기"` 를 붙인다
- a11y:focus — 포커스 순서는 DOM 행 순서와 같다. 행 하나당 포커스 대상 1개(행 링크)만 두고 셀 안에 중첩 링크를 만들지 않는다. loading 중에는 본문 노드가 교체되므로 포커스가 헤더 뒤로 밀린다 — 필터 조작 직후라면 포커스는 FilterBar 에 남아 있으므로 영향이 없다
- a11y:contrast — 본문 셀 `#111827/#FFFFFF`(17.74) · `#E8EDF2/#141A21`(14.86), 헤더 `#475467/#EEF1F6`(6.79) · `#A9B4C2/#1B222B`(약 6.7), 보조 셀 텍스트 `#667085/#FFFFFF`(4.97) · `#8A96A6/#141A21`(5.83). 모두 4.5:1 이상
- a11y:target — 행 링크의 클릭 영역은 행 전체(높이 48/40 x 표 폭). 정렬 버튼이 없으므로 헤더는 타깃 대상이 아니다. 셀 안 뱃지는 정보 표시 전용이라 클릭 대상이 아니다
- a11y:role — 네이티브 `<table>` / `<thead>` / `<tbody>` / `<th scope="col">` / `<td>`. `role="grid"` 를 쓰지 않는다 — 셀 단위 키보드 이동이 없는 표시 전용 표다. `rowHref` 가 있으면 첫 셀 안의 `<a>` 를 `::after` 로 행 전체까지 확장한다(행을 `<a>` 로 감싸지 않는다 — 표 시맨틱이 깨진다)

## responsive
- nextjs: <640 — 표를 카드 리스트로 전환한다. 행 하나가 카드 하나가 되고 열 헤더는 각 값 앞의 라벨이 된다. `<table>` 을 가로 스크롤로 밀어붙이지 않는다
- nextjs: 640~1023 — `<table>` 유지 + 컨테이너 `overflow-x: auto`, min-width 720(콘텐츠)/760(사용자)
- nextjs: 1024~1279 — 전체 열 노출, 가로 스크롤 없음
- nextjs: >=1280 — 전체 열 노출. `width` 가 없는 열은 남는 폭을 균등 분배

## platform-diff
- nextjs: `stickyHeader` 는 `position: sticky; top: 0` 이며 TopBar 아래에서만 붙는다(`top` 값은 TopBar height 56 + FilterBar 높이). `rn` 대상 없음
- motion: 행 등장은 Reveal 이 담당하되 **상위 6행까지만 stagger** 하고 나머지는 지연 0이다. 필터 변경 시 본문만 --motion-duration-fast 로 crossfade. `prefers-reduced-motion: reduce` 면 stagger·crossfade 를 모두 끄고 즉시 교체한다 (AC-011)
