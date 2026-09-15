-- 관리 대상 사이트와 그 메뉴·콘텐츠, 그리고 CMS 자신의 사이드바 구성.
--
-- 0001 과 달리 이 스키마는 **확정된 요구에서 나왔다** — 사이트(HANDWORK · 디자인 시스템 …)를
-- 두고, 각 사이트의 메뉴를 추가·삭제하며, 메뉴별 콘텐츠를 추가·수정·삭제한다.
-- 다만 아직 실제 Supabase 프로젝트에 적용해 검증한 적은 없다. 적용 전에 검토하라.
--
-- 0001 의 content_items 와 겹치지 않는다. 그쪽은 등록된 앱들의 콘텐츠를 **읽기만** 하는
-- 대시보드 표시용이고, 이쪽은 사이트 본문을 직접 편집하는 대상이다.

create table if not exists public.cms_sites (
  id         uuid        primary key default gen_random_uuid(),
  -- 관리 화면의 경로(/sites/<slug>)
  slug       text        not null unique
               check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 40),
  name       text        not null check (length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table if not exists public.cms_navigation (
  id         uuid        primary key default gen_random_uuid(),
  site_id    uuid        not null
               references public.cms_sites (id) on delete cascade,
  slug       text        not null
               check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 40),
  label      text        not null check (length(label) between 1 and 40),
  -- 표시 순서. 작은 수가 앞이다. 0 은 "정해지지 않음" 과 구별되지 않아 1 부터 쓴다
  position   integer     not null default 999,
  -- 사이트 메뉴에서 감출 것인가. 글은 그대로 남는다
  hidden     boolean     not null default false,
  -- 관리 화면에서 편집을 막을 것인가. hidden 과 별개 축이다
  locked     boolean     not null default false,
  created_at timestamptz not null default now(),
  -- **슬러그는 사이트 안에서만 유일하다.** 전역 unique 로 두면 두 사이트가
  -- 똑같이 쓸 법한 'works' 를 한쪽만 가질 수 있게 된다
  unique (site_id, slug)
);

create table if not exists public.cms_entries (
  id         uuid        primary key default gen_random_uuid(),
  -- 메뉴가 사라지면 그 항목은 어느 화면에서도 보이지 않는다. 함께 지운다
  nav_id     uuid        not null
               references public.cms_navigation (id) on delete cascade,
  title      text        not null check (length(title) between 1 and 120),
  summary    text        not null default '' check (length(summary) <= 300),
  body       text        not null default '',
  status     text        not null default 'draft'
               check (status in ('published', 'draft')),
  -- 섹션. 사이트에서 `TOOLS` 같은 제목으로 나뉘는 묶음이라 **값이 고정이다**
  section      text      check (section in ('products', 'tools', 'ideas')),
  -- 카테고리. **직접 입력하는 자유 문자열**이다 (웹앱 · 개발 도구 · 실험 …).
  -- 목록으로 관리하지 않는다 — 미리 등록해야 쓸 수 있으면 글 쓰다 말고 설정으로 가야 한다
  category     text      check (category is null or length(category) between 1 and 30),
  -- 발행 시점. 'YYYY-MM' 이고 **사람이 입력하지 않는다** — 처음 공개될 때 앱이 적는다
  published_on text      check (published_on ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  -- 자유 태그. 순서는 입력한 대로 보존한다
  tags       text[]      not null default '{}'
               check (
                 cardinality(tags) <= 10
                 and not exists (
                   select 1 from unnest(tags) as tag where length(tag) > 20
                 )
               ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 메뉴 화면은 언제나 한 메뉴의 항목을 생성순으로 읽는다
create index if not exists cms_entries_nav_created_idx
  on public.cms_entries (nav_id, created_at);

-- 카테고리·태그로 가로지르는 조회를 붙일 때를 위한 인덱스.
-- gin 은 배열 포함 검사(`tags @> …`)를 위한 것이다
create index if not exists cms_entries_section_idx
  on public.cms_entries (section);
create index if not exists cms_entries_tags_idx
  on public.cms_entries using gin (tags);

-- CMS 사이드바 구성.
--
-- **경로도 라벨도 여기 없다.** 그것들은 라우트의 성질이라 코드가 정의하고,
-- 이 표는 그 항목을 보여줄지(visible)와 순서(position)만 담는다.
-- 경로를 데이터로 두면 저장된 값이 존재하지 않는 화면을 가리킬 수 있다.
create table if not exists public.cms_menu_settings (
  key      text    primary key check (length(key) between 1 and 40),
  visible  boolean not null default true,
  position integer not null default 0
);

-- RLS
--
-- 0001 과 같은 방침이다. 정책을 붙이지 않고 RLS 만 켠다 — "정책 없음 = 전부 거부" 에서
-- 시작하는 편이 안전하다. 관리 화면의 쓰기는 service role 키로 RLS 를 우회한다.
-- 사이트(공개 읽기)를 붙일 때 published 행만 여는 select 정책을 추가하라.
alter table public.cms_sites         enable row level security;
alter table public.cms_navigation    enable row level security;
alter table public.cms_entries       enable row level security;
alter table public.cms_menu_settings enable row level security;

-- 초기 사이트.
--
-- 디자인 시스템은 **사이트만** 만든다. 그쪽 메뉴 구성은 아직 정해지지 않았고,
-- 지어내 넣으면 그 값이 확정된 것처럼 굳는다.
insert into public.cms_sites (slug, name)
values
  ('handwork',      'HANDWORK'),
  ('design-system', '디자인 시스템')
on conflict (slug) do nothing;

-- HANDWORK 의 메뉴 4개
insert into public.cms_navigation (site_id, slug, label)
select site.id, menu.slug, menu.label
from public.cms_sites site
cross join (values
  ('works',  'Works'),
  ('cases',  'Cases'),
  ('labs',   'Labs'),
  ('design', 'Design')
) as menu (slug, label)
where site.slug = 'handwork'
on conflict (site_id, slug) do nothing;
