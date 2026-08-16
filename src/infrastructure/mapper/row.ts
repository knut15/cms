import type { IsoDate, IsoDateTime } from "@/domain/shared";

/**
 * 외부 입력(DB 응답)을 좁히는 원시 타입 가드.
 *
 * **`as` 단언을 쓰지 않는다.** Supabase 응답은 우리가 만든 값이 아니라 바깥에서 온 값이고,
 * 단언은 검사 없이 타입만 바꿔치기한다. 스키마가 어긋난 순간 런타임에 `undefined` 가
 * 화면까지 흘러가고, 그때는 어느 컬럼이 문제였는지 알 수 없다.
 *
 * 여기 있는 것은 **번역뿐**이다. 오류율·증감률 같은 계산은 도메인의 몫이다.
 */

/** 이름으로 값을 꺼낼 수 있는 한 행 */
export type Row = Record<string, unknown>;

export function isRow(value: unknown): value is Row {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 매핑 결과. **버린 행 수를 함께 돌려준다** — 조용히 삼키면 데이터가 비어도 원인을 모른다 */
export interface MappedRows<T> {
  readonly items: readonly T[];
  readonly dropped: number;
}

/**
 * 응답 배열을 도메인 객체 배열로 옮긴다.
 *
 * 배열이 아니거나 행 모양이 아니거나 `mapOne` 이 `null` 을 내면 그 행은 버리고 `dropped` 를 센다.
 */
export function mapRows<T>(
  value: unknown,
  mapOne: (row: Row) => T | null,
): MappedRows<T> {
  if (!Array.isArray(value)) {
    return { items: [], dropped: 0 };
  }
  const list: readonly unknown[] = value;
  const items: T[] = [];
  let dropped = 0;
  for (const entry of list) {
    if (!isRow(entry)) {
      dropped += 1;
      continue;
    }
    const mapped = mapOne(entry);
    if (mapped === null) {
      dropped += 1;
      continue;
    }
    items.push(mapped);
  }
  return { items, dropped };
}

/** 문자열이 아니거나 공백뿐이면 `null` */
export function readText(row: Row, key: string): string | null {
  const value = row[key];
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** 빈 문자열을 허용하는 문자열 컬럼 (`description` 처럼 기본값이 `''` 인 것) */
export function readTextOrEmpty(row: Row, key: string): string {
  const value = row[key];
  return typeof value === "string" ? value : "";
}

/**
 * 숫자. PostgREST 는 `numeric` 을 정밀도 보존을 위해 문자열로 돌려줄 수 있어
 * 숫자 문자열도 받아들인다. 파싱에 실패하거나 유한하지 않으면 `null`.
 */
export function readNumber(row: Row, key: string): number | null {
  const value = row[key];
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * 허용 목록에 있는 값만 통과시킨다. 단언 대신 비교로 좁힌다 —
 * 스키마의 `check` 제약이 바뀌어도 여기서 걸러지고 화면까지 흘러가지 않는다.
 */
export function readUnion<T extends string>(
  row: Row,
  key: string,
  allowed: readonly T[],
): T | null {
  const raw = readText(row, key);
  if (raw === null) {
    return null;
  }
  for (const candidate of allowed) {
    if (candidate === raw) {
      return candidate;
    }
  }
  return null;
}

/** `timestamptz` → ISO 8601 문자열. 표기가 제각각이어도 하나로 정규화한다 */
export function readIsoDateTime(row: Row, key: string): IsoDateTime | null {
  const raw = readText(row, key);
  if (raw === null) {
    return null;
  }
  const at = Date.parse(raw);
  if (Number.isNaN(at)) {
    return null;
  }
  return new Date(at).toISOString();
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** `date` → 'YYYY-MM-DD'. 앞 10자만 쓰고 형식을 검사한다 */
export function readIsoDate(row: Row, key: string): IsoDate | null {
  const raw = readText(row, key);
  if (raw === null) {
    return null;
  }
  const head = raw.slice(0, 10);
  return ISO_DATE_PATTERN.test(head) ? head : null;
}
