#!/usr/bin/env node
/**
 * `.curvez/architecture.md` 의 `## 금지 import` 표(ARCH-NNN)를 파싱해 레이어 경계 위반을 센다.
 *
 *   node scripts/check-arch.mjs
 *
 * 셸 대신 node 로 쓴 이유가 둘 있다.
 *
 * 1. 표의 패턴은 마크다운 규칙상 `|` 가 `\|` 로 이스케이프돼 있다. 되돌리지 않으면
 *    모든 규칙이 위반 0건으로 나오고, 그 0건은 "깨끗함" 과 구별되지 않는다.
 * 2. 검사 경로를 한 칸에 둘 이상 적으면 zsh 에서 단어 분리가 일어나지 않아
 *    grep 이 경로를 못 찾고 역시 0건으로 위장된다. 셸을 거치지 않으면 이 함정이 없다.
 *
 * 외부 의존성 0. exit 1 = 위반 있음 또는 표를 읽지 못함.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ARCH_PATH = ".curvez/architecture.md";
const SOURCE_EXT = [".ts", ".tsx"];
const SKIP_DIR = new Set(["node_modules", ".next", ".git", "dist", "build"]);

/** 표 한 행: `| ARCH-001 | src/domain/ | <패턴> | <이유> |` */
const ROW = /^\| (ARCH-\d{3}) \| ([^|]+?) \| (.+?) \| [^|]*\|\s*$/;

function fail(message) {
  console.error(`BLOCKED: ${message}`);
  process.exit(1);
}

function parseRules(markdown) {
  const rules = [];
  for (const line of markdown.split("\n")) {
    const match = ROW.exec(line);
    if (match === null) continue;
    const [, id, path, rawPattern] = match;
    // 마크다운 이스케이프를 되돌린다. 이걸 빠뜨리면 규칙이 전부 무력해진다.
    const pattern = rawPattern.trim().replaceAll("\\|", "|");
    let regex;
    try {
      regex = new RegExp(pattern);
    } catch (error) {
      fail(`${id} 의 패턴을 정규식으로 읽지 못했다: ${pattern}\n  ${error.message}`);
    }
    rules.push({ id, path: path.trim(), pattern, regex });
  }
  return rules;
}

function collectSources(dir, out) {
  // 검사 경로가 디렉터리가 아니라 파일 하나일 수 있다 (예: src/proxy.ts).
  // 이걸 처리하지 않으면 readdirSync 가 실패해 조용히 0건이 되고,
  // 그 0건은 "위반 없음" 과 구별되지 않는다.
  try {
    if (statSync(dir).isFile()) {
      return SOURCE_EXT.some((ext) => dir.endsWith(ext)) ? [...out, dir] : out;
    }
  } catch {
    return out; // 아직 없는 경로
  }

  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out; // 아직 만들어지지 않은 레이어. 위반 0건으로 센다
  }
  for (const entry of entries) {
    if (SKIP_DIR.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collectSources(full, out);
    else if (SOURCE_EXT.some((ext) => entry.endsWith(ext))) out.push(full);
  }
  return out;
}

const markdown = (() => {
  try {
    return readFileSync(ARCH_PATH, "utf8");
  } catch {
    fail(`${ARCH_PATH} 를 읽지 못했다`);
  }
})();

const rules = parseRules(markdown);

// 0건은 "위반 없음" 이 아니라 "표를 못 읽음" 이다. 반드시 구분한다.
if (rules.length === 0) {
  fail(`${ARCH_PATH} 에서 ARCH 규칙을 하나도 읽지 못했다. 표 형식이 어긋났다`);
}

let total = 0;
for (const rule of rules) {
  const files = collectSources(rule.path, []);
  const hits = [];
  for (const file of files) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, index) => {
      if (rule.regex.test(line)) {
        hits.push(`${relative(".", file)}:${index + 1}: ${line.trim()}`);
      }
    });
  }
  total += hits.length;
  const label = `${rule.id} 위반 ${hits.length} 건 (경로: ${rule.path}, 파일 ${files.length}개)`;
  console.log(hits.length > 0 ? `FAIL ${label}` : `ok   ${label}`);
  for (const hit of hits) console.log(`       ${hit}`);
}

console.log(`\n규칙 ${rules.length}개 · 위반 합계 ${total}건`);
process.exit(total > 0 ? 1 : 0);
