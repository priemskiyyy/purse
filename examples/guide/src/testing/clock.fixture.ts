/** PostgreSQL finds this `clock_timestamp()` before its own, so that time passes when a test says so. */
export const CLOCK = `
create schema clock;
create table clock.passed (length bigint not null);
insert into clock.passed values (0);
create function clock.clock_timestamp() returns timestamptz language sql volatile
  as 'select pg_catalog.clock_timestamp() + (select length from clock.passed) * interval ''1 millisecond''';
`;
