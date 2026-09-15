import type { AdminRepository } from "@/domain/ports";
import { mapRows } from "@/infrastructure/mapper";
import type { Row } from "@/infrastructure/mapper";
import { readIsoDateTime, readText } from "@/infrastructure/mapper/row";
import type { ServerSupabaseClient } from "@/infrastructure/supabase/client";

/**
 * `supabase/migrations/0003_admin_schema.sql` 의 `cms_admins` 구현.
 *
 * ⚠️ 실제 Supabase 인스턴스에 대고 검증하기 전에는 목 구현이 같은 포트를 만족한다.
 *
 * 이 표에는 **이메일 주소가 들어간다.** service role 키로만 접근하고 RLS 를 켜 두므로
 * 클라이언트에서 직접 읽히지 않는다.
 */

const TABLE = "cms_admins";
const COLUMNS = "email,added_at";

function mapAdminRow(row: Row): { email: string; addedAt: string } | null {
  const email = readText(row, "email");
  const addedAt = readIsoDateTime(row, "added_at");
  if (email === null || addedAt === null) {
    return null;
  }
  return { email, addedAt };
}

export function createSupabaseAdminRepository(
  client: ServerSupabaseClient,
  now: () => Date,
): AdminRepository {
  return {
    async listAdminEmails(): Promise<
      readonly { email: string; addedAt: string }[]
    > {
      const { data, error } = await client
        .from(TABLE)
        .select(COLUMNS)
        .order("added_at", { ascending: true });

      if (error !== null) {
        throw new Error(`관리자 목록을 읽지 못했습니다: ${error.message}`);
      }
      return mapRows(data, mapAdminRow).items;
    },

    async addAdminEmail(email: string): Promise<void> {
      // 이미 있으면 그대로 둔다. 같은 사람을 두 번 넣는 것은 오류가 아니다
      const { error } = await client
        .from(TABLE)
        .upsert(
          { email, added_at: now().toISOString() },
          { onConflict: "email", ignoreDuplicates: true },
        );

      if (error !== null) {
        throw new Error(`관리자를 추가하지 못했습니다: ${error.message}`);
      }
    },

    async removeAdminEmail(email: string): Promise<void> {
      const { error } = await client.from(TABLE).delete().eq("email", email);

      if (error !== null) {
        throw new Error(`관리자를 제거하지 못했습니다: ${error.message}`);
      }
    },
  };
}
