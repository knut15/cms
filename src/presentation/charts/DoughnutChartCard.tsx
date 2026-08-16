"use client";

import { ArcElement, Chart, Tooltip, Legend } from "chart.js";
import type { ChartData, ChartOptions, TooltipItem } from "chart.js";
import { useId, useRef, useState } from "react";
import { Doughnut } from "react-chartjs-2";

import { Card } from "@/presentation/components/Card";
import { ErrorPanel } from "@/presentation/components/ErrorPanel";
import { Skeleton } from "@/presentation/components/Skeleton";
import type { CssVarStyle, DoughnutSlice } from "@/presentation/components/types";
import { ChartTableToggle } from "@/presentation/charts/ChartTableToggle";
import { useChartTheme } from "@/presentation/charts/chart-theme";
import { useMediaQuery } from "@/presentation/hooks/use-media-query";
import { usePrefersReducedMotion } from "@/presentation/hooks/use-prefers-reduced-motion";

Chart.register(ArcElement, Tooltip, Legend);

const ANIMATION_DURATION = 320; // --motion-duration-slow
const ACTIVE_TRANSITION = 150; // --motion-duration-fast

export interface DoughnutChartCardProps {
  /** Card 제목 */
  title: string;
  /** 보조 문구 */
  description?: string;
  /** 조각. **최대 6개.** 7개 이상이면 호출부가 상위 5개 + "기타" 로 접는다 */
  slices: DoughnutSlice[];
  /** 도넛 가운데 표시할 총계 라벨 */
  centerLabel?: string;
  /** 가운데 표시할 값. 이미 포맷된 문자열 */
  centerValue?: string;
  /** 캔버스 높이(px) */
  height?: number;
  /** 카드 푸터 "표로 보기" 토글. 조각이 3개를 넘으면 필수 true */
  showTable?: boolean;
  /** states 표의 loading / error */
  state?: "default" | "loading" | "error";
  /** state="error" 의 재시도 */
  onRetry?: () => void;
  className?: string;
}

/**
 * 전체 대비 구성 비율을 보여준다 (AC-004).
 *
 * 가운데 라벨은 Chart.js 플러그인이 아니라 **캔버스 위에 겹친 절대배치 DOM** 으로 그린다.
 * 캔버스에 그린 텍스트는 스크린리더가 읽지 못하고 폰트 렌더링이 UI 와 어긋나기 때문이다.
 *
 * 범례 클릭으로 조각을 끄는 기본 동작을 비활성화한다(`onClick: null`) —
 * 합계가 100%가 아니게 되어 오독을 만든다.
 */
