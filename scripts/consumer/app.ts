import { memory, monthly, Purse } from "@priemskiyyy/purse";
import type { Balance, Owner } from "@priemskiyyy/purse";
import { effect } from "@priemskiyyy/purse-effect";
import { hono } from "@priemskiyyy/purse-hono";
import { postgres as store } from "@priemskiyyy/purse-postgres";
import { attack, createTestPurse, stress } from "@priemskiyyy/purse/testing";
import { Effect } from "effect";
import { Hono } from "hono";

// An app that installed the packed files, and has nothing of this workspace. It is compiled with both TypeScripts, and runs.

const purse = new Purse({
  owners: ["user", "team"],
  units: { credits: { allow: monthly(20) }, exports: {} },
  store: memory(),
});

const verify = (isRight: boolean, what: string) => {
  if (!isRight) {
    throw new Error(`The installed packages fail: ${what}`);
  }
};

type Request = {
  credits: Pick<Balance, "spend">;
  request: string;
  work: () => Promise<number>;
};

const write = ({ credits, request, work }: Request) =>
  credits.spend({ for: `draft:${request}`, most: 10 }, async () => ({
    used: await work(),
    value: "Dear Ada",
  }));

const { credits } = purse.for({ type: "user", id: "ada" });
const draft = await write({ credits, request: "1", work: async () => 5 });

verify(draft.status === "done" && draft.left === 15, "spend");
verify((await attack(write)).length === 0, "attack");

const { findings, problems } = await stress(write, {
  purse,
  owner: "team",
  unit: "credits",
  times: 50,
});

verify(findings.length + problems.length === 0, "stress");

const books = createTestPurse(purse);

books.advance("31d");
verify((await books.customer("ada").credits.left()) === 20, "a test purse");

const { spend, routes } = hono({
  purse,
  owner: () => ({ type: "user", id: "ada" }),
});

const app = new Hono()
  .route("/purse", routes)
  .post("/exports", spend("exports", { cost: 1, for: () => "export:1" }));

verify((await app.request("/purse")).status === 200, "routes");
verify(
  (await app.request("/exports", { method: "POST" })).status === 402,
  "a price in front of a route",
);

const ada = { type: "user", id: "ada" } satisfies Owner<"user">;
const mine = effect({ purse, owner: Effect.succeed(ada) });

const reason = await mine.credits
  .spend({ for: "draft:1", cost: 1 }, Effect.succeed(null))
  .pipe(
    Effect.catchTag("AlreadyDone", ({ used }) => Effect.succeed(used)),
    Effect.runPromise,
  );

verify(reason === 5, "effect");

// A client that nobody knows, with a database that has no answer.
const kept = store({
  driver: {
    query: async () => [],
    transaction: async (run) => run("a transaction"),
  },
});

const wrong = await kept.audit();

verify(wrong.length === 0, "the store in PostgreSQL");

console.log("installed");
