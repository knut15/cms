import type {
  BarChartDto,
  CompositionDto,
  KpiDto,
  TrendChartDto,
} from "@/application/dto";
import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { ManagedApp } from "@/domain/app/app";
import type { IsoDate, IsoDateTime } from "@/domain/shared";

/** 앱 요약 카드 하나 (`.curvez/design/screens/overview.md` 의 app-summary region) */
export interface AppSummaryDto {
  readonly app: ManagedApp;
  readonly kpis: readonly KpiDto[];
}

/** `/` 화면이 받는 전부 */
export interface OverviewDto {
  readonly generatedAt: IsoDateTime;
  readonly today: IsoDate;
  readonly apps: readonly ManagedApp[];
  /** AC-001 — 앱 수 · 총 활성 사용자 · 총 세션 · 평균 오류율 (순서 고정) */
  readonly kpis: readonly KpiDto[];
  /** AC-002 — 최근 30일 일별 세션을 앱별 계열로 */
  readonly trend: TrendChartDto;
  /** 앱별 세션 비중 (도넛) */
  readonly sessionShare: CompositionDto;
  /** 앱별 오류 건수, 최근 7일 (막대) */
  readonly errorComparison: BarChartDto;
  readonly appSummaries: readonly AppSummaryDto[];
  readonly recentActivity: readonly ActivityEvent[];
}
