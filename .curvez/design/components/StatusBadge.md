# component: StatusBadge
platform: nextjs
purpose: 상태를 뱃지로 표시한다. **색만으로 상태를 전달하지 않는다** — 항상 아이콘 + 라벨 텍스트를 함께 쓴다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| variant | active \| paused \| error \| draft \| blocked \| inactive \| success \| warning | O | — | 상태 종류. 아래 매핑표가 정본이다 |
| label | string | X | variant 기본 문구 | 표시 문구. 없으면 매핑표의 한글 기본값 |
| size | sm \| md | X | md | sm=height 20/caption, md=height 24/caption |
| showIcon | boolean | X | true | false 로 두려면 같은 열에 다른 식별 수단이 있어야 한다 |

### variant 매핑 (정본)

| variant | 기본 라벨 | 아이콘 | 전경 | 배경 |
|---|---|---|---|---|
| active | 활성 | ● (채워진 원) | --color-status-success | --color-status-success-bg |
| success | 정상 | ✓ | --color-status-success | --color-status-success-bg |
| paused | 일시중지 | ‖ | --color-status-warning | --color-status-warning-bg |
| warning | 주의 | ! (삼각형) | --color-status-warning | --color-status-warning-bg |
| error | 오류 | ✕ (원 안) | --color-status-danger | --color-status-danger-bg |
| blocked | 차단됨 | ⊘ | --color-status-danger | --color-status-danger-bg |
| draft | 초안 | ○ (빈 원) | --color-status-neutral | --color-status-neutral-bg |
| inactive | 비활성 | ○ (빈 원) | --color-status-neutral | --color-status-neutral-bg |

`draft`/`inactive` 와 `active`/`success` 는 색이 같고 라벨·아이콘이 다르다. **의미가 다르므로 variant 를 나눈다** — 호출부가 문맥에 맞는 이름을 고르게 하는 것이 목적이다.

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | — | display inline-flex, height=size, padding-inline=--space-2, gap=--space-1, radius=--radius-pill, font-size=--font-size-caption, font-weight=--font-weight-medium, 아이콘 12 |
| hover | 없음 | 뱃지는 조작 대상이 아니므로 호버에 반응하지 않는다 |
| pressed | 없음 | 눌림 상태 없음 |
| focus-visible | 없음 | 포커스 대상이 아니다. 뱃지에 `tabindex` 를 주지 않는다 |
| disabled | 없음 | 비활성 개념이 없다. 표시 전용이다 |
| loading | 상태 미확정 | 뱃지 자리에 Skeleton(폭 64, 높이 24, radius=--radius-pill). 뱃지 자체가 로딩 상태를 갖지 않고 부모가 치환한다 (AC-007) |
| error | 알 수 없는 variant 값 | `draft` 로 폴백하고 라벨은 받은 원문을 그대로 표시한다. 렌더를 실패시키지 않는다 — 상태 하나 때문에 표 전체가 무너지면 안 된다 |

## a11y
- a11y:label — 라벨 텍스트가 항상 DOM 에 있으므로 `aria-label` 을 중복 지정하지 않는다. 아이콘은 `aria-hidden="true"`. 열 문맥이 모호한 경우(`상태` 열이 아닌 곳)에만 `<span class="sr-only">상태: </span>` 접두를 붙인다
- a11y:focus — 포커스 대상이 아니다. 표 행이 링크일 때 뱃지가 포커스를 가로채지 않도록 `tabindex` 와 이벤트 핸들러를 붙이지 않는다
- a11y:contrast — 실측값: success `#027A48/#E7F6EF`(4.85) · `#6CE9A6/#10281E`(10.30), warning `#B54708/#FDF3E7`(4.95) · `#FEC84B/#2B2110`(10.23), danger `#B42318/#FDECEA`(5.75) · `#FDA29B/#2E1512`(8.78), neutral `#475467/#EEF1F6`(6.79) · `#A9B4C2/#1E262F`(7.28). 전부 4.5:1 이상
- a11y:target — 클릭 대상이 아니므로 최소 타깃 기준의 적용 대상이 아니다. 다만 인접 뱃지와 --space-2(8) 이상 떨어뜨려 시각적으로 붙지 않게 한다
- a11y:role — `<span>` 텍스트. `role="status"` 를 쓰지 않는다 — 정적 표시이지 라이브 리전이 아니다. 상태가 실시간으로 바뀌는 자리라면 부모가 `aria-live` 를 갖는다

## responsive
- nextjs: <640 — size=sm 를 권장한다. 표 카드 리스트 안에서 라벨 옆에 인라인으로 붙는다
- nextjs: 640~1023 — size=md
- nextjs: 1024~1279 — size=md
- nextjs: >=1280 — size=md. 폭은 내용이 결정하며 고정 폭을 주지 않는다

## platform-diff
- nextjs: 아이콘은 인라인 SVG(`currentColor`)로 전경색을 따라간다. `rn` 대상 없음
- motion: 상태 값이 바뀌면 --motion-duration-fast 로 배경·전경색만 transition 한다. 크기·위치는 애니메이션하지 않는다(표 행이 흔들린다). `prefers-reduced-motion: reduce` 면 transition 0 으로 즉시 교체 (AC-011)
