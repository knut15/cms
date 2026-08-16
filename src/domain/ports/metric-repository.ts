import type { MetricKey, MetricSeries } from "@/domain/metric/metric";
import type { AppId } from "@/domain/shared/identifiers";

export interface MetricRepository {
  /** `appIds` 가 빈 배열이면 전체 앱이다 */
  listSeries(query: {
    appIds: readonly AppId[];
    keys: readonly MetricKey[];
    days: number;
  }): Promise<readonly MetricSeries[]>;
}
