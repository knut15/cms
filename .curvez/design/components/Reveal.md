# component: Reveal
platform: nextjs
purpose: 요소 등장 애니메이션 래퍼 (AC-011). `prefers-reduced-motion: reduce` 에서 애니메이션을 끄고 **내용은 그대로 보인다**

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| children | ReactNode | O | — | 등장시킬 내용 |
| index | number | X | 0 | 형제 순번. delay = min(index, 5) * --motion-stagger-step. **6번째부터는 지연을 늘리지 않는다** |
| trigger | mount \| in-view | X | mount | mount=마운트 즉시, in-view=뷰포트 진입 시(IntersectionObserver, threshold 0.15, rootMargin "0px 0px -10% 0px") |
| distance | number | X | --motion-distance-reveal(12) | translateY 시작 거리(px). 0 이면 fade 만 |
| duration | number | X | --motion-duration-base(220) | 지속 시간(ms) |
| as | keyof JSX.IntrinsicElements | X | "div" | 렌더할 태그. 표 행을 감쌀 때 `"tr"` 처럼 시맨틱을 지킨다 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| hidden | 마운트 직후 / 뷰포트 밖 | opacity 0, transform translateY(distance). **이 상태로 머무는 시간은 최대 delay + duration 이며 그 뒤에는 반드시 visible 이 된다** |
| revealing | mount 후 delay 경과 / 뷰포트 진입 | opacity 0→1, translateY(distance→0), duration=`duration`, easing=--motion-easing-decelerate, `will-change: opacity, transform` |
| visible | 애니메이션 완료 | opacity 1, transform none, `will-change` 제거. **한 번 보인 뒤에는 다시 숨기지 않는다** — 스크롤을 되돌릴 때 재생하지 않는다 |
| hover | 없음 | 래퍼는 조작 대상이 아니다 |
| pressed | 없음 | 눌림 상태 없음 |
| focus-visible | 내부 요소 포커스 | 래퍼는 링을 그리지 않는다. **hidden 상태에서 내부 요소가 포커스를 받으면 즉시 visible 로 건너뛴다** — 보이지 않는 요소에 포커스가 갇히면 안 된다 |
| disabled | `prefers-reduced-motion: reduce` | 애니메이션을 렌더하지 않는다. 처음부터 opacity 1 / transform none 으로 그린다. **요소가 사라지거나 늦게 나타나지 않는다** (AC-011) |
| loading | children 이 Skeleton | Skeleton 도 똑같이 Reveal 로 등장한다. 다만 Skeleton → 실제 데이터 교체 시에는 다시 Reveal 하지 않는다 — 같은 자리가 두 번 나타나면 깜빡임으로 읽힌다 (AC-007) |
| error | children 이 ErrorPanel | ErrorPanel 은 Reveal 로 감싸지 않는다. 에러는 지연 없이 즉시 나타나야 한다. 부모가 에러 상태에서는 Reveal 을 건너뛴다 (AC-008) |

## a11y
- a11y:label — 래퍼에 라벨을 붙이지 않는다. `aria-hidden` 을 **절대 쓰지 않는다** — hidden 상태는 시각적 상태일 뿐이고 스크린리더는 처음부터 내용을 읽을 수 있어야 한다
- a11y:focus — hidden 상태에서도 내부 요소는 포커스 가능하며(`visibility: hidden` 이나 `display: none` 을 쓰지 않는다), 포커스가 들어오면 애니메이션을 건너뛰고 즉시 visible 로 만든다. 포커스 순서는 DOM 순서와 같고 `index` 는 시각적 지연일 뿐 순서를 바꾸지 않는다
- a11y:contrast — 래퍼는 색을 칠하지 않으므로 대비 기준의 대상이 아니다. 애니메이션 도중 opacity 가 1 미만인 구간이 있으나 최대 220ms 이고 최종 상태는 opacity 1 이다. **최종 상태에 opacity 1 미만을 남기지 않는다**
- a11y:target — 클릭 대상이 아니므로 최소 타깃 기준의 적용 대상이 아니다. 래퍼가 자식의 클릭 영역을 줄이지 않도록 padding/margin 을 갖지 않는다
- a11y:role — 시맨틱 없는 래퍼. `as` prop 으로 부모의 시맨틱 계약을 지킨다(`<ol>` 안에서는 `as="li"`, `<tbody>` 안에서는 `as="tr"`). 잘못된 태그로 감싸 시맨틱을 깨뜨리지 않는다

## responsive
- nextjs: <640 — `distance` 를 0 으로 강등해 fade 만 쓴다. 좁은 화면에서 세로 이동은 스크롤로 오인된다
- nextjs: 640~1023 — `distance` 기본값(12)
- nextjs: 1024~1279 — 기본값
- nextjs: >=1280 — 기본값. 거리를 화면 폭에 비례시키지 않는다

## platform-diff
- nextjs: `"use client"` 경계가 필요하다(IntersectionObserver·미디어 쿼리). reduce 판정은 CSS `@media (prefers-reduced-motion: reduce)` 로 **CSS 에서** 끄는 것을 1순위로 하고, JS 판정(`matchMedia`)은 delay 계산을 건너뛰는 용도로만 쓴다. CSS 만으로 꺼지면 JS 가 실패해도 접근성이 유지된다. `rn` 대상 없음
- motion: delay = min(index, 5) * --motion-stagger-step(60) → 최대 300ms. duration=--motion-duration-base(220), easing=--motion-easing-decelerate. 최악의 경우 마지막 요소는 520ms 에 완성된다. `prefers-reduced-motion: reduce` 면 delay·duration·distance 전부 0 (AC-011)
