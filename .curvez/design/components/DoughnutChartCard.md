# component: DoughnutChartCard
platform: nextjs
purpose: 전체 대비 구성 비율을 보여준다 (AC-004). `chart.js` + `react-chartjs-2` 의 `<Doughnut>` 을 Card 로 감싼 것이다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| title | string | O | — | Card 제목 |
| description | string | X | undefined | 보조 문구 |
| slices | { id: string; name: string; value: number; colorToken: string }[] | O | — | 조각. **최대 6개.** 7개 이상이면 상위 5개 + "기타" 로 접는다 |
| centerLabel | string | X | undefined | 도넛 가운데 표시할 총계 라벨. 예 "총 세션" |
| centerValue | string | X | undefined | 가운데 표시할 값. 이미 포맷된 문자열 |
| height | number | X | 280 | 캔버스 높이(px) |
| showTable | boolean | X | true | 카드 푸터 "표로 보기" 토글. 조각이 3개를 넘으면 계열 3·4·5 가 들어오므로 필수 true |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | 조각 1개 이상 | 도넛 + 우측(또는 하단) 범례. 조각 사이는 --chart-segment-gap(2)만큼 서피스 색으로 갈린다. 가운데에 centerLabel/centerValue |
| hover | 조각 위 포인터 | 해당 조각만 바깥으로 4px 밀려나고(`hoverOffset: 4`) 툴팁에 "이름 · 값 · 비율%" 을 보여준다. 다른 조각은 그대로 둔다 |
| pressed | 없음 | 클릭 동작 없음. 범례 클릭으로 조각을 끄는 기본 동작도 비활성화한다(합계가 100%가 아니게 되어 오독을 만든다) |
| focus-visible | 캔버스 포커스 | outline 2 + offset 2, color=--color-focus-ring. 좌우 화살표로 조각 이동 |
| disabled | 없음 | 비활성 개념 없음 |
| loading | 데이터 미도착 | Card 골격 유지, 캔버스 자리를 원형 Skeleton(지름 = height - 32, radius=--radius-pill)으로 치환하고 범례 자리에 Skeleton 행 3개. 200ms 미만이면 표시하지 않는다 (AC-007) |
| error | 조회 실패 | Card 골격·제목 유지, 본문만 ErrorPanel. 문구 "차트를 불러오지 못했습니다", 재시도 버튼 1개 (AC-008) |

## Chart.js 옵션 (값으로 확정)

```
responsive: true
maintainAspectRatio: false
cutout: --chart-doughnut-cutout ("68%")
rotation: -90                         // 12시 방향에서 시작
circumference: 360
layout.padding: 8                     // hoverOffset 이 잘리지 않게
interaction: { mode: "nearest", intersect: true }
animation: { animateRotate: true, animateScale: false, duration: --motion-duration-slow(320), easing: "easeOutCubic" }
transitions.active.animation.duration: --motion-duration-fast(150)

datasets[0]:
  backgroundColor: slices.map(s => var(s.colorToken))
  borderColor: var(--chart-surface)
  borderWidth: --chart-segment-gap (2)
  borderRadius: 0                     // 조각 끝은 각지게. 라운드는 인접 조각과의 경계를 흐린다
  hoverOffset: 4
  hoverBorderColor: var(--chart-surface)
  spacing: 0                          // 간격은 borderWidth 로만 만든다(이중 간격 금지)

plugins.legend:
  display: true                       // 조각은 항상 2개 이상이므로 범례를 항상 둔다
  position: ">=1280 이면 'right', 그 미만이면 'bottom'"
  align: "center"
  onClick: null                       // 조각 토글 비활성화
  labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, pointStyle: "circle",
            color: var(--color-text-secondary), font: { size: 12 }, padding: 12 }

plugins.tooltip:
  enabled: true, mode: "nearest", intersect: true
  backgroundColor: var(--chart-tooltip-bg)
  titleColor / bodyColor: var(--chart-tooltip-text)
  borderWidth: 0, cornerRadius: 8, padding: 12
  displayColors: true, boxWidth: 8, boxHeight: 8, usePointStyle: true
  callbacks.label: "<이름>: <값> (<비율 소수 1자리>%)"

plugins.title: display: false          // 제목은 Card 헤더가 갖는다

// 가운데 라벨은 Chart.js 플러그인이 아니라 캔버스 위에 겹친 절대배치 DOM 으로 그린다.
// 이유: 캔버스에 그린 텍스트는 스크린리더가 읽지 못하고 폰트 렌더링이 UI 와 어긋난다.
//   centerValue: --font-size-heading(24) / --font-weight-bold / --color-text-primary
//   centerLabel: --font-size-body-sm(14) / --color-text-secondary
//   pointer-events: none
```

## a11y
- a11y:label — `<canvas role="img" aria-label="<title>. <조각 수>개 항목의 구성 비율.">`. 가운데 라벨은 DOM 텍스트라 그대로 읽힌다. 값 접근은 "표로 보기" 가 여는 `<table>`(이름·값·비율 3열)이 담당한다
- a11y:focus — 캔버스 `tabindex="0"`, 좌우 화살표로 조각 이동, `aria-live="polite"` 로 "<이름> <값>, 전체의 <비율>퍼센트" 를 읽는다. "표로 보기" 토글이 다음 포커스 대상. 범례는 클릭 동작이 없으므로 포커스 대상이 아니다
- a11y:contrast — 조각 색과 --chart-surface 대비: 계열 1 `#2A78D6/#FFFFFF`(4.42) · `#3987E5/#141A21`(4.81), 계열 2 `#EB6834/#FFFFFF`(3.20) · `#D95926/#141A21`(4.51). **계열 3·4·5 는 라이트에서 3:1 미만이라 `showTable=true` 와 범례 노출이 필수다.** 인접 조각은 --chart-segment-gap 서피스 간격으로도 갈린다. 가운데 값 `#111827/#FFFFFF`(17.74) · `#E8EDF2/#141A21`(14.86)
- a11y:target — 조각 히트 영역은 도넛 링 두께(=반지름 x 32%, height 280 기준 약 39px)로 24px 을 넘는다. `cutout` 을 68% 보다 키우지 않는다 — 링이 얇아지면 타깃이 무너진다. "표로 보기" 토글 높이 32
- a11y:role — `role="img"` 캔버스 + `<table>` 대체. 범례 텍스트가 항상 있어 색만으로 조각을 식별하지 않는다

## responsive
- nextjs: <640 — height 220, 범례 position="bottom", 가운데 값 --font-size-title(20)
- nextjs: 640~1023 — height 240, 범례 "bottom"
- nextjs: 1024~1279 — height 260, 범례 "bottom"
- nextjs: >=1280 — height=`height` prop(기본 280), 범례 "right"

## platform-diff
- nextjs: `react-chartjs-2` 의 `<Doughnut>` 을 `"use client"` 경계에서 렌더. CSS 변수는 `getComputedStyle` 로 해석해 주입하고 테마 변경 시 `chart.update("none")`. 가운데 라벨은 `position: absolute` DOM. `rn` 대상 없음
- motion: `animateRotate: true` 로 12시부터 시계방향으로 그려진다. duration = --motion-duration-slow. `prefers-reduced-motion: reduce` 면 `animation: false` 로 완성된 도넛을 즉시 그리고 `hoverOffset` 도 0 으로 만든다 (AC-011)
