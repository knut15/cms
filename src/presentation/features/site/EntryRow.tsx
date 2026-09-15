"use client";

import type { CSSProperties } from "react";
import { useState } from "react";

import type { ContentEntry } from "@/domain/site/entry";
import { ENTRY_SECTION_LABEL } from "@/domain/site/entry";
import { RelativeTime } from "@/presentation/components/RelativeTime";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import { deleteEntryAction } from "@/presentation/features/site/actions";
import { DeleteForm } from "@/presentation/features/site/DeleteForm";
import { EntryForm } from "@/presentation/features/site/EntryForm";
import { SECONDARY_BUTTON } from "@/presentation/features/site/form-styles";
import { Modal } from "@/presentation/features/site/Modal";

/**
 * 콘텐츠 목록의 한 줄과 그 줄이 여는 편집 창.
 *
 * **목록 화면에서 떼어 낸 이유는 창을 여닫는 상태 때문이다.** 목록은 서버에서 그려
 * 유스케이스로 데이터를 읽고, 창을 여는 것은 브라우저에서 일어난다. 한 파일에 두면
 * 목록 전체가 클라이언트 컴포넌트가 되어 그 조회를 할 수 없다.
 */

/** 목록의 한 줄. 제목·배지·수정시각·버튼이 한 줄에 선다 */
const ROW_STYLE: CSSProperties = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "var(--space-3)",
  padding: "var(--space-3) var(--space-4)",
};

const TITLE_STYLE: CSSProperties = {
  flex: "1 1 auto",
  minWidth: 0,
  fontSize: "var(--font-size-body)",
  fontWeight: "var(--font-weight-medium)",
  color: "var(--color-text-primary)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const TITLE_COLUMN_STYLE: CSSProperties = {
  display: "flex",
  flex: "1 1 auto",
  minWidth: 0,
  flexDirection: "column",
  gap: "var(--space-1)",
};

/** 섹션 배지. 사이트의 `TOOLS` 제목과 같은 값이라 대문자로 둔다 */
const SECTION_STYLE: CSSProperties = {
  padding: "1px 6px",
  borderRadius: 4,
  border: "1px solid var(--color-border-strong)",
  fontSize: "var(--font-size-caption)",
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: "var(--color-text-secondary)",
};

const TAG_STYLE: CSSProperties = {
  padding: "1px 6px",
  borderRadius: 4,
  backgroundColor: "var(--color-bg-subtle)",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-secondary)",
};

const META_STYLE: CSSProperties = {
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

/**
 * 항목의 메타 줄 — `2026-09 · 실험` 과 태그 배지.
 *
 * 값이 없는 조각은 **그리지 않는다.** 빈 자리에 `-` 나 '미지정' 을 채우면
 * 목록이 정보가 아니라 자리표시자로 가득 찬다.
 */
function EntryMeta({ entry }: { entry: ContentEntry }) {
  const section =
    entry.section === null ? null : ENTRY_SECTION_LABEL[entry.section];
  // 섹션은 사이트에서 제목으로 나뉘는 묶음이라 앞에 두고, 나머지는 한 줄로 잇는다
  const head = [entry.publishedOn, entry.category].filter(
    (part): part is string => part !== null,
  );

  if (section === null && head.length === 0 && entry.tags.length === 0) {
    return null;
  }

  return (
    <span
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "var(--space-2)",
        fontSize: "var(--font-size-caption)",
        color: "var(--color-text-muted)",
      }}
    >
      {section !== null ? (
        <span style={SECTION_STYLE}>{section}</span>
      ) : null}
      {head.length > 0 ? <span>{head.join(" · ")}</span> : null}
      {entry.tags.map((tag) => (
        <span key={tag} style={TAG_STYLE}>
          {tag}
        </span>
      ))}
    </span>
  );
}

/**
 * 목록의 한 줄. **편집은 창에서 한다.**
 *
 * 전에는 `<details>` 로 줄을 펼쳐 그 자리에 폼을 넣었다. 폼이 입력 열 몇 칸에 본문
 * 미리보기까지 갖고 있어, 하나를 펼치면 아래 줄들이 화면 밖으로 밀려나고 목록에서
 * 지금 어디를 보고 있었는지 사라졌다. 창은 목록을 그대로 둔 채 위에 뜬다.
 *
 * 삭제는 줄에 남긴다 — 지우려고 창을 열 이유가 없다.
 */
export function EntryRow({
  entry,
  siteSlug,
  menuSlug,
  canUploadThumbnail,
}: {
  entry: ContentEntry;
  siteSlug: string;
  menuSlug: string;
  canUploadThumbnail: boolean;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div style={ROW_STYLE}>
      <span style={TITLE_COLUMN_STYLE}>
        <span style={TITLE_STYLE}>{entry.title}</span>
        {/* 사이트 목록에 실리는 메타 줄과 같은 모양이다 — `2026-09 · 실험` */}
        <EntryMeta entry={entry} />
      </span>

      <StatusBadge
        variant={entry.status === "published" ? "active" : "draft"}
        label={entry.status === "published" ? "공개" : "초안"}
        size="sm"
      />
      <span style={META_STYLE}>
        수정 <RelativeTime at={entry.updatedAt} />
      </span>

      <button
        type="button"
        style={SECONDARY_BUTTON}
        onClick={() => setEditing(true)}
      >
        편집
      </button>

      <DeleteForm
        action={deleteEntryAction}
        id={entry.id}
        siteSlug={siteSlug}
        menuSlug={menuSlug}
        label="삭제"
        confirmTitle={`'${entry.title}' 을(를) 삭제합니다`}
        confirmDetail={
          entry.thumbnail === null
            ? `${menuSlug}/${entry.slug}.mdx 파일이 사라집니다.`
            : `${menuSlug}/${entry.slug}.mdx 파일과 등록된 썸네일이 함께 사라집니다.`
        }
      />

      <Modal
        open={editing}
        title={entry.title}
        description={`${menuSlug}/${entry.slug}.mdx`}
        onClose={() => setEditing(false)}
      >
        {/*
          **창이 닫히면 폼을 떼어 낸다.** uncontrolled 폼의 `defaultValue` 는 첫 마운트에만
          적용되므로, 붙여 둔 채로 두면 저장 뒤에도 입력칸이 이전 값을 들고 있다.
          다음에 열 때 새로 마운트되면서 저장된 값으로 채워진다.

          전에는 `key` 에 `updatedAt` 을 넣어 매번 다시 마운트했는데, 그 값이 파일 모드에서
          **조회 시각**이라 저장 직후 서버가 새 값을 주는 순간 폼이 통째로 갈렸다 —
          저장 성공 상태까지 함께 사라져 창이 닫히지도, 완료 알림이 뜨지도 않았다.
        */}
        {editing ? (
          <EntryForm
            siteSlug={siteSlug}
            menuSlug={menuSlug}
            entry={entry}
            canUploadThumbnail={canUploadThumbnail}
            onCancel={() => setEditing(false)}
            onSaved={() => setEditing(false)}
          />
        ) : null}
      </Modal>
    </div>
  );
}
