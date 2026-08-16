# component: ThemeToggle
platform: nextjs
purpose: 라이트/다크(+시스템) 전환. `<html data-theme>` 를 바꾸고 선택을 localStorage 에 남긴다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| variant | icon \| segmented | X | icon | icon=TopBar 용 버튼 1개, segmented=설정 화면용 3분할 |
| value | system \| light \| dark | X | system | 제어 컴포넌트로 쓸 때의 현재 값 |
| onChange | (v: "system" \| "light" \| "dark") => void | X | undefined | 없으면 내부 상태로 동작한다 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | variant=icon | 40x40 버튼, radius=--radius-md, 아이콘 20(라이트=해, 다크=달, 시스템=모니터), fg=--color-text-secondary |
| default | variant=segmented | 3개 세그먼트, height 36, bg=--color-bg-subtle, radius=--radius-md, padding 2. 선택 세그먼트에 bg=--color-bg-surface + --elevation-card 인디케이터 |
| hover | 포인터 진입 | icon: bg=--color-bg-hover, fg=--color-text-primary. segmented: 비선택 세그먼트 fg=--color-text-primary |
| pressed | `:active` | bg=--color-bg-selected. scale 변형 없음 |
| focus-visible | 키보드 포커스 | outline 2 + offset 2, color=--color-focus-ring |
| disabled | 하이드레이션 전 | 버튼을 렌더하되 `aria-disabled="true"`, opacity 유지. 클릭 무시. **폭을 그대로 유지해 레이아웃 점프를 막는다** |
| loading | 없음 | 테마 전환은 비동기 작업이 아니다. 로딩 상태를 갖지 않는다 |
| error | localStorage 접근 실패(프라이빗 모드) | 조용히 세션 한정으로 동작한다. 사용자에게 에러를 보여주지 않는다 — 테마는 실패해도 화면이 읽히기 때문이다 |

## a11y
- a11y:label — variant=icon 은 아이콘만이므로 `aria-label="테마 전환 (현재: 시스템)"` 처럼 현재 값을 포함한다. variant=segmented 는 각 세그먼트에 보이는 텍스트("시스템"/"라이트"/"다크")가 있으므로 `aria-label` 을 중복 지정하지 않는다
- a11y:focus — variant=segmented 는 라디오 그룹이므로 Tab 으로 그룹에 한 번 들어가고 좌우 화살표로 값을 옮긴다(roving tabindex). 값이 바뀌어도 포커스를 잃지 않는다
- a11y:contrast — 세그먼트 선택 라벨 `#111827/#FFFFFF`(17.74) · `#E8EDF2/#1B222B`(13.61), 비선택 라벨 `#475467/#EEF1F6`(6.79) · `#A9B4C2/#1B222B`(약 6.7). 모두 4.5:1 이상
- a11y:target — icon 40x40, segmented 각 세그먼트 최소 72x36. 인접 요소와 --space-2(8) 이상 간격
- a11y:role — variant=icon 은 `role="button"`(네이티브 `<button>`). variant=segmented 는 `role="radiogroup"` + `role="radio"` + `aria-checked`. 토글 스위치(`role="switch"`)를 쓰지 않는다 — 값이 3개라 이진 스위치로 표현할 수 없다

## responsive
- nextjs: <640 — TopBar 안에서 variant=icon 만 쓴다. 설정 화면의 segmented 는 폭 100% 로 늘어난다
- nextjs: 640~1023 — 동일
- nextjs: 1024~1279 — 동일
- nextjs: >=1280 — 설정 화면의 segmented 는 고유 폭(약 240)으로 좌측 정렬

## platform-diff
- nextjs: `<html>` 에 `data-theme` 를 stamp 하고, 값이 `system` 이면 속성을 제거해 `prefers-color-scheme` 이 결정하게 한다. 하이드레이션 깜빡임을 막는 인라인 스크립트는 구현 에이전트가 `layout.tsx` 에 넣는다(디자인 결정이 아니라 구현 세부다). `rn` 대상 없음
- motion: 세그먼트 인디케이터는 `transform: translateX` 로 --motion-duration-fast · --motion-easing-standard 이동. `prefers-reduced-motion: reduce` 면 duration 0 으로 즉시 위치를 바꾼다. 테마 색 자체는 어떤 설정에서도 트랜지션하지 않는다 — 전체 화면 색 전환은 잔상이 남는다 (AC-011)
