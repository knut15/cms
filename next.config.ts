import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      /*
       * 서버 액션 요청 본문의 상한. 기본값은 1MB 인데 **썸네일 상한(2MB)보다 작아서**
       * 큰 이미지를 올리면 액션에 닿기도 전에 요청이 끊겼다.
       *
       * 이미지만 실리는 것이 아니다 — 같은 요청에 본문 마크다운과 나머지 입력이 함께
       * 가고, multipart 가 경계·헤더로 더 붙인다. 문서가 그 여유를 두라고 한다.
       * 그래서 `THUMBNAIL_MAX_BYTES` 의 두 배로 잡았다.
       *
       * 근거: node_modules/next/dist/docs/01-app/03-api-reference/05-config/
       *       01-next-config-js/serverActions.md
       */
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
