# component: KpiCard
platform: nextjs
purpose: 지표 1개와 전일 대비 증감을 보여준다 (AC-001). 증가/감소/변화없음 3가지를 값·아이콘·텍스트로 구분한다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| label | string | O | — | 지표 이름. 예 "총 활성 사용자" |
| value | string | O | — | 이미 포맷된 표시값. 예 "12,480" · "1.4%". 컴포넌트는 포맷하지 않는다 |
| delta | number \| null | O | — | 전일 대비 변화율(%). `0` 은 변화없음, `null` 은 비교 대상 없음 |
| invertDelta | boolean | X | false | true 면 증가가 나쁨(오류율). 색·아이콘 의미가 뒤집힌다 |
| href | string | X | undefined | 있으면 카드 전체가 링크가 된다. overview 의 앱 요약 카드가 쓴다 |
| hint | string | X | undefined | 지표 정의 보조 문구. 요구사항 미결 질문 3(지표 정의)이 확정되면 여기 들어간다 |
| compact | boolean | X | false | true 면 value size=--font-size-title, 카드 padding=--space-4 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | — | bg=--color-bg-surface, border 1px --color-border-subtle, radius=--radius-lg, padding=--space-6. label: --font-size-body-sm/--color-text-secondary. value: --font-size-display/--font-weight-bold/--color-text-primary/비-tabular(proportional) |
| delta-up | delta > 0 | `invertDelta=false` → fg=--color-status-success, 아이콘 ↑. `invertDelta=true` → fg=--color-status-danger, 아이콘 ↑. 텍스트 "전일 대비 +12.4%" |
| delta-down | delta < 0 | `invertDelta=false` → fg=--color-status-danger, 아이콘 ↓. `invertDelta=true` → fg=--color-status-success, 아이콘 ↓. 텍스트 "전일 대비 -3.1%" |
| delta-flat | delta === 0 또는 null | fg=--color-status-neutral, 아이콘 →(0일 때) / 아이콘 없음(null). 텍스트 "전일 대비 변화 없음" / "비교할 전일 데이터 없음" |
| hover | href 가 있고 포인터 진입 | border=--color-border-strong, box-shadow=--elevation-card. transition --motion-duration-instant. href 가 없으면 호버 반응이 없다 |
| pressed | href 가 있고 `:active` | bg=--color-bg-hover |
| focus-visible | 키보드 포커스(href 있을 때) | outline 2 + offset 2, color=--color-focus-ring |
| disabled | 없음 | KPI 카드는 비활성 상태를 갖지 않는다. 값이 없으면 delta-flat 의 null 표현을 쓴다 |
| loading | 데이터 미도착 | 카드 골격·label 은 유지하고 value 를 Skeleton(폭 96, 높이 32), delta 를 Skeleton(폭 120, 높이 16)으로 치환한다. 200ms 미만이면 표시하지 않는다 (AC-007) |
| error | 이 카드의 지표만 실패 | value 자리에 "—", delta 자리에 --color-text-muted 로 "불러오지 못했습니다". 카드 자체를 지우지 않는다. 여러 KPI 가 한 요청이면 kpi-row 전체를 ErrorPanel 로 올린다 (AC-008) |

## a11y
- a11y:label — 카드에 `aria-labelledby`(label 요소 id) + `aria-describedby`(delta 요소 id). delta 는 아이콘만으로 읽히면 안 되므로 텍스트("전일 대비 +12.4%")를 항상 DOM 에 둔다. 아이콘은 `aria-hidden="true"`
- a11y:focus — `href` 가 있을 때만 포커스 대상이며 카드 전체가 하나의 링크다(내부에 중첩 링크를 두지 않는다). loading 중에도 포커스를 잃지 않는다 — 골격이 유지되므로 DOM 노드가 교체되지 않는다
- a11y:contrast — value `#111827/#FFFFFF`(17.74) · `#E8EDF2/#141A21`(14.86). delta 성공 `#027A48/#FFFFFF`(5.41) · `#6CE9A6/#141A21`(11.54). delta 위험 `#B42318/#FFFFFF`(6.57) · `#FDA29B/#141A21`(9.02). 모두 4.5:1 이상
- a11y:target — `href` 가 있으면 카드 전체(최소 높이 112)가 클릭 영역이다. 카드 간 간격 --space-6(24). 24x24 + 인접 8px 기준을 넘는다
- a11y:role — `href` 있으면 `<a>`(링크), 없으면 `<section role="group">`. 클릭되지 않는 카드를 `role="button"` 으로 만들지 않는다

## responsive
- nextjs: <640 — 1열, value size=--font-size-heading(24)로 축소, padding=--space-4
- nextjs: 640~1023 — 2열
- nextjs: 1024~1279 — 2열
- nextjs: >=1280 — 4열, value size=--font-size-display(32)

## platform-diff
- nextjs: `href` 는 `next/link`. hover/focus-visible 정의. `rn` 대상 없음
- motion: 값이 갱신되면 value 만 --motion-duration-fast 로 crossfade 한다. 숫자 카운트업 애니메이션은 쓰지 않는다 — 읽는 도중 값이 변해 오독을 만든다. `prefers-reduced-motion: reduce` 면 crossfade 없이 즉시 교체 (AC-011)
