import type { MenuSetting } from "@/domain/cms-menu/menu-setting";
import type { CmsMenuRepository } from "@/domain/ports";
import { mapRows } from "@/infrastructure/mapper";
import type { Row } from "@/infrastructure/mapper";
import { readNumber, readText } from "@/infrastructure/mapper/row";
import type { ServerSupabaseClient } from "@/infrastructure/supabase/client";

/**
 * `supabase/migrations/0002_site_schema.sql` 의 `cms_menu_settings` 구현.
 *
 * ⚠️ 실제 Supabase 인스턴스에 대고 검증한 적이 없다. 목 구현이 같은 포트를 만족한다.
 *
 * 저장은 **전부 지우고 다시 넣는다.** 항목마다 upsert 하면 이번에 빠진 키가
 * 옛 순서를 들고 남아 다음 조회에서 되살아난다.
 */

const TABLE = "cms_menu_settings";
const COLUMNS = "key,visible,position";

function mapSettingRow(row: Row): MenuSetting | null {
  const key = readText(row, "key");
  const position = readNumber(row, "position");
  const visible = row.visible;

  if (key === null || position === null || typeof visible !== "boolean") {
    return null;
  }
  return { key, visible, order: position };
}

export function createSupabaseCmsMenuRepository(
  client: ServerSupabaseClient,
): CmsMenuRepository {
  return {
    async listSettings(): Promise<readonly MenuSetting[]> {
      const { data, error } = await client
        .from(TABLE)
        .select(COLUMNS)
        .order("position", { ascending: true });

      if (error !== null) {
        throw new Error(`메뉴 구성을 읽지 못했습니다: ${error.message}`);
      }
      return mapRows(data, mapSettingRow).items;
    },

    async saveSettings(settings: readonly MenuSetting[]): Promise<void> {
      // `neq` 로 전체를 지운다 — Supabase 는 조건 없는 delete 를 거부한다
      const { error: clearError } = await client
        .from(TABLE)
        .delete()
        .neq("key", "");

      if (clearError !== null) {
        throw new Error(`메뉴 구성을 비우지 못했습니다: ${clearError.message}`);
      }

      if (settings.length === 0) {
        return;
      }

      const { error } = await client.from(TABLE).insert(
        settings.map((setting) => ({
          key: setting.key,
          visible: setting.visible,
          position: setting.order,
        })),
      );

      if (error !== null) {
        throw new Error(`메뉴 구성을 저장하지 못했습니다: ${error.message}`);
      }
    },
  };
}
