"use client";

import {
  CategoryScale,
  Chart,
  Filler,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
} from "chart.js";
import type { ChartData, ChartOptions } from "chart.js";
import { useId, useRef, useState } from "react";
import { Line } from "react-chartjs-2";

import { Card } from "@/presentation/components/Card";
import { ErrorPanel } from "@/presentation/components/ErrorPanel";
import { Skeleton } from "@/presentation/components/Skeleton";
import type { CssVarStyle, LineSeries } from "@/presentation/components/types";
import { ChartTableToggle } from "@/presentation/charts/ChartTableToggle";
import { formatCompact, useChartTheme, withAlpha } from "@/presentation/charts/chart-theme";
import { useMediaQuery } from "@/presentation/hooks/use-media-query";
import { usePrefersReducedMotion } from "@/presentation/hooks/use-prefers-reduced-motion";

/**
 * Chart.js v4 는 트리셰이킹 방식이라 쓰는 컨트롤러·요소·스케일·플러그인을 직접 등록해야 한다.
 * 빠뜨리면 런타임에 `"category" is not a registered scale` 로 터진다.
 */
Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const ANIMATION_DURATION = 320; // --motion-duration-slow
const ACTIVE_TRANSITION = 150; // --motion-duration-fast

export interface LineChartCardProps {
  /** Card 제목. 계열이 1개면 이 제목이 계열 이름 역할을 한다 */
  title: string;
  /** 지표 정의 보조 문구 */
  description?: string;
  /** x축 라벨. 날짜 문자열(이미 포맷됨) */
  labels: string[];
  /** 계열. `colorToken` 은 `--chart-series-N` 이며 앱 고정 배정을 따른다 */
  series: LineSeries[];
  /** 캔버스 높이(px). 폭은 컨테이너를 채운다 */
  height?: number;
  /** true 면 선 아래를 --chart-fill-opacity 로 채운다. 계열 2개 이상이면 강제로 false */
  fill?: boolean;
  /** y축 단위 설명 */
  yAxisLabel?: string;
  /** 카드 푸터의 "표로 보기" 토글. 계열 3·4·5 를 쓰면 필수 true */
  showTable?: boolean;
  /** states 표의 loading / error */
  state?: "default" | "loading" | "error";
  /** state="error" 의 재시도 */
  onRetry?: () => void;
  className?: string;
}

/**
 * 시간에 따른 추이를 선으로 그린다 (AC-002).
 *
 * 색은 CSS 변수를 그대로 넘길 수 없어 `useChartTheme()` 이 `getComputedStyle` 로 읽은
 * 실제 값을 옵션에 주입한다. 테마가 바뀌면 값이 갱신되고 react-chartjs-2 가
 * 새 옵션으로 차트를 다시 칠한다(`animations.colors: false` 라 색은 즉시 바뀐다).
 */
