/** 매퍼의 단일 진입점. supabase 리포지터리가 여기만 import 한다 */

export type {
  MetricRowValue,
  UserAppRow,
} from "@/infrastructure/mapper/dashboard-mapper";
export {
  mapActivityRow,
  mapAppRow,
  mapContentRow,
  mapMetricRow,
  mapUserAppRow,
  mapUserRow,
  toMetricSeries,
} from "@/infrastructure/mapper/dashboard-mapper";
export {
  mapContentEntryRow,
  mapNavigationRow,
  mapSiteRow,
} from "@/infrastructure/mapper/site-mapper";
export type { MappedRows, Row } from "@/infrastructure/mapper/row";
export { isRow, mapRows } from "@/infrastructure/mapper/row";
