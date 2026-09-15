import type { ContentSourceInfo } from "@/domain/site/content-source";
import type {
  ActivityRepository,
  AdminRepository,
  AppRepository,
  CmsMenuRepository,
  ContentRepository,
  AuthPort,
  DataSourceInfoPort,
  MetricRepository,
  PresetRepository,
  SiteRepository,
  ThumbnailStore,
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
  /** 관리 대상 사이트와 그 메뉴·콘텐츠. 쓰기가 있는 포트다 */
  readonly sites: SiteRepository;
  /**
   * 항목 썸네일 이미지를 두는 곳. **`null` 이면 이 배선에서는 이미지를 둘 데가 없다** —
   * 사이트의 `public/` 이 손에 잡히는 파일·GitHub 모드에서만 채워진다.
   * 화면은 이 값이 있을 때만 업로드를 내보인다.
   */
  readonly thumbnails: ThumbnailStore | null;
  /**
   * 사이트의 구조화된 데이터(프리셋·소개 글). **그 데이터를 가진 사이트에서만** 채워진다.
   * `null` 이면 그 화면이 아예 없다.
   */
  readonly presets: PresetRepository | null;
  /**
   * 그 글이 어디에 저장되는지. 설정에서 오는 **값**이라 포트로 감싸지 않았다
   * (`adminAllowlist` 와 같은 판단).
   */
  readonly contentSource: ContentSourceInfo;
  /** CMS 자신의 사이드바 구성. 이것도 쓰기가 있다 */
  readonly cmsMenu: CmsMenuRepository;
  readonly users: UserRepository;
  readonly dataSource: DataSourceInfoPort;
  readonly clock: Clock;

  /** 인증 공급자. 신원만 다루고 인가는 `adminAllowlist` 로 이 레이어가 판정한다 */
  readonly auth: AuthPort;

  /** 화면에서 추가·삭제하는 관리자 목록. 설정에서 오는 것은 아래 `adminAllowlist` 다 */
  readonly admins: AdminRepository;

  /**
   * 관리자 이메일 목록. 설정에서 오는 **값**이라 포트로 감싸지 않았다.
   *
   * **비어 있으면 아무도 통과하지 못한다** (`isAllowedAdmin` 참조).
   * 빈 목록을 "제한 없음" 으로 읽으면 환경 변수를 빠뜨린 배포가 화면을 전부 공개한다.
   */
  readonly adminAllowlist: readonly string[];
}
