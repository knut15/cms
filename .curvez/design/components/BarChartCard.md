# component: BarChartCard
platform: nextjs
purpose: 범주 간 크기를 막대로 비교한다. `chart.js` + `react-chartjs-2` 의 `<Bar>` 를 Card 로 감싼 것이다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| title | string | O | — | Card 제목 |
| description | string | X | undefined | 보조 문구 |
| labels | string[] | O | — | 범주 라벨(앱 이름·요일 등) |
| series | { id: string; name: string; data: number[]; colorToken: string }[] | O | — | 계열. 1개면 모든 막대가 같은 색(--chart-series-1)이고 범례가 없다 |
| orientation | vertical \| horizontal | X | vertical | 라벨이 6개를 넘거나 라벨이 길면 horizontal |
| height | number | X | 280 | 캔버스 높이(px) |
| stacked | boolean | X | false | true 면 누적. 누적 세그먼트 사이에 --chart-segment-gap(2) 서피스 간격을 둔다 |
| showTable | boolean | X | true | 카드 푸터 "표로 보기" 토글. 계열 3·4·5 를 쓰면 필수 true |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | 데이터 1개 이상 | Card + 캔버스. 막대 데이터 끝만 --chart-bar-radius(4)로 둥글고 베이스라인 쪽은 각지다 |
| hover | 막대 위 포인터 | 해당 막대만 툴팁(`interaction.mode="nearest"`). 다른 막대는 그대로 둔다 — dim 처리하지 않는다 |
| pressed | 없음 | 클릭 동작 없음 |
| focus-visible | 캔버스 포커스 | outline 2 + offset 2, color=--color-focus-ring. 좌우 화살표로 막대 이동 |
| disabled | 없음 | 비활성 개념 없음 |
| loading | 데이터 미도착 | Card 골격 유지, 캔버스 자리를 Skeleton(높이=`height`)으로 치환. 200ms 미만이면 표시하지 않는다 (AC-007) |
| error | 조회 실패 | Card 골격·제목 유지, 본문만 ErrorPanel. 문구 "차트를 불러오지 못했습니다", 재시도 버튼 1개 (AC-008) |

## Chart.js 옵션 (값으로 확정)

```
responsive: true
maintainAspectRatio: false
indexAxis: orientation === "horizontal" ? "y" : "x"
interaction: { mode: "nearest", intersect: true }
animation: { duration: --motion-duration-slow(320), easing: "easeOutCubic" }
transitions.active.animation.duration: --motion-duration-fast(150)

datasets[*]:
  backgroundColor: var(--chart-series-N)
  borderColor: var(--chart-surface)
  borderWidth: stacked ? --chart-segment-gap (2) : 0   // 누적 세그먼트 사이 서피스 간격
  borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 }   // horizontal 이면 우측 두 모서리만 4
  borderSkipped: "start"              // 베이스라인 쪽은 각지게
  barPercentage: 0.7
  categoryPercentage: 0.8             // 인접 막대 사이 시각적 간격 확보
  maxBarThickness: 48
  hoverBackgroundColor: 동일 색 (dim/밝기 변화 없음)

scales.x (vertical 기준):
  stacked: stacked
  grid: { display: false }
  border: { color: var(--chart-axis), width: 1 }
  ticks: { color: var(--chart-tick-label), font: { size: 12 }, maxRotation: 0, autoSkip: false }

scales.y (vertical 기준):
  stacked: stacked
  beginAtZero: true                   // 막대는 언제나 0에서 시작한다. 잘린 축은 금지
  grid: { color: var(--chart-grid), lineWidth: 1, drawTicks: false }
  border: { display: false }
  ticks: { color: var(--chart-tick-label), font: { size: 12 }, padding: 8, maxTicksLimit: 5, callback: 축약 포맷 }

plugins.legend:
  display: series.length >= 2
  position: "top", align: "end"
  labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, pointStyle: "rect",
            color: var(--color-text-secondary), font: { size: 12 }, padding: 16 }

plugins.tooltip:
  enabled: true, mode: "nearest", intersect: true
  backgroundColor: var(--chart-tooltip-bg)
  titleColor / bodyColor: var(--chart-tooltip-text)
  borderWidth: 0, cornerRadius: 8, padding: 12
  displayColors: true, boxWidth: 8, boxHeight: 8, usePointStyle: true
  titleFont: { size: 12 }, bodyFont: { size: 14 }

plugins.title: display: false          // 제목은 Card 헤더가 갖는다
plugins.datalabels: 사용하지 않는다     // 모든 막대에 숫자를 찍지 않는다. 값은 툴팁과 표 보기로 읽는다
```

## a11y
- a11y:label — `<canvas role="img" aria-label="<title>. <범주 수>개 범주 비교.">`. 실제 값 접근은 "표로 보기" 가 여는 `<table>` 이 담당한다
- a11y:focus — 캔버스 `tabindex="0"`, 좌우(vertical)/상하(horizontal) 화살표로 막대 이동, `aria-live="polite"` 로 "<범주>, <계열명> <값>" 을 읽는다. "표로 보기" 토글이 다음 포커스 대상
- a11y:contrast — 계열 1 `#2A78D6/#FFFFFF`(4.42) · `#3987E5/#141A21`(4.81), 계열 2 `#EB6834/#FFFFFF`(3.20) · `#D95926/#141A21`(4.51). 계열 3·4·5 는 라이트 3:1 미만이므로 `showTable=true` + 범례 노출을 강제한다. 툴팁 대비 17.74 / 13.61
- a11y:target — 막대 히트 영역은 막대 폭(최소 24) x 전체 높이. 폭이 24 미만이 되면 `orientation="horizontal"` 로 바꾼다. "표로 보기" 토글 높이 32
- a11y:role — `role="img"` 캔버스 + `<table>` 대체. 계열 2개 이상이면 범례가 항상 있어 색만으로 식별하지 않는다

## responsive
- nextjs: <640 — height 200, `orientation="horizontal"` 강제(라벨이 겹친다), 범례 position="bottom"
- nextjs: 640~1023 — height 240
- nextjs: 1024~1279 — height 260
- nextjs: >=1280 — height=`height` prop(기본 280)

## platform-diff
- nextjs: `react-chartjs-2` 의 `<Bar>` 를 `"use client"` 경계에서 렌더. CSS 변수는 `getComputedStyle` 로 해석해 주입하고 테마 변경 시 `chart.update("none")`. `rn` 대상 없음
- motion: 막대는 높이 0 에서 자란다(`animation.y.from: baseline`). duration = --motion-duration-slow. `prefers-reduced-motion: reduce` 면 `animation: false` 로 즉시 최종 높이로 그린다 (AC-011)
