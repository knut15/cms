/**
 * handwork 의 MDX 파일 맨 앞에 있는 `export const meta = { … }` 블록을 읽고 쓴다.
 *
 * ```mdx
 * export const meta = {
 *   title: "제목",
 *   summary: "한 줄 요약",
 *   date: "2026-09",
 *   role: "개발 도구",
 *   group: "tool",
 *   tags: ["next-js"],
 * };
 *
 * ## 본문
 * ```
 *
 * **YAML frontmatter 가 아니라 JS 객체 리터럴이다.** MDX 는 프론트매터 대신 export 를
 * 쓰고, 사이트가 그 값을 import 해서 쓴다. 그래서 JSON 파서로는 읽을 수 없다.
 */

/** 파싱 결과. 값의 타입은 읽는 쪽이 좁힌다 */
export type MetaValue = string | readonly string[];
export type MetaRecord = Readonly<Record<string, MetaValue>>;

export interface ParsedMdx {
  readonly meta: MetaRecord;
  /** meta 블록 뒤의 본문. 앞뒤 빈 줄은 정리한다 */
  readonly body: string;
}

/** `export const meta = {` 부터 대응하는 `}` 까지 */
const META_START = /export\s+const\s+meta\s*=\s*\{/;

/**
 * 중괄호 짝을 세어 meta 객체 리터럴의 끝을 찾는다.
 *
 * 정규식으로 `\}` 까지 한 번에 잡지 않는 이유는 값 안에 중괄호가 들어갈 수 있기 때문이다.
 * **문자열 안의 괄호는 세지 않는다** — 따옴표 상태를 같이 추적한다.
 */
function findObjectEnd(source: string, openIndex: number): number {
  let depth = 0;
  let quote: string | null = null;
  let escaped = false;

  for (let i = openIndex; i < source.length; i += 1) {
    const char = source[i];

    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === "\\") {
      escaped = true;
      continue;
    }
    if (quote !== null) {
      if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      continue;
    }
    if (char === "{") {
      depth += 1;
      continue;
    }
    if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }

  return -1;
}

/**
 * 객체 리터럴 문자열을 값으로 만든다.
 *
 * **`new Function` 으로 평가한다.** 대상은 이 CMS 가 쓰거나 사용자가 자기 저장소에 둔
 * 파일이고, 서버에서만 돈다. JSON5 같은 파서를 새로 들이는 대신 런타임의 기본 기능을 쓴다.
 * 바깥에서 받은 내용(업로드·네트워크)을 이 함수에 넣으면 안 된다.
 */
function evaluateObject(literal: string): unknown {
  const factory = new Function(`"use strict"; return (${literal});`);
  return factory();
}

/** 문자열과 문자열 배열만 남긴다. 그 밖의 타입은 우리가 쓰지 않는 값이다 */
function toMetaRecord(value: unknown): MetaRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }

  const result: Record<string, MetaValue> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (typeof raw === "string") {
      result[key] = raw;
      continue;
    }
    if (Array.isArray(raw) && raw.every((item) => typeof item === "string")) {
      result[key] = raw;
    }
  }
  return result;
}

/**
 * MDX 원문을 meta 와 본문으로 가른다.
 *
 * meta 블록이 없거나 깨져 있으면 **빈 meta 와 원문 전체**를 돌려준다 — 던지지 않는다.
 * 파일 하나가 어긋났다고 목록 전체가 사라지면 그 파일을 고칠 방법도 없어진다.
 */
export function parseMdx(source: string): ParsedMdx {
  const match = META_START.exec(source);
  if (match === null) {
    return { meta: {}, body: source.trim() };
  }

  const openIndex = source.indexOf("{", match.index);
  const endIndex = findObjectEnd(source, openIndex);
  if (endIndex === -1) {
    return { meta: {}, body: source.trim() };
  }

  const literal = source.slice(openIndex, endIndex + 1);
  let meta: MetaRecord;
  try {
    meta = toMetaRecord(evaluateObject(literal));
  } catch {
    meta = {};
  }

  // `};` 의 세미콜론까지 건너뛴다
  let cursor = endIndex + 1;
  if (source[cursor] === ";") {
    cursor += 1;
  }

  return { meta, body: source.slice(cursor).trim() };
}

/** JS 문자열 리터럴로 만든다. 큰따옴표만 쓰고 안쪽 따옴표는 이스케이프한다 */
function quote(value: string): string {
  return JSON.stringify(value);
}

/**
 * meta 와 본문을 MDX 원문으로 만든다.
 *
 * 값이 `null` 인 키는 **아예 쓰지 않는다.** `link: null` 이 파일에 남으면 사이트가
 * 그 값을 읽어 빈 링크를 그린다.
 */
export function serializeMdx(
  meta: Readonly<Record<string, MetaValue | null>>,
  body: string,
): string {
  const lines: string[] = ["export const meta = {"];

  for (const [key, value] of Object.entries(meta)) {
    if (value === null) continue;

    if (typeof value === "string") {
      lines.push(`  ${key}: ${quote(value)},`);
      continue;
    }
    if (value.length === 0) {
      lines.push(`  ${key}: [],`);
      continue;
    }
    lines.push(`  ${key}: [${value.map(quote).join(", ")}],`);
  }

  lines.push("};");

  const trimmedBody = body.trim();
  return trimmedBody === ""
    ? `${lines.join("\n")}\n`
    : `${lines.join("\n")}\n\n${trimmedBody}\n`;
}
