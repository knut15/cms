import type {
  ActivityRepository,
  AppRepository,
  ContentRepository,
  DataSourceInfoPort,
  MetricRepository,
  UserRepository,
} from "@/domain/ports";

/**
 * 현재 시각. domain 이 아니라 application 이 선언한다 —
 * domain 은 시각을 인자로만 받고, 그 인자를 어디서 얻는지는 유스케이스의 관심사다.
 * 실제 구현은 `src/composition.ts` 에서 주입한다.
 */
export interface Clock {
  now(): Date;
}

/**
 * 대시보드 유스케이스가 필요로 하는 전부.
 * 전부 **포트 인터페이스**다 — 구체 구현체는 이 레이어에서 보이지 않는다.
 */
export interface DashboardDeps {
  readonly apps: AppRepository;
  readonly metrics: MetricRepository;
  readonly activity: ActivityRepository;
  readonly content: ContentRepository;
  readonly users: UserRepository;
  readonly dataSource: DataSourceInfoPort;
  readonly clock: Clock;
}
