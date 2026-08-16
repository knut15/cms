-- 후보 스키마 — 아직 확정된 것이 아니다.
--
-- 관리자에서 무엇을 관리할지가 미정이라(.curvez/requirements.md 의 미결 질문 1·2),
-- 이 마이그레이션은 `.curvez/research/domain-model.md` 의 도메인 모델을 그대로 테이블로 옮긴
-- **제안**이다. 관리 항목이 확정되면 이 파일을 지우고 다시 쓴다.
--
-- 적용 전에 반드시 검토하라. 아직 실제 Supabase 프로젝트에 적용해 검증한 적이 없다.

create table if not exists public.apps (
  id            text primary key,
  name          text        not null,
  slug          text        not null unique,
  status        text        not null default 'active'
                  check (status in ('active', 'paused', 'error')),
  description   text        not null default '',
  registered_at timestamptz not null default now()
);

create table if not exists public.app_metrics (
  app_id text        not null references public.apps (id) on delete cascade,
  key    text        not null
           check (key in ('activeUsers', 'sessions', 'requests', 'errorRate', 'retention')),
  unit   text        not null default 'count'
           check (unit in ('count', 'percent', 'ms')),
  day    date        not null,
  value  numeric     not null,
  primary key (app_id, key, day)
);

create index if not exists app_metrics_day_idx on public.app_metrics (day desc);

create table if not exists public.activity_events (
  id          uuid        primary key default gen_random_uuid(),
  app_id      text        not null references public.apps (id) on delete cascade,
  level       text        not null default 'info'
                check (level in ('info', 'warning', 'error')),
  kind        text        not null,
  message     text        not null,
  actor       text,
  occurred_at timestamptz not null default now()
);

create index if not exists activity_events_occurred_idx
  on public.activity_events (occurred_at desc);

create table if not exists public.content_items (
  id         uuid        primary key default gen_random_uuid(),
  app_id     text        not null references public.apps (id) on delete cascade,
  title      text        not null,
  type       text        not null default 'unknown',
  status     text        not null default 'draft'
               check (status in ('published', 'draft', 'archived')),
  author     text,
  updated_at timestamptz not null default now()
);

create index if not exists content_items_app_status_idx
  on public.content_items (app_id, status);

create table if not exists public.managed_users (
  id           uuid        primary key default gen_random_uuid(),
  display_name text        not null,
  email        text        not null unique,
  status       text        not null default 'active'
                 check (status in ('active', 'dormant', 'blocked')),
  joined_at    timestamptz not null default now(),
  last_seen_at timestamptz
);

-- 한 사용자가 여러 앱에 속할 수 있다 (domain-model.md 의 ManagedUser.appIds)
create table if not exists public.managed_user_apps (
  user_id uuid not null references public.managed_users (id) on delete cascade,
  app_id  text not null references public.apps (id) on delete cascade,
  primary key (user_id, app_id)
);

-- RLS
--
-- 로그인은 이번 범위 밖이다(.curvez/requirements.md). 그래서 정책을 붙이지 않는다.
-- 다만 RLS 자체는 켜 둔다 — 나중에 인증을 붙일 때 "정책 없음 = 전부 거부" 에서 시작하는 것이
-- "RLS 꺼짐 = 전부 허용" 에서 시작하는 것보다 안전하다.
-- 서버 측 조회는 service role 키로 RLS 를 우회한다.
alter table public.apps              enable row level security;
alter table public.app_metrics       enable row level security;
alter table public.activity_events   enable row level security;
alter table public.content_items     enable row level security;
alter table public.managed_users     enable row level security;
alter table public.managed_user_apps enable row level security;

-- 등록된 앱 2개
insert into public.apps (id, name, slug, status, description)
values
  ('weather', 'Weather', 'weather', 'active', '날씨 조회 앱'),
  ('stamp',   'Stamp',   'stamp',   'active', '스탬프 적립 앱')
on conflict (id) do nothing;