export function DoughnutChartCard({
  title,
  description,
  slices,
  centerLabel,
  centerValue,
  height = 280,
  showTable = true,
  state = "default",
  onRetry,
  className,
}: DoughnutChartCardProps) {
  const theme = useChartTheme();
  const reduced = usePrefersReducedMotion();
  const isNarrow = useMediaQuery("(max-width: 639px)");
  const isMid = useMediaQuery("(min-width: 640px) and (max-width: 1023px)");
  const isWide = useMediaQuery("(min-width: 1280px)");
  const [tableOpen, setTableOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const chartRef = useRef<Chart<"doughnut", number[], string> | null>(null);
  const tableId = useId();

  const heights: CssVarStyle = {
    "--ui-chart-h-sm": "220px",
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
    const skeletonHeight = isNarrow ? 220 : isMid ? 240 : height;
    return (
      <Card title={title} description={description} className={className}>
        <div aria-busy="true">
          <Skeleton width={skeletonHeight - 32} height={skeletonHeight - 32} shape="circle" />
          <Skeleton width="60%" height={16} shape="text" lines={3} />
        </div>
      </Card>
    );
  }

  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const percent = (value: number) => (total === 0 ? 0 : (value / total) * 100);

  const data: ChartData<"doughnut", number[], string> = {
    labels: slices.map((slice) => slice.name),
    datasets: [
      {
        data: slices.map((slice) => slice.value),
        backgroundColor: slices.map((slice) => theme.color(slice.colorToken)),
        borderColor: theme.surface,
        borderWidth: theme.segmentGap, // 간격은 borderWidth 로만 만든다(이중 간격 금지)
        borderRadius: 0, // 조각 끝은 각지게. 라운드는 인접 조각과의 경계를 흐린다
        hoverOffset: reduced ? 0 : 4,
        hoverBorderColor: theme.surface,
        spacing: 0,
      },
    ],
  };

  const options: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    // resizeDelay 를 두지 않는다(0).
    // Chart.js 는 이 값으로 리사이즈 업데이트를 지연시키는데(`_doResize = throttled(mode => this.update(mode), resizeDelay)`),
    // 그 지연 창 안에서 canvas 가 DOM 에서 떨어지면 뒤늦게 실행된 update() 가
    // bindResponsiveEvents() → detached() → getMaximumSize() 로 내려가
    // canvas.parentNode 가 null 이라 TypeError 로 죽는다.
    resizeDelay: 0,
    cutout: theme.cutout,
    rotation: -90, // 12시 방향에서 시작
    circumference: 360,
    layout: { padding: 8 }, // hoverOffset 이 잘리지 않게
    interaction: { mode: "nearest", intersect: true },
    animation: reduced
      ? false
      : { animateRotate: true, animateScale: false, duration: ANIMATION_DURATION, easing: "easeOutCubic" },
    animations: { colors: false },
    transitions: { active: { animation: { duration: reduced ? 0 : ACTIVE_TRANSITION } } },
    plugins: {
      legend: {
        display: true,
        position: isWide ? "right" : "bottom",
        align: "center",
        onClick: () => undefined, // 조각 토글 비활성화
        labels: {
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
          pointStyle: "circle",
          color: theme.legendText,
          font: { size: 12 },
          padding: 12,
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
        callbacks: {
          label: (item: TooltipItem<"doughnut">) =>
            `${item.label}: ${item.parsed} (${percent(item.parsed).toFixed(1)}%)`,
        },
      },
      title: { display: false },
    },
  };

  const moveActive = (next: number) => {
    if (slices.length === 0) return;
    const index = Math.max(0, Math.min(next, slices.length - 1));
    setActiveIndex(index);
    const chart = chartRef.current;
    if (chart === null) return;
    const elements = [{ datasetIndex: 0, index }];
    chart.setActiveElements(elements);
    chart.tooltip?.setActiveElements(elements, { x: 0, y: 0 });
    chart.update();
  };

  const announcement =
    activeIndex === null
      ? ""
      : `${slices[activeIndex].name} ${slices[activeIndex].value}, 전체의 ${percent(
          slices[activeIndex].value,
        ).toFixed(1)}퍼센트`;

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
                      <th scope="col">항목</th>
                      <th scope="col">값</th>
                      <th scope="col">비율</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slices.map((slice) => (
                      <tr key={slice.id}>
                        <th scope="row">{slice.name}</th>
                        <td>{slice.value}</td>
                        <td>{percent(slice.value).toFixed(1)}%</td>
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
        <Doughnut
          ref={chartRef}
          data={data}
          options={options}
          role="img"
          aria-label={`${title}. ${slices.length}개 항목의 구성 비율.`}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowDown") {
              event.preventDefault();
              moveActive((activeIndex ?? -1) + 1);
            } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
              event.preventDefault();
              moveActive((activeIndex ?? 1) - 1);
            } else if (event.key === "Home") {
              event.preventDefault();
              moveActive(0);
            } else if (event.key === "End") {
              event.preventDefault();
              moveActive(slices.length - 1);
            }
          }}
        />
        {centerValue !== undefined || centerLabel !== undefined ? (
          <div className="ui-chart__center">
            {centerValue !== undefined ? (
              <span className="ui-chart__center-value">{centerValue}</span>
            ) : null}
            {centerLabel !== undefined ? (
              <span className="ui-chart__center-label">{centerLabel}</span>
            ) : null}
          </div>
        ) : null}
      </div>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </Card>
  );
}
