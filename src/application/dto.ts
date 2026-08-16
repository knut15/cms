import type { MetricKey, MetricPoint, MetricUnit } from "@/domain/metric/metric";
import type { AppId, IsoDate, Trend } from "@/domain/shared";

/**
 * 화면이 받는 값의 공용 형태.
 *
 * **직렬화 가능한 값만 담는다.** `Date` 객체·함수·클래스 인스턴스를 넣지 않는다 —
 * DTO 는 서버 컴포넌트에서 클라이언트 컴포넌트로 그대로 내려간다.
 * 차트 라이브러리의 자료 구조도 담지 않는다 (ARCH-016). 변환은 presentation 의 뷰 모델이 한다.
 */

/**
 * KPI 카드의 키.
 *
 * `appCount`(앱 수)는 시계열 지표가 아니라 등록 앱 개수라서 `MetricKey` 에 없다.
 * `MetricKey` 를 넓히면 도메인 계약이 바뀌므로, 화면 쪽 키만 여기서 넓힌다.
 */
export type KpiKey = MetricKey | "appCount";

/** 도메인 `Kpi` 와 같은 형태에 키만 넓힌 것. `Kpi` 는 그대로 대입할 수 있다 */
export interface KpiDto {
  readonly key: KpiKey;
  readonly label: string;
  readonly value: number;
  readonly unit: MetricUnit;
  readonly previousValue: number;
  readonly deltaRatio: number;
  readonly trend: Trend;
  /** true 면 값이 오르는 것이 나쁘다 (errorRate). 화면이 색을 뒤집는다 */
  readonly inverted: boolean;
}

/** 선 하나. 앱 이름을 같이 담아 범례가 앱 목록을 다시 조회하지 않게 한다 */
export interface TrendSeriesDto {
  readonly appId: AppId;
  readonly appName: string;
  readonly key: MetricKey;
  readonly unit: MetricUnit;
  readonly points: readonly MetricPoint[];
}

/** 앱별 계열을 겹쳐 그리는 추이 차트 (AC-002) */
export interface TrendChartDto {
  readonly key: MetricKey;
  readonly unit: MetricUnit;
  readonly days: number;
  readonly from: IsoDate;
  readonly to: IsoDate;
  readonly series: readonly TrendSeriesDto[];
}

/** 도넛 한 조각. `ratio` 는 0~1 이고 total 이 0 이면 전부 0 이다 */
export interface ShareSliceDto {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly ratio: number;
}

/** 구성 비율(도넛) */
export interface CompositionDto {
  readonly unit: MetricUnit;
  readonly total: number;
  readonly slices: readonly ShareSliceDto[];
}

/** 막대 하나 */
export interface BarItemDto {
  readonly id: string;
  readonly label: string;
  readonly value: number;
}

/** 비교(막대) */
export interface BarChartDto {
  readonly unit: MetricUnit;
  readonly items: readonly BarItemDto[];
}

/**
 * 목록 화면의 필터.
 *
 * **빈 배열은 "전체"** 다. `statuses` 가 `string[]` 인 이유는 값이 URL 검색 파라미터에서
 * 오기 때문이다 — 유스케이스가 도메인 타입 가드로 좁힌다. 단언을 쓰지 않는다.
 */
export interface ListFilter {
  readonly appIds: readonly AppId[];
  readonly statuses: readonly string[];
}

/**
 * 빈 상태 두 종을 화면이 구분하는 근거 (AC-006).
 *
 * - `items.length === 0 && totalBeforeFilter === 0` → "아직 없음"(no-data)
 * - `items.length === 0 && totalBeforeFilter > 0` → "필터 결과 없음"(no-result)
 */
export interface ListDtoBase {
  readonly totalBeforeFilter: number;
  readonly filterApplied: boolean;
}
