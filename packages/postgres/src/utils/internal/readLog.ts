import type { EntryKind, LogEntry, Place } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";
import type { Row } from "src/types/Row";
import { readNumber } from "src/utils/internal/readNumber";
import { readText } from "src/utils/internal/readText";

const READ = `
select id::text as id, kind, name, units::text as units, at::text as at
from purse_log
where account = (
    select id from purse_accounts
    where owner_type = $1 and owner_id = $2 and unit = $3
  )
  and ($4::text is null or id < $4::text::bigint)
-- With the name of the table, or it would be the text of above, where 9 comes after 10.
order by purse_log.id desc
limit $5::text::bigint`;

const KINDS: { [Kind in EntryKind]: Kind } = {
  give: "give",
  raise: "raise",
  take: "take",
  hold: "hold",
  charge: "charge",
  release: "release",
  late: "late",
  end: "end",
  refund: "refund",
};

const isKind = (text: string): text is EntryKind => Object.hasOwn(KINDS, text);

const readKind = (row: Row) => {
  const kind = readText(row, "kind");

  if (!isKind(kind)) {
    throw new Error(
      `Purse: the log has a line of the kind "${kind}", which this version does not know.`,
    );
  }

  return kind;
};

export const readLog = async <Tx>(
  { query }: Driver<Tx>,
  { owner, unit }: Place,
  { limit, before }: { limit: number; before: string | null },
): Promise<LogEntry[]> => {
  const rows = await query(
    READ,
    [owner.type, owner.id, unit, before, `${limit}`],
    null,
  );

  return rows.map((row) => ({
    id: readText(row, "id"),
    kind: readKind(row),
    for: readText(row, "name"),
    units: readNumber(row, "units"),
    at: new Date(readNumber(row, "at")),
  }));
};
