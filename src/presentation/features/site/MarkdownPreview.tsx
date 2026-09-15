import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { CSSProperties } from "react";

/**
 * 본문 마크다운 미리보기.
 *
 * **HTML 을 렌더하지 않는다.** `rehype-raw` 를 붙이지 않았으므로 본문에 적힌
 * `<script>` 나 `<img onerror=…>` 는 그려지지 않고 그대로 버려진다 — 본문은
 * 관리자가 쓰는 값이지만, 그 값이 나중에 어디로 갈지는 이 컴포넌트가 알 수 없다.
 * HTML 을 허용해야 한다면 그때 새니타이저를 함께 붙여야 한다.
 *
 * `remark-gfm` 으로 표·체크박스·취소선·자동 링크를 지원한다. 이것들이 없으면
 * 사람들은 마크다운이 깨진 줄 알고 본문에 HTML 을 적기 시작한다.
 *
 * `"use client"` 를 붙이지 않는다 — 서버에서도 렌더할 수 있어야 한다.
 * 편집기가 클라이언트 컴포넌트라 지금은 클라이언트 번들에 함께 실린다.
 */

const EMPTY_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-muted)",
};

export function MarkdownPreview({ source }: { source: string }) {
  if (source.trim() === "") {
    return <p style={EMPTY_STYLE}>본문이 비어 있습니다.</p>;
  }

  return (
    <div className="ui-markdown">
      <Markdown remarkPlugins={[remarkGfm]}>{source}</Markdown>
    </div>
  );
}
