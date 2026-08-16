"use client";

import {
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";
import type { ChartData, ChartOptions } from "chart.js";
import { useId, useRef, useState } from "react";
import { Bar } from "react-chartjs-2";

import { Card } from "@/presentation/components/Card";
import { ErrorPanel } from "@/presentation/components/ErrorPanel";
import { Skeleton } from "@/presentation/components/Skeleton";
import type { BarSeries, CssVarStyle } from "@/presentation/components/types";
import { ChartTableToggle } from "@/presentation/charts/ChartTableToggle";
import { formatCompact, useChartTheme } from "@/presentation/charts/chart-theme";
import { useMediaQuery } from "@/presentation/hooks/use-media-query";
import { usePrefersReducedMotion } from "@/presentation/hooks/use-prefers-reduced-motion";

Chart.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const ANIMATION_DURATION = 320; // --motion-duration-slow
const ACTIVE_TRANSITION = 150; // --motion-duration-fast

export interface BarChartCardProps {
  /** Card 제목 */
  title: string;
  /** 보조 문구 */
  description?: string;
  /** 범주 라벨(앱 이름·요일 등) */
  labels: string[];
  /** 계열. 1개면 모든 막대가 같은 색이고 범례가 없다 */
  series: BarSeries[];
  /** 라벨이 6개를 넘거나 길면 horizontal */
  orientation?: "vertical" | "horizontal";
  /** 캔버스 높이(px) */
  height?: number;
  /** true 면 누적. 세그먼트 사이에 --chart-segment-gap 서피스 간격을 둔다 */
  stacked?: boolean;
  /** 카드 푸터 "표로 보기" 토글. 계열 3·4·5 를 쓰면 필수 true */
  showTable?: boolean;
  /** states 표의 loading / error */
  state?: "default" | "loading" | "error";
  /** state="error" 의 재시도 */
  onRetry?: () => void;
  className?: string;
}

/**
 * 범주 간 크기를 막대로 비교한다.
 *
 * 막대는 언제나 0에서 시작한다 — 잘린 축은 금지다.
 * 모든 막대에 숫자를 찍지 않는다(datalabels 를 쓰지 않는다). 값은 툴팁과 표 보기로 읽는다.
 */
export function BarChartCard({
  title,
  description,
  labels,
  series,
  orientation = "vertical",
  height = 280,
  stacked = false,
  showTable = true,
  state = "default",
  onRetry,
  className,
}: BarChartCardProps) {
  const theme = useChartTheme();
  const reduced = usePrefersReducedMotion();
  const isNarrow = useMediaQuery("(max-width: 639px)");
  const isMid = useMediaQuery("(min-width: 640px) and (max-width: 1023px)");
  const [tableOpen, setTableOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const chartRef = useRef<Chart<"bar", number[], string> | null>(null);
  const tableId = useId();

  const heights: CssVarStyle = {
    "--ui-chart-h-sm": "200px",
    "--ui-chart-h-md": "240px",
    "--ui-chart-h-lg": "260px",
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
    const skeletonHeight = isNarrow ? 200 : isMid ? 240 : height;
    return (
      <Card title={title} description={description} className={className}>
        <div aria-busy="true">
          <Skeleton width="100%" height={skeletonHeight} />
        </div>
      </Card>
    );
  }

  // <640 은 라벨이 겹치므로 horizontal 을 강제한다
  const horizontal = isNarrow || orientation === "horizontal";
  const showLegend = series.length >= 2;
  const radius = theme.barRadius;

  const data: ChartData<"bar", number[], string> = {
    labels,
    datasets: series.map((entry) => {
      const color = theme.color(entry.colorToken);
      return {
        label: entry.name,
        data: entry.data,
        backgroundColor: color,
        hoverBackgroundColor: color, // dim/밝기 변화 없음
        borderColor: theme.surface,
        borderWidth: stacked ? theme.segmentGap : 0,
        borderRadius: horizontal
          ? { topLeft: 0, topRight: radius, bottomLeft: 0, bottomRight: radius }
          : { topLeft: radius, topRight: radius, bottomLeft: 0, bottomRight: 0 },
        borderSkipped: "start", // 베이스라인 쪽은 각지게
        barPercentage: 0.7,
        categoryPercentage: 0.8,
        maxBarThickness: 48,
      };
    }),
  };

  const categoryScale = {
    stacked,
    grid: { display: false },
    border: { color: theme.axis, width: 1 },
    ticks: {
      color: theme.tick,
      font: { size: 12 },
      maxRotation: 0,
      autoSkip: false,
    },
  };

  const valueScale = {
    stacked,
    beginAtZero: true,
    grid: { color: theme.grid, lineWidth: 1, drawTicks: false },
    border: { display: false },
    ticks: {
      color: theme.tick,
      font: { size: 12 },
      padding: 8,
      maxTicksLimit: 5,
      callback: (tickValue: string | number) => formatCompact(Number(tickValue)),
    },
  };

  const options: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    // resizeDelay 를 두지 않는다(0).
    // Chart.js 는 이 값으로 리사이즈 업데이트를 지연시키는데(`_doResize = throttled(mode => this.update(mode), resizeDelay)`),
    // 그 지연 창 안에서 canvas 가 DOM 에서 떨어지면 뒤늦게 실행된 update() 가
    // bindResponsiveEvents() → detached() → getMaximumSize() 로 내려가
    // canvas.parentNode 가 null 이라 TypeError 로 죽는다.
    resizeDelay: 0,
    indexAxis: horizontal ? "y" : "x",
    interaction: { mode: "nearest", intersect: true },
    animation: reduced ? false : { duration: ANIMATION_DURATION, easing: "easeOutCubic" },
    animations: { colors: false },
    transitions: { active: { animation: { duration: reduced ? 0 : ACTIVE_TRANSITION } } },
    scales: horizontal
      ? { y: categoryScale, x: valueScale }
      : { x: categoryScale, y: valueScale },
    plugins: {
      legend: {
        display: showLegend,
        position: isNarrow ? "bottom" : "top",
        align: "end",
        labels: {
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
          pointStyle: "rect",
          color: theme.legendText,
          font: { size: 12 },
          padding: 16,
        },
      },
      tooltip: {
        enabled: true,
        mode: "nearest",
        intersect: true,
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
      title: { display: false },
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

  const forward = horizontal ? "ArrowDown" : "ArrowRight";
  const backward = horizontal ? "ArrowUp" : "ArrowLeft";

  const announcement =
    activeIndex === null
      ? ""
      : `${labels[activeIndex]}, ${series
          .map((entry) => `${entry.name} ${entry.data[activeIndex]}`)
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
                      <th scope="col">범주</th>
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
                          <td key={entry.id}>{entry.data[index]}</td>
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
        <Bar
          ref={chartRef}
          data={data}
          options={options}
          role="img"
          aria-label={`${title}. ${labels.length}개 범주 비교.`}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === forward) {
              event.preventDefault();
              moveActive((activeIndex ?? -1) + 1);
            } else if (event.key === backward) {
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
