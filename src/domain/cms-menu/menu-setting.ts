/**
 * CMS 자신의 사이드바 메뉴 구성.
 *
 * **여기에는 라벨도 경로도 아이콘도 없다.** 그것들은 라우트의 성질이라 코드가 정의하고
 * (`presentation` 의 카탈로그), 이 도메인은 **그 항목을 보여줄지와 어떤 순서인지**만 안다.
 * 경로를 데이터로 두면 저장된 값이 존재하지 않는 화면을 가리킬 수 있고,
 * 그때 사이드바는 누르면 404 가 되는 항목을 그린다.
 *
 * 그래서 항목의 추가·삭제는 이 도메인에 없다. 항목의 집합은 코드가 정하고,
 * 사용자는 그중 무엇을 어떤 순서로 볼지 고른다.
 */
export interface MenuSetting {
  /** 카탈로그의 항목 키 (`overview` · `sites` · `settings` …) */
  readonly key: string;
  readonly visible: boolean;
  /** 0부터. 같은 값이 둘이면 카탈로그 순서가 가른다 */
  readonly order: number;
}

/** 저장 결과 판정. 문구는 바깥 레이어가 붙인다 */
export type MenuSettingError = "unknown-key" | "locked-hidden" | "empty";

export type MenuSettingResult =
  | { readonly ok: true; readonly value: readonly MenuSetting[] }
  | { readonly ok: false; readonly error: MenuSettingError };

/**
 * 저장하려는 구성을 판정한다.
 *
 * - `catalogKeys` 에 없는 키는 거부한다. 화면이 모르는 항목은 그릴 수 없다
 * - `lockedKeys` 는 숨길 수 없다. **설정 화면 자신을 숨기면 되돌릴 방법이 사라진다**
 * - 카탈로그에 있지만 입력에 빠진 키는 **맨 뒤에 보이는 상태로** 채운다.
 *   새 화면이 추가됐을 때 저장된 옛 구성 때문에 영영 안 보이는 일을 막는다
 */
export function validateMenuSettings(
  input: readonly { key: string; visible: boolean }[],
  catalogKeys: readonly string[],
  lockedKeys: readonly string[],
): MenuSettingResult {
  if (catalogKeys.length === 0) {
    return { ok: false, error: "empty" };
  }

  const seen = new Set<string>();
  const ordered: MenuSetting[] = [];

  for (const item of input) {
    if (!catalogKeys.includes(item.key) || seen.has(item.key)) {
      return { ok: false, error: "unknown-key" };
    }
    if (!item.visible && lockedKeys.includes(item.key)) {
      return { ok: false, error: "locked-hidden" };
    }
    seen.add(item.key);
    ordered.push({ key: item.key, visible: item.visible, order: ordered.length });
  }

  for (const key of catalogKeys) {
    if (!seen.has(key)) {
      ordered.push({ key, visible: true, order: ordered.length });
    }
  }

  return { ok: true, value: ordered };
}

/**
 * 저장된 구성을 카탈로그에 적용해 **보여줄 키를 순서대로** 낸다.
 *
 * 저장된 값이 없거나 카탈로그에 없는 키는 무시하고, 저장되지 않은 카탈로그 항목은
 * 뒤에 붙인다. 이 규칙 덕에 설정을 한 번도 저장하지 않은 상태에서도 사이드바가 정상이다.
 */
export function resolveMenuOrder(
  settings: readonly MenuSetting[],
  catalogKeys: readonly string[],
): readonly string[] {
  const byKey = new Map(settings.map((setting) => [setting.key, setting]));
  const known = catalogKeys
    .filter((key) => byKey.has(key))
    .sort((left, right) => {
      const a = byKey.get(left);
      const b = byKey.get(right);
      return (a?.order ?? 0) - (b?.order ?? 0);
    })
    .filter((key) => byKey.get(key)?.visible !== false);

  const rest = catalogKeys.filter((key) => !byKey.has(key));
  return [...known, ...rest];
}
