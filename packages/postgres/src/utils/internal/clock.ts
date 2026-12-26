/** Now, in milliseconds. Not `now()`, which is when the transaction began: whoever waited for a balance would come back into the past. */
export const NOW =
  "floor(extract(epoch from clock_timestamp()) * 1000)::bigint";
