# component: LineChartCard
platform: nextjs
purpose: 시간에 따른 추이를 선으로 그린다 (AC-002). `chart.js` + `react-chartjs-2` 의 `<Line>` 를 Card 로 감싼 것이다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| title | string | O | — | Card 제목. 계열이 1개면 이 제목이 계열 이름 역할을 한다 |
| description | string | X | undefined | 지표 정의 보조 문구 |
| labels | string[] | O | — | x축 라벨. 날짜 문자열(이미 포맷됨) |
| series | { id: string; name: string; data: (number \| null)[]; colorToken: string }[] | O | — | 계열. `colorToken` 은 `--chart-series-N`. **앱 고정 배정을 따르며 순위로 바뀌지 않는다** |
| height | number | X | 320 | 캔버스 높이(px). 폭은 컨테이너를 채운다 |
| fill | boolean | X | false | true 면 선 아래를 --chart-fill-opacity 로 채운다. 계열 2개 이상이면 false 를 강제한다(겹침으로 값이 안 읽힌다) |
| yAxisLabel | string | X | undefined | y축 단위 설명. 축 제목으로 렌더한다 |
| showTable | boolean | X | true | 카드 푸터에 "표로 보기" 토글. 계열 3·4·5 를 쓰면 **필수 true**(라이트 서피스 3:1 미만 relief 규칙) |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | 데이터 1개 이상 | Card + 캔버스. 계열 2개 이상이면 범례 노출, 1개면 범례 없음 |
| hover | 캔버스 위 포인터 이동 | 세로 크로스헤어 1px(--chart-axis) + 툴팁. 해당 x 의 모든 계열 값을 한 번에 보여준다(`interaction.mode="index"`) |
| pressed | 없음 | 차트는 클릭 동작이 없다. 드릴다운은 이번 범위 밖이다 |
| focus-visible | 캔버스에 키보드 포커스 | outline 2 + offset 2, color=--color-focus-ring. 좌우 화살표로 x 인덱스를 이동하고 `aria-live` 로 해당 지점 값을 읽는다 |
| disabled | 없음 | 비활성 개념이 없다 |
| loading | 데이터 미도착 | Card 골격·제목·범례 자리를 유지하고 캔버스 자리를 Skeleton(높이=`height`, radius=--radius-md)으로 치환한다. 200ms 미만이면 표시하지 않는다 (AC-007) |
| error | 조회 실패 | Card 골격·제목 유지, 본문만 ErrorPanel. 문구 "차트를 불러오지 못했습니다", 재시도 버튼 1개 (AC-008) |

## Chart.js 옵션 (구현자가 추측하지 않도록 값으로 확정한다)

```
responsive: true
maintainAspectRatio: false            // 높이는 컨테이너가 결정한다
resizeDelay: 100
interaction: { mode: "index", intersect: false, axis: "x" }
animation: { duration: --motion-duration-slow(320), easing: "easeOutCubic" }
animations.colors: false              // 테마 전환 시 색은 즉시 바뀐다
transitions.active.animation.duration: --motion-duration-fast(150)

datasets[*]:
  borderWidth: --chart-line-width (2)
  borderColor: var(--chart-series-N)
  backgroundColor: fill ? color-mix(var(--chart-series-N), transparent, --chart-fill-opacity) : "transparent"
  pointRadius: --chart-point-radius (0)
  pointHoverRadius: 4
  pointHitRadius: 12                  // 마크보다 큰 히트 영역
  pointBackgroundColor: var(--chart-surface)
  pointBorderColor: var(--chart-series-N)
  pointBorderWidth: 2
  tension: 0.3
  spanGaps: false                     // null 은 끊어 그린다. 결측을 보간하지 않는다
  borderJoinStyle: "round"

scales.x:
  display: true
  grid: { display: false }            // 세로 격자선 없음
  border: { color: var(--chart-axis), width: 1 }
  ticks: { color: var(--chart-tick-label), font: { size: 12 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }

scales.y:
  display: true
  beginAtZero: true
  grid: { color: var(--chart-grid), lineWidth: 1, drawTicks: false }
  border: { display: false }          // y축 선은 그리지 않는다. 격자선이 대신한다
  ticks: { color: var(--chart-tick-label), font: { size: 12 }, padding: 8, maxTicksLimit: 5, callback: 축약 포맷(1.2k) }
  title: { display: !!yAxisLabel, text: yAxisLabel, color: var(--chart-tick-label), font: { size: 12 } }

plugins.legend:
  display: series.length >= 2
  position: "top"
  align: "end"
  labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, pointStyle: "circle",
            color: var(--color-text-secondary), font: { size: 12 }, padding: 16 }

plugins.tooltip:
  enabled: true
  mode: "index"
  intersect: false
  backgroundColor: var(--chart-tooltip-bg)
  titleColor: var(--chart-tooltip-text)
  bodyColor: var(--chart-tooltip-text)
  borderWidth: 0
  cornerRadius: --radius-md (8)
  padding: 12
  displayColors: true
  boxWidth: 8, boxHeight: 8, usePointStyle: true
  titleFont: { size: 12 }, bodyFont: { size: 14 }

plugins.title: display: false          // 제목은 Card 헤더가 갖는다. 캔버스 안에 그리지 않는다
```

