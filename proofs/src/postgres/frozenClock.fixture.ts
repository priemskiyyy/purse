/** Time stands still until somebody moves it. Then the same life has the same times in every store. */
export const FROZEN_CLOCK = `
create table clock.frozen (time bigint not null);
insert into clock.frozen values (0);
create or replace function clock.clock_timestamp() returns timestamptz language sql volatile
  as 'select timestamptz ''epoch'' + (select time from clock.frozen) * interval ''1 millisecond''';
`;
