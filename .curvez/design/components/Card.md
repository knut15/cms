# component: Card
platform: nextjs
purpose: 콘텐츠 컨테이너. 제목·설명·액션 슬롯을 갖는다. 차트 카드·표 카드·설정 카드가 모두 이것을 감싼다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| title | string | X | undefined | 카드 제목. 없으면 헤더 영역 자체를 렌더하지 않는다 |
| description | string | X | undefined | 제목 아래 보조 설명 1줄 |
| action | ReactNode | X | undefined | 헤더 우측 슬롯. 링크·토글·필터가 들어간다 |
| footer | ReactNode | X | undefined | 하단 슬롯. "표로 보기" 토글·주석이 들어간다 |
| padding | 0 \| 4 \| 6 | X | 6 | 본문 패딩. `0` 은 표·피드처럼 자체 패딩을 갖는 자식용 |
| children | ReactNode | O | — | 카드 본문 |
| headingLevel | 2 \| 3 | X | 2 | 제목의 시맨틱 레벨. 화면당 h1 은 TopBar 가 갖는다 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | — | bg=--color-bg-surface, border 1px --color-border-subtle, radius=--radius-lg, shadow=--elevation-flat. 헤더 padding=--space-6 --space-6 --space-4, 본문 padding=`padding` 토큰 |
| with-divider | `padding=0` 이고 title 이 있음 | 헤더와 본문 사이에 1px --color-divider 구분선 |
| hover | 카드 자체는 반응하지 않음 | 카드는 컨테이너라 호버 상태가 없다. 호버는 내부 액션·행이 갖는다 |
| pressed | 없음 | 눌림 상태 없음. 클릭 대상이 아니다 |
| focus-visible | 내부 요소가 포커스 | 카드에 링을 그리지 않는다. 링은 포커스된 내부 요소가 그린다 |
| disabled | 없음 | 컨테이너라 비활성 개념이 없다 |
| loading | children 이 Skeleton | 카드 골격(테두리·제목·패딩)은 유지하고 본문만 자식이 Skeleton 으로 바꾼다. 카드 높이를 데이터 있는 상태와 같게 유지해 레이아웃 점프를 막는다 (AC-007) |
| error | children 이 ErrorPanel | 카드 골격과 제목은 유지하고 본문만 ErrorPanel 로 치환한다. 카드가 사라지지 않는다 (AC-008) |

## a11y
- a11y:label — 카드에 `aria-labelledby`(title 의 id)를 건다. title 이 없으면 `aria-label` 을 호출자가 넘겨야 하며, 둘 다 없으면 `role="region"` 을 붙이지 않는다 — 이름 없는 랜드마크는 스크린리더 목록을 오염시킨다
- a11y:focus — 카드 자체는 포커스 대상이 아니다(`tabindex` 를 주지 않는다). 포커스 순서는 헤더 액션 → 본문 → 푸터로 DOM 순서와 같다
- a11y:contrast — title `#111827/#FFFFFF`(17.74) · `#E8EDF2/#141A21`(14.86), description `#475467/#FFFFFF`(7.69) · `#A9B4C2/#141A21`(8.33). 테두리는 비텍스트 요소이며 카드 구분은 배경 대비(surface vs canvas)로도 이뤄지므로 테두리 단독 3:1 을 요구하지 않는다
- a11y:target — 카드 자체는 클릭 대상이 아니라 타깃 기준의 적용 대상이 아니다. 헤더 액션 링크는 높이 32 + 좌우 --space-2 로 24x24 를 넘고 인접 요소와 8px 이상 떨어진다
- a11y:role — `<section>` + `aria-labelledby`. title 은 `headingLevel` 에 따라 `<h2>`/`<h3>`. 제목 레벨을 건너뛰지 않는다(h1 → h2 → h3)

## responsive
- nextjs: <640 — padding 6 → 4 로 자동 축소, 헤더의 action 이 제목 아래 줄로 내려간다
- nextjs: 640~1023 — 헤더 1줄(제목 좌, action 우)
- nextjs: 1024~1279 — 동일
- nextjs: >=1280 — 동일. 카드 최소 높이는 강제하지 않는다(내용이 결정한다)

## platform-diff
- nextjs: `border` + `--elevation-flat` 조합을 기본으로 한다. 다크에서 테두리만으로 면이 안 갈리면 bg 차이(surface #141A21 vs canvas #0B0F14)가 이미 갈라준다. `rn` 대상 없음
- motion: 카드는 Reveal 로 등장한다(부모가 감싼다). 카드 자체는 애니메이션을 갖지 않는다. `prefers-reduced-motion: reduce` 대응은 Reveal 이 담당한다 (AC-011)
