-- Supabase SQL schema cho project The Weakest Link
-- Chạy toàn bộ file này trong SQL Editor của Supabase

create extension if not exists pgcrypto;

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create table if not exists games (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'The Weakest Link',
  status text not null default 'draft',
  num_players integer not null default 9,
  current_round integer not null default 0,
  bank numeric(12,2) not null default 0,
  total_bank numeric(12,2) not null default 0,
  currency_prefix text default '',
  currency_suffix text default '',
  auto_bank boolean not null default false,
  limit_cash boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  name text not null,
  player_order integer not null,
  status text not null default 'alive',
  score numeric(12,2) not null default 0,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, player_order)
);

create table if not exists rounds (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  round_number integer not null,
  time_limit integer not null default 180,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, round_number)
);

create table if not exists round_values (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  value_index integer not null,
  value_amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (round_id, value_index)
);

create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  round_id uuid references rounds(id) on delete set null,
  question_text text not null,
  answer_text text,
  correct_answer text,
  question_order integer not null default 0,
  is_used boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists player_round_results (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  round_id uuid not null references rounds(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  answered_correctly boolean not null default false,
  answer_time_seconds integer,
  score_earned numeric(12,2) not null default 0,
  result_status text not null default 'playing',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_games_updated_at
before update on games
for each row execute function update_updated_at_column();

create trigger trg_players_updated_at
before update on players
for each row execute function update_updated_at_column();

create trigger trg_rounds_updated_at
before update on rounds
for each row execute function update_updated_at_column();

create trigger trg_questions_updated_at
before update on questions
for each row execute function update_updated_at_column();

create trigger trg_player_round_results_updated_at
before update on player_round_results
for each row execute function update_updated_at_column();

create index if not exists idx_players_game_id on players(game_id);
create index if not exists idx_rounds_game_id on rounds(game_id);
create index if not exists idx_questions_game_id on questions(game_id);
create index if not exists idx_player_round_results_game_id on player_round_results(game_id);

-- RLS (tùy chọn)
alter table games enable row level security;
alter table players enable row level security;
alter table rounds enable row level security;
alter table round_values enable row level security;
alter table questions enable row level security;
alter table player_round_results enable row level security;

create policy if not exists "Allow authenticated users to read all data" on games
  for select to authenticated using (true);

create policy if not exists "Allow authenticated users to insert data" on games
  for insert to authenticated with check (true);

create policy if not exists "Allow authenticated users to update data" on games
  for update to authenticated using (true) with check (true);

create policy if not exists "Allow authenticated users to delete data" on games
  for delete to authenticated using (true);

create policy if not exists "Allow authenticated users to read all data" on players
  for select to authenticated using (true);
create policy if not exists "Allow authenticated users to insert data" on players
  for insert to authenticated with check (true);
create policy if not exists "Allow authenticated users to update data" on players
  for update to authenticated using (true) with check (true);
create policy if not exists "Allow authenticated users to delete data" on players
  for delete to authenticated using (true);

create policy if not exists "Allow authenticated users to read all data" on rounds
  for select to authenticated using (true);
create policy if not exists "Allow authenticated users to insert data" on rounds
  for insert to authenticated with check (true);
create policy if not exists "Allow authenticated users to update data" on rounds
  for update to authenticated using (true) with check (true);
create policy if not exists "Allow authenticated users to delete data" on rounds
  for delete to authenticated using (true);

create policy if not exists "Allow authenticated users to read all data" on round_values
  for select to authenticated using (true);
create policy if not exists "Allow authenticated users to insert data" on round_values
  for insert to authenticated with check (true);
create policy if not exists "Allow authenticated users to update data" on round_values
  for update to authenticated using (true) with check (true);
create policy if not exists "Allow authenticated users to delete data" on round_values
  for delete to authenticated using (true);

create policy if not exists "Allow authenticated users to read all data" on questions
  for select to authenticated using (true);
create policy if not exists "Allow authenticated users to insert data" on questions
  for insert to authenticated with check (true);
create policy if not exists "Allow authenticated users to update data" on questions
  for update to authenticated using (true) with check (true);
create policy if not exists "Allow authenticated users to delete data" on questions
  for delete to authenticated using (true);

create policy if not exists "Allow authenticated users to read all data" on player_round_results
  for select to authenticated using (true);
create policy if not exists "Allow authenticated users to insert data" on player_round_results
  for insert to authenticated with check (true);
create policy if not exists "Allow authenticated users to update data" on player_round_results
  for update to authenticated using (true) with check (true);
create policy if not exists "Allow authenticated users to delete data" on player_round_results
  for delete to authenticated using (true);
