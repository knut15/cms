import type {
  BarChartDto,
  CompositionDto,
  KpiDto,
  TrendChartDto,
} from "@/application/dto";
import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { ManagedApp } from "@/domain/app/app";
import type { IsoDate, IsoDateTime } from "@/domain/shared";

/** `/apps/[appId]` 화면이 받는 전부 (AC-004) */
export interface AppDashboardDto {
  readonly generatedAt: IsoDateTime;
  readonly today: IsoDate;
  readonly app: ManagedApp;
  /** 활성 사용자 · 세션 · 오류율 · 리텐션 (순서 고정) */
  readonly kpis: readonly KpiDto[];
  /** 최근 30일 세션. 계열은 이 앱 하나뿐이다 */
  readonly trend: TrendChartDto;
  /** 이벤트 종류별 비중 (도넛) */
  readonly eventKindComposition: CompositionDto;
  /** 요일별 이벤트 건수 (막대). 일요일부터 시작한다 */
  readonly eventsByWeekday: BarChartDto;
  /** 시간 내림차순 최근 이벤트 */
  readonly recentEvents: readonly ActivityEvent[];
}
