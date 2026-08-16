# component: EmptyState
platform: nextjs
purpose: 결과가 0건일 때의 화면. **"아직 없음" 과 "필터 결과 없음" 을 구분한다** (AC-006)

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| variant | no-data \| no-result | O | — | no-data=아직 데이터가 없다, no-result=필터를 걸었더니 0건이다 |
| title | string | O | — | 제목 문구 원문 |
| description | string | X | undefined | 보조 문구 1~2줄 |
| action | { label: string; href?: string; onClick?: () => void } | X | undefined | 다음 행동. no-result 는 "필터 초기화" 를 거의 항상 갖는다 |
| size | sm \| md | X | md | sm=표 셀 안(패딩 --space-8), md=화면 전체(패딩 --space-12) |

### variant 별 확정값

| | no-data | no-result |
|---|---|---|
| 아이콘 | 빈 상자(outline, 40) | 돋보기 + 사선(outline, 40) |
| 아이콘 색 | --color-text-muted | --color-text-muted |
| 기본 CTA | 없음 (또는 화면별 CTA) | "필터 초기화" — 검색 파라미터 전부 제거 |
| 언제 쓰나 | 필터가 전부 "전체" 인데 0건 | 필터가 하나라도 걸린 상태에서 0건 |

**호출 화면은 필터 값으로 variant 를 판정한다.** 판정을 이 컴포넌트에 넣지 않는다 — 화면마다 "필터가 걸렸다" 의 정의가 다르기 때문이다.

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | — | 세로 중앙 정렬. 아이콘 40 → gap --space-4 → title(--font-size-title/--font-weight-medium/--color-text-primary) → gap --space-2 → description(--font-size-body-sm/--color-text-secondary, max-width 42em) → gap --space-6 → CTA |
| hover | CTA 진입 | CTA 가 링크면 fg=--color-text-link + underline, 버튼이면 bg=--color-accent-primary-hover |
| pressed | CTA `:active` | bg=--color-accent-primary-active |
| focus-visible | CTA 키보드 포커스 | outline 2 + offset 2, color=--color-focus-ring |
| disabled | 없음 | 빈 상태는 비활성 개념이 없다 |
| loading | 없음 | 빈 상태와 로딩은 상호 배타다. 로딩 중이면 부모가 Skeleton 을 보여주고 EmptyState 를 렌더하지 않는다. **로딩 중에 빈 상태를 먼저 깜빡이지 않는다** (AC-007) |
| error | 없음 | 빈 상태는 에러가 아니다. 조회 실패는 ErrorPanel 이 맡는다. 0건과 실패를 같은 화면으로 보여주지 않는다 (AC-008) |

## a11y
- a11y:label — title 이 보이는 텍스트이므로 `aria-label` 을 중복 지정하지 않는다. 아이콘은 `aria-hidden="true"` — 장식이며 의미는 title 이 전달한다. CTA 는 라벨 텍스트가 목적을 말한다("필터 초기화")
- a11y:focus — CTA 가 유일한 포커스 대상이며 DOM 순서상 마지막이다. 목록이 0건이 되어 EmptyState 로 바뀔 때 포커스를 이 컴포넌트로 **옮기지 않는다** — 사용자는 보통 필터에 포커스를 두고 있고, 그것을 빼앗으면 연속 조작이 끊긴다. 대신 화면이 `aria-live="polite"` 로 title 을 읽는다
- a11y:contrast — title `#111827/#FFFFFF`(17.74) · `#E8EDF2/#141A21`(14.86), description `#475467/#FFFFFF`(7.69) · `#A9B4C2/#141A21`(8.33), 아이콘 `#667085/#FFFFFF`(4.97) · `#8A96A6/#141A21`(5.83). 아이콘은 비텍스트지만 4.5:1 을 넘겨 3:1 기준을 여유 있게 만족한다
- a11y:target — CTA 버튼 높이 40 x 최소 폭 96. 단독 요소라 인접 간격 문제가 없다
- a11y:role — `<div>` 컨테이너 + title 은 `<p>`(제목 계층을 만들지 않는다 — 표 안에 들어가면 문서 개요가 깨진다). 표 안에서는 `<td colSpan>` 안에 들어간다. `role="status"` 는 붙이지 않고 화면 레벨 라이브 리전이 담당한다

## responsive
- nextjs: <640 — size=sm 로 축소(패딩 --space-8), title --font-size-body, CTA 폭 100%
- nextjs: 640~1023 — size=md, CTA 고유 폭
- nextjs: 1024~1279 — 동일
- nextjs: >=1280 — 동일. 컨테이너 폭 전체를 쓰되 텍스트는 max-width 42em 으로 제한

## platform-diff
- nextjs: CTA 가 `href` 면 `next/link`, `onClick` 이면 `<button>`. 둘 다 주면 `href` 가 이긴다. `rn` 대상 없음
- motion: 빈 상태는 Reveal 로 --motion-duration-base 에 걸쳐 fade + translateY(--motion-distance-reveal) 로 등장한다. 필터 변경으로 목록 → 빈 상태 전환일 때는 fade 만 쓰고 이동은 생략한다(내용이 튀어 보인다). `prefers-reduced-motion: reduce` 면 즉시 최종 상태 (AC-011)
