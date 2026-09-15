/**
 * 화면과 컴포지션 루트가 부르는 단일 진입점.
 * 여기 없는 것을 화면이 직접 import 해야 한다면 그 코드는 유스케이스가 아니다.
 */

export type { Clock, DashboardDeps } from "@/application/ports";

export type { Admin } from "@/domain/admin/admin";
export type { AdminEntry } from "@/domain/admin/admin-entry";
export type { AdminActionResult, AdminListDto } from "@/application/admin/dto";
export { listAdmins } from "@/application/admin/list-admins";
export { addAdmin } from "@/application/admin/add-admin";
export { removeAdmin } from "@/application/admin/remove-admin";
export type { AuthActionResult, AuthDescription, AuthMode } from "@/domain/ports";

export type { SessionResult } from "@/application/auth/session";
export {
  AccessDeniedError,
  getSession,
  requireAdmin,
} from "@/application/auth/session";
export { describeAuth, signIn, signOut } from "@/application/auth/sign-in";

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

export type { CmsMenuActionResult, CmsMenuDto } from "@/application/cms-menu/dto";
export { getCmsMenu } from "@/application/cms-menu/get-cms-menu";
export { saveCmsMenu } from "@/application/cms-menu/save-cms-menu";
export type { ContentSourceInfo } from "@/domain/site/content-source";
export type { MenuSetting } from "@/domain/cms-menu/menu-setting";
export { resolveMenuOrder } from "@/domain/cms-menu/menu-setting";

export type {
  MenuEntriesDto,
  MenuSummaryDto,
  SiteActionResult,
  SiteLinkDto,
  SiteListDto,
  SiteNavigationDto,
  SiteSummaryDto,
} from "@/application/site/dto";
export { getSiteList } from "@/application/site/get-site-list";
export { getSiteLinks } from "@/application/site/get-site-links";
export { getSiteNavigation } from "@/application/site/get-site-navigation";
export { getMenuEntries } from "@/application/site/get-menu-entries";
export { createSite } from "@/application/site/create-site";
export { deleteSite } from "@/application/site/delete-site";
export { createNavigationItem } from "@/application/site/create-navigation-item";
export { deleteNavigationItem } from "@/application/site/delete-navigation-item";
export { renameNavigationItem } from "@/application/site/rename-navigation-item";
export { moveNavigationItem } from "@/application/site/move-navigation-item";
export { setNavigationHidden } from "@/application/site/set-navigation-hidden";
export { setNavigationLocked } from "@/application/site/set-navigation-locked";
export { createContentEntry } from "@/application/site/create-content-entry";
export { updateContentEntry } from "@/application/site/update-content-entry";
export { deleteContentEntry } from "@/application/site/delete-content-entry";
export type { ThumbnailUpload } from "@/application/site/thumbnail-upload";
export { getThumbnail } from "@/application/site/get-thumbnail";

export type { PresetScreenDto } from "@/application/preset/dto";
export { getPresetScreen } from "@/application/preset/get-preset-screen";
export { updatePreset } from "@/application/preset/update-preset";
export { updateAbout } from "@/application/preset/update-about";

export type { UserListDto } from "@/application/user/dto";
export { getUserList } from "@/application/user/get-user-list";

export type { ActivityFeedDto } from "@/application/activity/dto";
export { getActivityFeed } from "@/application/activity/get-activity-feed";

export type { DataSourceDto, SettingsDto } from "@/application/settings/dto";
export { getSettings } from "@/application/settings/get-settings";
