/**
 * 화면과 컴포지션 루트가 부르는 단일 진입점.
 * 여기 없는 것을 화면이 직접 import 해야 한다면 그 코드는 유스케이스가 아니다.
 */

export type { Clock, DashboardDeps } from "@/application/ports";

export type { Admin } from "@/domain/admin/admin";
export type { AuthActionResult, AuthDescription, AuthMode } from "@/domain/ports";

export type { SessionResult } from "@/application/auth/session";
export {
  AccessDeniedError,
  getSession,
  requireAdmin,
} from "@/application/auth/session";
export {
  confirmMagicLink,
  describeAuth,
  requestMagicLink,
  signOut,
} from "@/application/auth/sign-in";

export type {
  BarChartDto,
  BarItemDto,
  CompositionDto,
  KpiDto,
  KpiKey,
  ListDtoBase,
  ListFilter,
  ShareSliceDto,
  TrendChartDto,
  TrendSeriesDto,
} from "@/application/dto";

export type { AppSummaryDto, OverviewDto } from "@/application/overview/dto";
export { getOverview } from "@/application/overview/get-overview";

export type { AppDashboardDto } from "@/application/app-detail/dto";
export { getAppDashboard } from "@/application/app-detail/get-app-dashboard";

export type { ContentListDto } from "@/application/content/dto";
export { getContentList } from "@/application/content/get-content-list";

export type { UserListDto } from "@/application/user/dto";
export { getUserList } from "@/application/user/get-user-list";

export type { ActivityFeedDto } from "@/application/activity/dto";
export { getActivityFeed } from "@/application/activity/get-activity-feed";

export type { DataSourceDto, SettingsDto } from "@/application/settings/dto";
export { getSettings } from "@/application/settings/get-settings";
