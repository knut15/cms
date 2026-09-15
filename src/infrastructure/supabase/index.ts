/** Supabase 구현의 단일 진입점. 컴포지션 루트는 여기만 import 하면 된다 */

export type { ServerSupabaseClient } from "@/infrastructure/supabase/client";
export {
  createServerSupabaseClient,
  describeProjectHost,
} from "@/infrastructure/supabase/client";
export { createSupabaseAdapters } from "@/infrastructure/supabase/repositories";
export type {
  SupabaseAdapterOptions,
  SupabaseAdapters,
} from "@/infrastructure/supabase/repositories";
export { createSupabaseSiteRepository } from "@/infrastructure/supabase/site-repository";
export { createSupabaseCmsMenuRepository } from "@/infrastructure/supabase/cms-menu-repository";
export { createSupabaseAdminRepository } from "@/infrastructure/supabase/admin-repository";
