import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * 계층 규칙 — `.curvez/architecture.md` 의 `## 금지 import` 표를 집행한다.
 *
 * 표는 규칙의 선언(감사용 grep)이고 여기가 집행이다. 표를 고치면 여기도 함께 고친다.
 * 규칙 ID 는 각 group 옆 주석에 남긴다.
 */

/** 위반 메시지. 무엇을 어디로 옮기라는 지시까지 담는다. */
const MSG = {
  domainNoFramework:
    "domain 은 프레임워크를 모른다. React·Next·차트·애니메이션 라이브러리가 필요하면 presentation 으로 옮겨라.",
  domainNoOuter:
    "domain 이 바깥 레이어를 참조한다. 의존은 안쪽으로만 흐른다. 필요한 것은 포트 인터페이스로 선언하고 주입받아라.",
  domainNoIO:
    "domain 이 I/O 를 직접 부른다. fetch·DB·Supabase·파일시스템은 infrastructure 의 몫이다. 포트로 선언하고 구현을 주입받아라.",
  applicationNoFramework:
    "application 은 프레임워크와 표현 형식을 모른다. React·Next·차트·애니메이션이 필요하면 presentation 으로 옮겨라. 유스케이스는 DTO 를 반환하고, 차트 데이터 변환은 presentation 의 뷰 모델이 한다.",
  applicationNoInfra:
    "application 은 구현체를 모른다. 필요한 것을 domain 의 포트 인터페이스로 선언하고 src/composition.ts 에서 주입받아라.",
  presentationNoInfra:
    "presentation 은 infrastructure 를 직접 쓰지 않는다. 유스케이스를 통해라. 배선은 src/composition.ts 한 곳에서만 한다.",
  infraNoPresentation:
    "infrastructure 가 화면을 참조한다. 의존이 바깥에서 바깥으로 흐르고 있다.",
  compositionNoFramework:
    "컴포지션 루트는 배선만 한다. 프레임워크가 필요해졌다면 그 코드는 presentation 에 있어야 한다.",
  compositionNoView:
    "컴포지션 루트는 배선만 한다. 화면과 라우트를 참조하면 배선 지점이 화면에 묶인다.",
  noParentRelative:
    "상위로 올라가는 상대 경로를 쓰지 않는다. 경로 별칭 @/ 로 적어라 — 파일을 옮겨도 경로가 유지되고, 어느 레이어를 참조하는지 한눈에 보인다. 같은 폴더의 './x' 는 허용한다.",
};

/**
 * 상위로 올라가는 상대 경로. 모든 레이어에 공통으로 적용한다.
 *
 * 한 단계(`../x`)도 막는 이유: 경로만 보고는 어느 레이어를 참조하는지 알 수 없고,
 * 파일을 옮기면 전부 깨진다. 상대 경로는 금지 import 규칙의 우회로이기도 하다.
 */
const PARENT_RELATIVE = {
  group: ["../*", "../../*", "../../../*", "../../../../*"],
  message: MSG.noParentRelative,
};

/**
 * 프레임워크·상태·표현 라이브러리. domain 과 application 이 모르는 것들.
 * ARCH-001 / ARCH-002 / ARCH-015 / ARCH-016 에 대응한다.
 */
const FRAMEWORK = [
  "react", "react/*", "react-dom", "react-dom/*",
  "next", "next/*",
  "react-native", "react-native/*", "expo", "expo-*", "@react-navigation/*",
  "zustand", "zustand/*", "jotai", "recoil", "redux", "@reduxjs/*",
  "@tanstack/react-query",
  // 이 프로젝트가 실제로 설치한 표현 라이브러리 (ARCH-015, ARCH-016)
  "chart.js", "chart.js/*", "react-chartjs-2",
  "motion", "motion/*", "framer-motion",
];

/**
 * I/O — domain 이 직접 부르면 단위 테스트가 통합 테스트가 된다.
 * ARCH-005 / ARCH-006 에 대응한다.
 */
const IO_MODULES = [
  "node:fs", "node:fs/promises", "node:path", "node:os", "node:http", "node:https",
  "node:net", "node:dns", "node:child_process", "node:worker_threads",
  "fs", "fs/promises", "path", "os", "http", "https", "net", "dns",
  "child_process", "worker_threads",
  "@prisma/client", "prisma", "drizzle-orm", "drizzle-orm/*",
  "typeorm", "mongoose", "mongodb", "pg", "mysql2", "redis", "ioredis",
  "@supabase/supabase-js", "@supabase/*",
  "firebase", "firebase/*", "@aws-sdk/*",
  "axios", "ky", "got", "node-fetch",
];

