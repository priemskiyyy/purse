import type { Balance } from "src/types/Balance";
import type { Cap } from "src/types/Cap";
import type { Units } from "src/types/Units";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

type Transaction = { query: (text: string) => Promise<void> };

type Settings = { cap?: Cap; isAlone: boolean };

/** Which answers there are for which options, and what the compiler says about a mistake. */
export const verifyWork = async (
  credits: Balance<Transaction>,
  { cap, isAlone }: Settings,
  settings: Settings,
) => {
  const measured = async () => ({ used: 3, value: "Dear Ada" });

  const draft = await credits.spend({ for: "draft:1", most: 5 }, measured);

  if (draft.status === "done") {
    draft.value satisfies string;
    draft.left satisfies Units;
  } else if (draft.status === "short") {
    draft.missing satisfies number;
  } else if (draft.status === "running") {
    draft.until satisfies Date;
  } else if (draft.status === "already") {
    draft.used satisfies number;
  } else {
    // Without a cap there is nothing else to handle.
    assertUnreachable(draft);
  }

  const known = await credits.spend(
    { for: "export:1", cost: 5 },
    async () => 7,
  );

  if (known.status === "done") {
    known.value satisfies number;
  }

  const member: Cap = { name: "member:bob", units: 5, every: "month" };

  const capped = await credits.spend(
    { for: "draft:1", cost: 5, cap: member },
    async () => 7,
  );

  if (capped.status === "over") {
    capped.left satisfies number;
  }

  // A cap that may be there may be reached.
  const maybe = await credits.hold({ for: "run:1", most: 5, ...settings });

  if (maybe.status === "over" || maybe.status === "running") {
    maybe satisfies { left: number } | { until: Date };
  }

  const held = await credits.hold({ for: "run:1", most: 5 });
  const alone = await credits.hold({ for: "run:1", most: 5, isAlone: true });
  const perhaps = await credits.hold({ for: "run:1", most: 5, isAlone });
  const shared = await credits.hold({ for: "run:1", most: 5, isAlone: false });

  if (alone.status === "running" || perhaps.status === "running") {
    alone satisfies { status: string };
  }

  const chat = await credits.stream(
    { for: "chat:1", most: 5 },
    async function* (cost) {
      cost.add(1);
      yield "a";
    },
  );

  if (chat.status === "open") {
    for await (const word of chat.value) {
      word satisfies string;
    }

    (await chat.done) satisfies { status: "charged" | "unknown" };
  }

  // @ts-expect-error without a cap, nothing can be over it
  if (draft.status === "over") {
    return;
  }

  // @ts-expect-error a job that is tried again goes on, so nothing is running
  if (held.status === "running") {
    return;
  }

  // @ts-expect-error the same, said outright
  if (shared.status === "running") {
    return;
  }

  // @ts-expect-error nobody says what it used
  await credits.spend({ for: "draft:1", most: 5 }, async () => "Dear Ada");

  // @ts-expect-error a price that is known before, or the most
  await credits.spend({ for: "draft:1" }, measured);

  // @ts-expect-error not both of them
  await credits.spend({ for: "draft:1", cost: 5, most: 5 }, measured);

  // @ts-expect-error a name has a kind and an id
  await credits.spend({ for: "draft", cost: 1 }, measured);

  // @ts-expect-error a typo, which a type parameter would take
  await credits.spend({ for: "draft:1", cost: 1, witin: "1h" }, measured);

  // @ts-expect-error a typo here too
  await credits.hold({ for: "run:1", most: 1, alone: true });

  // @ts-expect-error not a duration
  await credits.hold({ for: "run:1", most: 1, within: "10 minutes" });

  // @ts-expect-error a cap begins again with each period, so it has to say which
  await credits.hold({ for: "run:1", most: 1, cap: { name: "x", units: 1 } });

  // @ts-expect-error an answer word by word comes from a generator
  await credits.stream({ for: "chat:1", most: 5 }, async () => "Dear Ada");

  // @ts-expect-error the work starts when it is held, and not before
  await credits.spend({ for: "draft:1", cost: 5 }, measured());

  return cap;
};
