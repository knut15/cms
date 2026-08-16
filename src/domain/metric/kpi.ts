import type { MetricKey, MetricUnit } from "@/domain/metric/metric";
import type { Trend } from "@/domain/shared/trend";

/** 카드 하나에 들어가는 지표 값과 전일 대비 증감 */
export interface Kpi {
  readonly key: MetricKey;
  readonly label: string;
  readonly value: number;
  readonly unit: MetricUnit;
  readonly previousValue: number;
  /** (value - previous) / previous. previous 가 0 이면 0 */
  readonly deltaRatio: number;
  readonly trend: Trend;
  /** true 면 값이 오르는 것이 나쁘다 (예: errorRate). 화면이 색을 뒤집는 데 쓴다 */
  readonly inverted: boolean;
}
