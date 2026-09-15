/** 목 구현의 단일 진입점. 컴포지션 루트는 여기만 import 하면 된다 */

export { METRIC_HORIZON_DAYS, buildMockDataset } from "@/infrastructure/mock/dataset";
export type { MockDataset } from "@/infrastructure/mock/dataset";
export { createMockAdapters } from "@/infrastructure/mock/repositories";
export type {
  MockAdapterOptions,
  MockAdapters,
} from "@/infrastructure/mock/repositories";
export { createMockSiteRepository } from "@/infrastructure/mock/site-store";
export { createMockCmsMenuRepository } from "@/infrastructure/mock/cms-menu-store";
export { createMockAdminRepository } from "@/infrastructure/mock/admin-store";