/**
 * no-restricted-imports 규칙을 만든다.
 *
 * PARENT_RELATIVE 를 각 레이어의 patterns 안에 넣는 이유: flat config 는 같은 규칙 이름을
 * 병합하지 않고 덮어쓴다. 공통 규칙을 별도 config 객체로 분리하면 나중에 오는 쪽이
 * 앞의 레이어별 규칙을 통째로 지운다.
 *
 * 빈 group 을 버리는 이유: 빈 배열을 넘기면 ESLint 가 설정 스키마 오류로 죽는다.
 * 규칙 위반이 아니라 설정 오류라서 "lint 가 아예 안 도는" 상태가 된다.
 */
function restrict(...groups) {
  const patterns = [...groups, PARENT_RELATIVE].filter((g) => g.group.length > 0);
  return ["error", { patterns }];
}

const layerRules = [
  {
    // domain — 가장 안쪽. 어느 레이어도 import 하지 않는다
    files: ["src/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(
        // ARCH-001, ARCH-002, ARCH-015
        { group: FRAMEWORK, message: MSG.domainNoFramework },
        // ARCH-005, ARCH-006
        { group: IO_MODULES, message: MSG.domainNoIO },
        // ARCH-003, ARCH-004, ARCH-011
        {
          group: ["@/application/**", "@/infrastructure/**", "@/presentation/**", "@/app/**"],
          message: MSG.domainNoOuter,
        },
      ),
      // ARCH-007 — import 가 아니라 전역 호출이라 no-restricted-imports 로는 못 막는다
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "domain 은 네트워크를 모른다. 포트로 선언하고 주입받아라." },
        { name: "localStorage", message: "domain 은 저장소를 모른다. 포트로 선언하고 주입받아라." },
        { name: "sessionStorage", message: "domain 은 저장소를 모른다. 포트로 선언하고 주입받아라." },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message:
            "domain 에서 현재 시각을 직접 읽지 않는다. 인자로 주입받아라 — 그래야 시간에 의존하는 규칙(최근 30일 추이, 전일 대비 증감)을 테스트할 수 있다.",
        },
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: "domain 에서 현재 시각을 직접 읽지 않는다. 인자로 주입받아라.",
        },
      ],
    },
  },
  {
    // application — domain 만 본다
    files: ["src/application/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(
        // ARCH-016 (표현 라이브러리 포함)
        { group: FRAMEWORK, message: MSG.applicationNoFramework },
        // ARCH-009, ARCH-010, ARCH-012
        {
          group: ["@/infrastructure/**", "@/presentation/**", "@/app/**"],
          message: MSG.applicationNoInfra,
        },
      ),
    },
  },
  {
    // infrastructure — domain 의 포트를 구현한다. presentation 은 모른다
    files: ["src/infrastructure/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(
        // ARCH-008
        { group: ["@/presentation/**", "@/app/**"], message: MSG.infraNoPresentation },
      ),
    },
  },
  {
    // presentation (컴포넌트·훅·차트) — ARCH-013
    files: ["src/presentation/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(
        { group: ["@/infrastructure/**"], message: MSG.presentationNoInfra },
      ),
    },
  },
  {
    // presentation (App Router 진입점) — ARCH-014
    // src/app/ 은 프레임워크 제약으로 presentation 레이어의 일부다.
    // 자세한 내용은 .curvez/architecture.md 의 `## 예외` 를 보라.
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(
        { group: ["@/infrastructure/**"], message: MSG.presentationNoInfra },
      ),
    },
  },
  {
    // 컴포지션 루트 — infrastructure 를 import 하는 유일한 파일.
    // .curvez/architecture.md 의 `## 예외` 에 만료 조건과 함께 기록돼 있다.
    files: ["src/composition.ts"],
    rules: {
      "no-restricted-imports": restrict(
        { group: FRAMEWORK, message: MSG.compositionNoFramework },
        { group: ["@/presentation/**", "@/app/**"], message: MSG.compositionNoView },
      ),
    },
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  // 계층 규칙은 기존 설정 뒤에 둔다. flat config 는 뒤가 앞을 덮어쓴다.
  ...layerRules,
]);

export default eslintConfig;
