import { schema as purse } from "@priemskiyyy/purse-postgres";
import { schema as relay } from "@priemskiyyy/relay-postgres";

/** The tables of the studio, beside the ones of Purse and of Relay. */
export const schema = `
create table films (id text primary key, owner text not null, url text);

${purse}
${relay}
`;
