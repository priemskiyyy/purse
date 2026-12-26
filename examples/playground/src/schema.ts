import { schema as purse } from "@priemskiyyy/purse-postgres";

/** `runs` is what the model did, whoever paid for it. The test compares it with the books. */
export const schema = `
create table subscribers (id text primary key);
create table stories (id text primary key, owner text not null, text text not null);
create table runs (owner text not null, name text not null, has_ended boolean not null default false, id bigint generated always as identity primary key);
create index runs_name on runs (owner, name);

${purse}
`;
