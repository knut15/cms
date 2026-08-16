# component: PageTransition
platform: nextjs
purpose: 라우트 전환 애니메이션 래퍼 (AC-011). main 콘텐츠만 전환하고 사이드바·헤더는 움직이지 않는다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| children | ReactNode | O | — | 전환할 화면 내용 |
| routeKey | string | O | — | 현재 경로. 이 값이 바뀌면 전환이 일어난다. `usePathname()` 결과 |
| mode | fade \| fade-up | X | fade-up | fade=불투명도만, fade-up=불투명도 + translateY(--motion-distance-reveal) |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | 전환 없음 | opacity 1, transform none. 래퍼는 레이아웃에 영향을 주지 않는다(`display: contents` 를 쓰지 않고 높이 100% 블록으로 둔다 — `contents` 는 transform 을 못 받는다) |
| exiting | routeKey 변경 시작 | 이전 화면 opacity 1→0, duration=--motion-duration-fast(150), easing=--motion-easing-accelerate. translate 는 하지 않는다(나가는 화면이 움직이면 시선이 따라간다) |
| entering | 새 화면 마운트 | opacity 0→1 + translateY(12→0, mode=fade-up), duration=--motion-duration-slow(320), easing=--motion-easing-decelerate |
| hover | 없음 | 래퍼는 조작 대상이 아니다 |
| pressed | 없음 | 눌림 상태 없음 |
| focus-visible | 없음 | 래퍼 자체는 포커스 대상이 아니다. 포커스는 AppShell 이 새 화면의 h1 으로 옮긴다 |
| disabled | `prefers-reduced-motion: reduce` | 전환을 완전히 끈다. 새 화면이 즉시 최종 상태로 나타난다. 크로스페이드도 하지 않는다 (AC-011) |
| loading | 라우트 데이터 로딩 중 | 전환은 즉시 끝나고 새 화면이 자기 Skeleton 을 보여준다. **전환 애니메이션을 로딩 표시로 쓰지 않는다** — 320ms 를 넘겨 기다리게 하면 안 된다 (AC-007) |
| error | 새 라우트가 에러 | 전환은 정상적으로 끝나고 새 화면이 ErrorPanel 을 렌더한다. 래퍼는 에러를 가로채지 않는다(에러 바운더리가 아니다) (AC-008) |

## a11y
- a11y:label — 래퍼에 라벨을 붙이지 않는다. `aria-hidden` 도 쓰지 않는다 — 전환 중에도 내용은 읽혀야 한다
- a11y:focus — 전환이 끝나면 AppShell 이 새 화면의 `<h1>`(`tabindex="-1"`)로 포커스를 옮긴다. 전환 중에는 포커스를 건드리지 않는다. 전환 애니메이션 때문에 포커스 이동이 지연되면 안 되므로 **포커스 이동은 애니메이션 완료를 기다리지 않는다**
- a11y:contrast — 래퍼는 색을 칠하지 않으므로 대비 기준의 대상이 아니다. 전환 중 opacity 가 1 미만인 구간에서 텍스트 대비가 일시적으로 떨어지지만 150~320ms 로 짧고 최종 상태가 기준을 만족한다. **opacity 를 1 미만으로 남기는 최종 상태를 만들지 않는다**
- a11y:target — 클릭 대상이 아니므로 최소 타깃 기준의 적용 대상이 아니다
- a11y:role — 시맨틱 없는 `<div>`. 랜드마크를 추가하지 않는다 — main 은 AppShell 이 이미 갖고 있고 중첩 main 은 문서 개요를 깨뜨린다

## responsive
- nextjs: <640 — mode=fade 로 강등한다. 좁은 화면에서 translateY 는 스크롤로 오인된다
- nextjs: 640~1023 — mode=fade-up
- nextjs: 1024~1279 — mode=fade-up
- nextjs: >=1280 — mode=fade-up. 이동 거리는 --motion-distance-reveal(12) 고정이며 화면 폭에 비례시키지 않는다

## platform-diff
- nextjs: App Router 는 exit 애니메이션을 기본 지원하지 않는다. 구현은 `routeKey` 를 key 로 준 CSS `@keyframes` 진입 애니메이션만 쓰고 exit 는 생략해도 된다 — 이 스펙은 exit 를 **선택**으로 둔다. 라이브러리 도입 여부는 구현 에이전트가 정하고 그 결정을 자기 핸드오프에 남긴다. `rn` 대상 없음
- motion: 진입 --motion-duration-slow + --motion-easing-decelerate, 이탈 --motion-duration-fast + --motion-easing-accelerate. `prefers-reduced-motion: reduce` 에서 두 duration 을 모두 0 으로 만든다 (AC-011)
