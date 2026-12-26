/** What the rules say about a charge. */
export type ChargeAnswer =
  { status: "charged"; used: number; lost: number } | { status: "unknown" };
