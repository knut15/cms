# component: Skeleton
platform: nextjs
purpose: 로딩 자리표시자 (AC-007). 데이터가 들어올 자리의 **최종 크기를 미리 차지해** 레이아웃 점프를 막는다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| width | number \| string | X | "100%" | 폭. 숫자는 px, 문자열은 CSS 값 |
| height | number | X | 16 | 높이(px) |
| shape | rect \| text \| circle | X | rect | text=radius --radius-sm + 높이 기본 16, circle=radius --radius-pill + 정사각 |
| lines | number | X | 1 | shape=text 일 때 줄 수. 2줄 이상이면 마지막 줄 폭을 60% 로 줄인다 |
| delay | number | X | 200 | 이 시간(ms) 안에 데이터가 오면 렌더하지 않는다. 깜빡임 방지 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | delay 경과 후 데이터 미도착 | bg=--color-bg-subtle, radius=shape 별 토큰. 위에 shimmer 그라디언트가 좌→우로 흐른다 (1400ms linear infinite) |
| hidden | delay 미경과 | 아무것도 렌더하지 않는다. 빈 공간도 만들지 않는다 (AC-007 의 "200ms 미만이면 표시하지 않는다") |
| hover | 없음 | 조작 대상이 아니므로 호버 반응이 없다 |
| pressed | 없음 | 눌림 상태 없음 |
| focus-visible | 없음 | 포커스 대상이 아니다. `tabindex` 를 주지 않는다 |
| disabled | 없음 | 비활성 개념이 없다 |
| loading | 이 컴포넌트 자체가 로딩 표현이다 | 별도의 중첩 로딩 상태를 갖지 않는다. Skeleton 안에 Skeleton 을 넣지 않는다 |
| error | 없음 | Skeleton 은 에러 상태를 갖지 않는다. 로딩이 실패로 끝나면 부모가 이 노드를 ErrorPanel 로 **치환**한다 (AC-008) |
| reduced-motion | `prefers-reduced-motion: reduce` | shimmer 애니메이션을 끄고 --color-bg-subtle 단색 블록으로만 표시한다. opacity 펄스도 쓰지 않는다 (AC-011) |

## a11y
- a11y:label — 스켈레톤 자체에는 라벨을 붙이지 않는다(`aria-hidden="true"`). 로딩 사실은 **감싸는 영역**이 `aria-busy="true"` 로 알린다. 스켈레톤마다 "로딩 중" 을 읽으면 화면 하나에서 수십 번 반복된다
- a11y:focus — 포커스 대상이 아니다. 스켈레톤이 실제 콘텐츠로 바뀔 때 포커스를 이동시키지 않는다 — 사용자가 다른 곳을 조작 중일 수 있다
- a11y:contrast — 텍스트를 담지 않으므로 텍스트 대비 기준의 대상이 아니다. 배경 대비는 --color-bg-subtle vs --color-bg-surface = `#EEF1F6/#FFFFFF`(1.10) · `#1B222B/#141A21`(1.19)로 낮지만, 의미를 전달하지 않는 장식이므로 1.4.11 의 대상이 아니다. 위치와 크기가 의미를 전달한다
- a11y:target — 클릭 대상이 아니므로 최소 타깃 기준의 적용 대상이 아니다
- a11y:role — `<div aria-hidden="true">`. `role="progressbar"` 를 쓰지 않는다 — 진행률을 모른다. 영역 단위 `aria-busy` 가 올바른 표현이다

## responsive
- nextjs: <640 — 폭 기본값 100% 가 컨테이너를 따라간다. 차트 스켈레톤 높이는 해당 차트의 <640 높이(220/200)와 같게 맞춘다
- nextjs: 640~1023 — 차트 스켈레톤 높이 240~260
- nextjs: 1024~1279 — 차트 스켈레톤 높이 260~300
- nextjs: >=1280 — 차트 스켈레톤 높이 = 차트 기본 height(320/280). **데이터 있는 상태와 같은 높이여야 한다**

## platform-diff
- nextjs: shimmer 는 `background-image: linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)`(라이트) / `rgba(255,255,255,0.06)`(다크) 를 `background-position` 애니메이션으로 흘린다. `rn` 대상 없음
- motion: shimmer 1400ms linear infinite. --motion-duration-* 토큰을 쓰지 않는다 — 이것은 상태 전이가 아니라 지속 루프이고, 토큰 값(80~320ms)으로는 눈이 따라가지 못한다. `prefers-reduced-motion: reduce` 에서 완전히 끈다 (AC-011)
