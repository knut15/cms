import type { AppId, IsoDate } from "@/domain/shared/identifiers";

/**
 * 지표 키. 지표 정의(활성 사용자 기준, 오류율 분모)는 아직 미결이라
 * 키만 고정하고 의미는 데이터 쪽에서 확정한다 (`.curvez/requirements.md` 미결 질문 3).
 */
export type MetricKey =
  | "activeUsers"
  | "sessions"
  | "requests"
  | "errorRate"
  | "retention";

/** 지표 단위. 화면이 숫자 포맷(정수·퍼센트·ms)을 고르는 근거다 */
export type MetricUnit = "count" | "percent" | "ms";

export interface MetricPoint {
  readonly date: IsoDate;
  readonly value: number;
}

export interface MetricSeries {
  readonly appId: AppId;
  readonly key: MetricKey;
  readonly unit: MetricUnit;
  readonly points: readonly MetricPoint[];
}