## a11y
- a11y:label — `<canvas>` 에 `role="img"` + `aria-label="<title>. <계열 수>개 계열, <기간> 추이."`. 캔버스 내부 텍스트는 스크린리더가 읽지 못하므로 `showTable` 토글이 여는 표(`<table>`)가 실제 대체 수단이다
- a11y:focus — 캔버스는 `tabindex="0"`. 좌우 화살표로 x 인덱스 이동, Home/End 로 처음/끝. 이동할 때마다 시각적으로는 툴팁을, 보조기기에는 `aria-live="polite"` 로 "<날짜>, <계열명> <값>" 을 읽는다. "표로 보기" 토글은 캔버스 다음 포커스 대상이다
- a11y:contrast — 계열 1(weather) `#2A78D6/#FFFFFF`(4.42) · `#3987E5/#141A21`(4.81), 계열 2(stamp) `#EB6834/#FFFFFF`(3.20) · `#D95926/#141A21`(4.51) 로 3:1 이상. **계열 3·4·5 는 라이트에서 2.82/2.17/2.69 로 3:1 미만이므로 `showTable=true` 와 범례 노출을 강제한다**(dataviz relief 규칙). 툴팁 `#FFFFFF/#111827`(17.74) · `#E8EDF2/#1B222B`(13.61)
- a11y:target — 포인트 히트 영역 `pointHitRadius: 12`(=24px 지름)로 24x24 기준을 만족한다. 범례 항목은 클릭 토글을 쓰지 않으므로 타깃 대상이 아니며, "표로 보기" 토글은 높이 32 + 좌우 --space-3
- a11y:role — `role="img"` 캔버스 + 별도 `<table>` 대체. 계열 식별을 색만으로 하지 않는다 — 범례 + 툴팁의 계열명 텍스트가 항상 함께 있다

## responsive
- nextjs: <640 — height 220, `maxTicksLimit: 4`, 범례 position="bottom" align="start"
- nextjs: 640~1023 — height 260, `maxTicksLimit: 6`
- nextjs: 1024~1279 — height 300
- nextjs: >=1280 — height=`height` prop(기본 320), 전체 폭

## platform-diff
- nextjs: `react-chartjs-2` 의 `<Line>` 를 `"use client"` 경계 안에서 렌더한다. CSS 변수는 캔버스가 읽지 못하므로 `getComputedStyle` 로 해석해 옵션에 주입하고, 테마 변경 시 `chart.update("none")` 으로 애니메이션 없이 다시 칠한다. `rn` 대상 없음
- motion: 초기 그리기 duration = --motion-duration-slow. `prefers-reduced-motion: reduce` 면 `animation: false` 와 `transitions.active.animation.duration: 0` 을 준다. 데이터는 즉시 최종 상태로 그려진다 (AC-011)
