import type {
  ActivityRepository,
  AppRepository,
  ContentRepository,
  AuthPort,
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

  /** 인증 공급자. 신원만 다루고 인가는 `adminAllowlist` 로 이 레이어가 판정한다 */
  readonly auth: AuthPort;

  /**
   * 관리자 이메일 목록. 설정에서 오는 **값**이라 포트로 감싸지 않았다.
   *
   * **비어 있으면 아무도 통과하지 못한다** (`isAllowedAdmin` 참조).
   * 빈 목록을 "제한 없음" 으로 읽으면 환경 변수를 빠뜨린 배포가 화면을 전부 공개한다.
   */
  readonly adminAllowlist: readonly string[];
}