export function LineChartCard({
  title,
  description,
  labels,
  series,
  height = 320,
  fill = false,
  yAxisLabel,
  showTable = true,
  state = "default",
  onRetry,
  className,
}: LineChartCardProps) {
  const theme = useChartTheme();
  const reduced = usePrefersReducedMotion();
  const isNarrow = useMediaQuery("(max-width: 639px)");
  const isMid = useMediaQuery("(min-width: 640px) and (max-width: 1023px)");
  const [tableOpen, setTableOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const chartRef = useRef<Chart<"line", (number | null)[], string> | null>(null);
  const tableId = useId();

  const heights: CssVarStyle = {
    "--ui-chart-h-sm": "220px",
    "--ui-chart-h-md": "260px",
    "--ui-chart-h-lg": "300px",
    "--ui-chart-h-xl": `${height}px`,
  };

  if (state === "error") {
    return (
      <Card title={title} description={description} className={className}>
        <ErrorPanel title="차트를 불러오지 못했습니다" onRetry={onRetry} />
      </Card>
    );
  }

  // `theme.ready` 가 false = CSS 변수를 아직 못 읽었다(= 첫 클라이언트 렌더 전).
  // 그 전에 canvas 를 마운트하면 Chart.js 가 DOM 에 붙지 않은 canvas 를 잡는다.
  if (state === "loading" || !theme.ready) {
    const skeletonHeight = isNarrow ? 220 : isMid ? 260 : height;
    return (
      <Card title={title} description={description} className={className}>
        <div aria-busy="true">
          <Skeleton width="100%" height={skeletonHeight} />
        </div>
      </Card>
    );
  }

  // 계열이 2개 이상이면 겹침으로 값이 안 읽힌다. 채우기를 강제로 끈다
  const effectiveFill = fill && series.length < 2;
  const showLegend = series.length >= 2;
  const maxTicks = isNarrow ? 4 : isMid ? 6 : 8;

  const data: ChartData<"line", (number | null)[], string> = {
    labels,
    datasets: series.map((entry) => {
      const color = theme.color(entry.colorToken);
      return {
        label: entry.name,
        data: entry.data,
        borderWidth: theme.lineWidth,
        borderColor: color,
        backgroundColor: effectiveFill ? withAlpha(color, theme.fillOpacity) : "transparent",
        fill: effectiveFill ? "origin" : false,
        pointRadius: theme.pointRadius,
        pointHoverRadius: 4,
        pointHitRadius: 12,
        pointBackgroundColor: theme.surface,
        pointBorderColor: color,
        pointBorderWidth: 2,
        tension: 0.3,
        spanGaps: false, // null 은 끊어 그린다. 결측을 보간하지 않는다
        borderJoinStyle: "round",
      };
    }),
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    // resizeDelay 를 두지 않는다(0).
    // Chart.js 는 이 값으로 리사이즈 업데이트를 지연시키는데(`_doResize = throttled(mode => this.update(mode), resizeDelay)`),
    // 그 지연 창 안에서 canvas 가 DOM 에서 떨어지면 뒤늦게 실행된 update() 가
    // bindResponsiveEvents() → detached() → getMaximumSize() 로 내려가
    // canvas.parentNode 가 null 이라 TypeError 로 죽는다.
    resizeDelay: 0,
    interaction: { mode: "index", intersect: false, axis: "x" },
    animation: reduced ? false : { duration: ANIMATION_DURATION, easing: "easeOutCubic" },
    animations: { colors: false },
    transitions: { active: { animation: { duration: reduced ? 0 : ACTIVE_TRANSITION } } },
    scales: {
      x: {
        display: true,
        grid: { display: false },
        border: { color: theme.axis, width: 1 },
        ticks: {
          color: theme.tick,
          font: { size: 12 },
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: maxTicks,
        },
      },
      y: {
        display: true,
        beginAtZero: true,
        grid: { color: theme.grid, lineWidth: 1, drawTicks: false },
        border: { display: false },
        ticks: {
          color: theme.tick,
          font: { size: 12 },
          padding: 8,
          maxTicksLimit: 5,
          callback: (tickValue) => formatCompact(Number(tickValue)),
        },
        title: {
          display: yAxisLabel !== undefined,
          text: yAxisLabel ?? "",
          color: theme.tick,
          font: { size: 12 },
        },
      },
    },
    plugins: {
      legend: {
        display: showLegend,
        position: isNarrow ? "bottom" : "top",
        align: isNarrow ? "start" : "end",
        labels: {
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
          pointStyle: "circle",
          color: theme.legendText,
          font: { size: 12 },
          padding: 16,
        },
      },
      tooltip: {
        enabled: true,
        mode: "index",
        intersect: false,
        backgroundColor: theme.tooltipBg,
        titleColor: theme.tooltipText,
        bodyColor: theme.tooltipText,
        borderWidth: 0,
        cornerRadius: 8,
        padding: 12,
        displayColors: true,
        boxWidth: 8,
        boxHeight: 8,
        usePointStyle: true,
        titleFont: { size: 12 },
        bodyFont: { size: 14 },
      },
      title: { display: false }, // 제목은 Card 헤더가 갖는다
    },
  };

  const moveActive = (next: number) => {
    if (labels.length === 0) return;
    const index = Math.max(0, Math.min(next, labels.length - 1));
    setActiveIndex(index);
    const chart = chartRef.current;
    if (chart === null) return;
    const elements = series.map((_, datasetIndex) => ({ datasetIndex, index }));
    chart.setActiveElements(elements);
    chart.tooltip?.setActiveElements(elements, { x: 0, y: 0 });
    chart.update();
  };

  const announcement =
    activeIndex === null
      ? ""
      : `${labels[activeIndex]}, ${series
          .map((entry) => `${entry.name} ${entry.data[activeIndex] ?? "값 없음"}`)
          .join(", ")}`;

  return (
    <Card
      title={title}
      description={description}
      className={className}
      footer={
        showTable ? (
          <>
            <ChartTableToggle
              open={tableOpen}
              onToggle={() => setTableOpen((value) => !value)}
              controls={tableId}
            />
            {tableOpen ? (
              <div className="ui-chart__table-wrap">
                <table id={tableId} className="ui-chart__table">
                  <caption className="sr-only">{title} 데이터 표</caption>
                  <thead>
                    <tr>
                      <th scope="col">시점</th>
                      {series.map((entry) => (
                        <th key={entry.id} scope="col">
                          {entry.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {labels.map((label, index) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        {series.map((entry) => (
                          <td key={entry.id}>{entry.data[index] ?? "—"}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </>
        ) : undefined
      }
    >
      <div className="ui-chart" style={heights}>
        <Line
          ref={chartRef}
          data={data}
          options={options}
          role="img"
          aria-label={`${title}. ${series.length}개 계열, ${labels.length}개 시점 추이.`}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              moveActive((activeIndex ?? -1) + 1);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              moveActive((activeIndex ?? 1) - 1);
            } else if (event.key === "Home") {
              event.preventDefault();
              moveActive(0);
            } else if (event.key === "End") {
              event.preventDefault();
              moveActive(labels.length - 1);
            }
          }}
        />
      </div>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </Card>
  );
}
