create table public.review_targets (
  type text not null check (type in ('region', 'place')),
  id text not null,
  primary key (type, id)
);
insert into public.review_targets (type, id) values
  ('region','wonju'), ('region','gangneung'), ('region','jeonju'), ('region','gunsan'), ('region','gyeongju'),
  ('place','gamyeong'), ('place','wonju-market'), ('place','miro-cafe'), ('place','miro-craft'), ('place','culture-street'),
  ('place','anmok'), ('place','makguksu'), ('place','coffee-street'), ('place','songjeong-walk'), ('place','gangmun'),
  ('place','gyeonggijeon'), ('place','veteran'), ('place','hanok-cafe'), ('place','craft'), ('place','omokdae'),
  ('place','modern-museum'), ('place','binhaewon'), ('place','iseongdang'), ('place','chowon'), ('place','jinpo'),
  ('place','daereungwon'), ('place','hwangnambbang'), ('place','no-words'), ('place','gyochon'), ('place','cheomseongdae');

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  target_type text not null,
  target_id text not null,
  author_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) <= 1000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  foreign key (target_type, target_id) references public.review_targets(type, id)
);
create index reviews_target_created on public.reviews (target_type, target_id, created_at desc, id desc);

create table public.review_reports (
  review_id uuid not null references public.reviews(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, reporter_id)
);

alter table public.review_targets enable row level security;
alter table public.reviews enable row level security;
alter table public.review_reports enable row level security;
revoke all on public.review_targets, public.reviews, public.review_reports from public, anon, authenticated;

grant select on public.reviews to anon, authenticated;
grant insert (target_type, target_id, author_id, rating, body) on public.reviews to authenticated;
grant update (rating, body), delete on public.reviews to authenticated;
grant insert (review_id, reporter_id) on public.review_reports to authenticated;

create policy review_public_read on public.reviews for select to anon, authenticated using (true);
create policy review_own_insert on public.reviews for insert to authenticated
  with check ((select auth.uid()) = author_id);
create policy review_own_update on public.reviews for update to authenticated
  using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);
create policy review_own_delete on public.reviews for delete to authenticated
  using ((select auth.uid()) = author_id);
create policy report_own_insert on public.review_reports for insert to authenticated
  with check (
    (select auth.uid()) = reporter_id and exists (
      select 1 from public.reviews
      where id = review_id and author_id <> (select auth.uid())
    )
  );
