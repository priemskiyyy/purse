/**
 * The tables of Purse. Run it once, as a migration of yours. To run it again does nothing. The constraints refuse a balance below 0 or above what was given, whoever writes.
 *
 * @example
 * ```ts
 * await sql.unsafe(schema);
 * ```
 */
export const schema = `create table if not exists purse_accounts (
  id bigint generated always as identity primary key,
  owner_type text not null,
  owner_id text not null,
  unit text not null,
  touched bigint not null,
  unique (owner_type, owner_id, unit)
) with (fillfactor = 70);

create table if not exists purse_grants (
  account bigint not null references purse_accounts on delete cascade,
  name text not null,
  units bigint not null check (units >= 0),
  "left" bigint not null,
  until bigint,
  "order" bigint not null,
  is_taken boolean not null,
  primary key (account, name),
  check ("left" between 0 and units),
  check (not is_taken or "left" = 0)
) with (fillfactor = 70);

create table if not exists purse_holds (
  account bigint not null references purse_accounts on delete cascade,
  name text not null,
  most bigint not null check (most >= 0),
  turn bigint not null,
  at bigint not null,
  due bigint not null,
  touched bigint not null,
  cap text,
  parts jsonb not null,
  closed jsonb,
  primary key (account, name)
);

create index if not exists purse_holds_open on purse_holds (account) where closed is null;

create index if not exists purse_holds_cap on purse_holds (account, cap, at) where cap is not null;

create table if not exists purse_log (
  id bigint generated always as identity primary key,
  account bigint not null references purse_accounts on delete cascade,
  kind text not null,
  name text not null,
  units bigint not null,
  change bigint not null,
  at bigint not null
);

create index if not exists purse_log_account on purse_log (account, id);

create index if not exists purse_log_used on purse_log (account, at) where kind in ('charge', 'refund');
`;
