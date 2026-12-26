import { schema } from "src/schema";
import { sql } from "src/sql";

// Once, before the servers start.
await sql.unsafe(schema);
await sql.end();
