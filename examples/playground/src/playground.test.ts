import { setTimeout as sleep } from "node:timers/promises";
import postgres from "postgres";
import { openPlayground } from "src/openPlayground.fixture";
import { afterAll, expect, test, vi } from "vitest";
import { z } from "zod";

// Four servers with four clients, one PostgreSQL, and nothing in memory. Everything goes through the door, as with customers. `pnpm playground` opens the same one for you.

// Most stories start processes, and that takes long on a busy machine.
vi.setConfig({ testTimeout: 60_000 });

const { database, ask, post, kill, crash, type, close } =
  await openPlayground();

const sql = postgres(database, { max: 2, onnotice: () => {} });

afterAll(async () => {
  await sql.end();
  await close();
});

const balance = z.object({ left: z.number(), held: z.number() });
const state = z.object({ credits: balance, exports: balance });

const look = async (user: string) => {
  const answer = await ask(user, "GET", "/me/purse");
  const { credits, exports } = state.parse(await answer.json());

  return { ...credits, exports: exports.left };
};

const countRuns = async (user: string) => {
  const [row] = await sql<{ runs: number }[]>`
    select count(*)::int as runs from runs where owner = ${user}`;

  return row?.runs;
};

/** `{ 200: 1, 409: 39 }` */
const countStatus = async (answers: Promise<Response>[]) => {
  const all = await Promise.all(answers);
  const counts = new Map<number, number>();

  for (const { status } of all) {
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }

  return Object.fromEntries(counts);
};

const buy = (id: string, payment: string, kind = "paid", owner = "user") =>
  post("shop", "/shop", { kind, payment, owner: { type: owner, id } });

test("four servers with four clients share one database", async () => {
  const servers = new Set<string | null>();

  for (let one = 0; one < 60; one += 1) {
    const { headers } = await ask("many", "GET", "/me/purse");

    servers.add(headers.get("x-server"));
  }

  expect([...servers].toSorted()).toEqual([
    "drizzle",
    "kysely",
    "pg",
    "postgres",
  ]);
});

test("forty clicks at once make one picture, and one is paid", async () => {
  const clicks = Array.from({ length: 40 }, () => post("eva", "/pictures/1"));

  expect(await countStatus(clicks)).toEqual({ 200: 1, 409: 39 });
  expect(await countRuns("eva")).toBe(1);
  expect(await look("eva")).toMatchObject({ left: 45, held: 0 });
});

test("sixty requests with credits for ten are ten pictures", async () => {
  const requests = Array.from({ length: 60 }, (_, id) =>
    post("greedy", `/pictures/${id}`),
  );

  expect(await countStatus(requests)).toEqual({ 200: 10, 402: 50 });
  expect(await countRuns("greedy")).toBe(10);
  expect(await look("greedy")).toMatchObject({ left: 0, held: 0 });
});

test("a model that is down costs nothing, and the same request may try again", async () => {
  expect((await post("unlucky", "/pictures/1?breaks")).status).toBe(500);
  expect(await look("unlucky")).toMatchObject({ left: 50, held: 0 });
  expect((await post("unlucky", "/pictures/1")).status).toBe(200);
  expect(await look("unlucky")).toMatchObject({ left: 45, held: 0 });
});

test("a story costs what it used, is there to be read again, and is paid back once", async () => {
  const [first, second] = [
    await post("writer", "/stories/1"),
    await post("writer", "/stories/1"),
  ];

  expect([first.status, second.status]).toEqual([200, 409]);
  expect(await second.json()).toMatchObject({ code: "ALREADY_DONE", used: 7 });
  expect(await (await ask("writer", "GET", "/stories/1")).json()).toEqual({
    text: "Once upon a time, writer had a purse.",
  });
  expect(await look("writer")).toMatchObject({ left: 43 });

  const refunds = [
    await (await post("writer", "/stories/1/refund")).json(),
    await (await post("writer", "/stories/1/refund")).json(),
  ];

  expect(refunds).toEqual([
    { status: "refunded", units: 7, ended: 0 },
    { status: "already" },
  ]);
  expect(await look("writer")).toMatchObject({ left: 50 });
});

test("a chat costs its words, and whoever leaves pays for those that were made", async () => {
  await (await post("talker", "/chats/1")).text();
  expect(await look("talker")).toMatchObject({ left: 30, held: 0 });

  const { body } = await post("talker", "/chats/2");
  const reader = body?.getReader();

  await reader?.read();
  await reader?.read();
  await reader?.cancel();
  await expect
    .poll(async () => (await look("talker")).held, { timeout: 30_000 })
    .toBe(0);

  const { left } = await look("talker");

  // Two were read, and a few more may have been under way.
  expect(left).toBeLessThanOrEqual(28);
  expect(left).toBeGreaterThan(15);
});

test("a painting of Effect says what was missing, running or done", async () => {
  const twice = [post("effie", "/paintings/1"), post("effie", "/paintings/1")];

  expect(await countStatus(twice)).toEqual({ 200: 1, 409: 1 });
  expect(await (await post("effie", "/paintings/1")).json()).toEqual({
    code: "ALREADY_DONE",
  });
  await post("effie", "/paintings/2");
  await post("effie", "/paintings/3");
  expect(await (await post("effie", "/paintings/4")).json()).toEqual({
    missing: 6,
  });
  expect(await look("effie")).toMatchObject({ left: 14, held: 0 });
});

test("exports are counted beside the credits, three a day", async () => {
  const exports = Array.from({ length: 5 }, (_, id) =>
    post("clerk", `/exports/${id}`),
  );

  expect(await countStatus(exports)).toEqual({ 200: 3, 402: 2 });
  expect(await look("clerk")).toMatchObject({ left: 50, exports: 0 });
});

test("a team pays for its members, up to what each of them may take", async () => {
  expect((await post("bob", "/teams/studio/drawings/0")).status).toBe(402);
  await buy("studio", "pi_team", "paid", "team");

  const draw = (user: string) =>
    Array.from({ length: 10 }, (_, id) =>
      post(user, `/teams/studio/drawings/${user}-${id}`),
    );

  // Six credits each. A fourth one would be 24 of the 20 that a member may take a day.
  expect(await countStatus(draw("bob"))).toEqual({ 200: 3, 402: 7 });
  expect(await countStatus(draw("eve"))).toEqual({ 200: 3, 402: 7 });
  expect((await type("show team:studio")).said).toContain("credits: 64 left");
  expect(await look("bob")).toMatchObject({ left: 50 });
});

test("a payment that the shop tells five times is given once, and taken once", async () => {
  const told: unknown[] = [];

  // Before the purchase was told. The shop comes again.
  expect((await buy("buyer", "pi_1", "paid back")).status).toBe(503);

  for (let one = 0; one < 5; one += 1) {
    told.push(await (await buy("buyer", "pi_1")).json());
  }

  expect(told).toEqual([
    { status: "given", left: 150 },
    ...Array.from({ length: 4 }, () => ({ status: "already" })),
  ]);

  for (let id = 0; id < 12; id += 1) {
    await post("buyer", `/pictures/${id}`);
  }

  // The plan is spent first, because it ends first.
  expect(await look("buyer")).toMatchObject({ left: 90 });
  expect(await (await buy("buyer", "pi_1", "paid back")).json()).toEqual({
    status: "taken",
    units: 90,
    missing: 10,
  });
  expect(await (await buy("buyer", "pi_1")).json()).toEqual({
    status: "already",
  });
  expect(await look("buyer")).toMatchObject({ left: 0 });
});

test("a better plan is there at once, without what was used", async () => {
  await post("fan", "/pictures/1");
  await ask("fan", "PUT", "/me/pro");
  expect(await look("fan")).toMatchObject({ left: 495 });
});

test("an id that says nothing is a 400", async () => {
  const ids = ["%20", "undefined", "x".repeat(600)];

  expect(
    await countStatus(ids.map((id) => post("odd", `/pictures/${id}`))),
  ).toEqual({ 400: 3 });
  expect(await look("odd")).toMatchObject({ left: 50, held: 0 });
});

test("the command says why, and types the same twice without harm", async () => {
  await post("curious", "/stories/2");
  await post("curious", "/stories/2/refund");
  expect((await type("log user:curious credits --for story:2")).said).toMatch(
    /refund .*\n.*charge .*\n.*hold /,
  );
  await type("give user:lucky credits 25 --for support:1");
  expect(
    (await type("give user:lucky credits 25 --for support:1")).said,
  ).toContain("nothing changed");
  expect(await look("lucky")).toMatchObject({ left: 75 });

  const [tidied, tooEarly, misspelled] = await Promise.all([
    type("tidy 90d"),
    type("tidy 1d"),
    type("shwo user:ada"),
  ]);

  expect(tidied.code).toBe(0);
  // A late retry would run again.
  expect(tooEarly.said).toContain("keeps at least 35 days");
  expect(misspelled.code).toBe(2);
});

test("an account that is deleted leaves nothing", async () => {
  await post("gone", "/pictures/1");
  await ask("gone", "DELETE", "/me");

  const rows = await sql`select from purse_accounts where owner_id = 'gone'`;

  expect(rows).toHaveLength(0);
});

test("a hand in the database is found", async () => {
  await post("victim", "/pictures/1");

  const add = (units: number) => sql`
    update purse_grants set units = units + ${units}, "left" = "left" + ${units}
    where account = (
      select id from purse_accounts
      where owner_id = 'victim' and unit = 'credits'
    )`;

  await add(1_000);

  const wrong = await type("check");

  await add(-1_000);

  expect(wrong.code).toBe(1);
  expect(wrong.said).toContain("the log says 45, and 1045 are there");
  expect(await type("check")).toMatchObject({ code: 0 });
});

test("many customers at once find nothing wrong", async () => {
  const { code, said } = await type(
    "stress user credits --yes --times 400 --at-once 20",
  );

  expect(said).toContain("Everybody paid for the work that they got, once.");
  expect(code).toBe(0);
});

/** Asks until it is certain, as a page does that never heard an answer. */
const insist = async (user: string, path: string): Promise<number> => {
  const answer = await post(user, path).then(
    async (response) => ({
      status: response.status,
      said: await response.text(),
    }),
    () => ({ status: 0, said: "" }),
  );

  if (answer.status === 200 || answer.said.includes("ALREADY_DONE")) {
    return 1;
  }

  await sleep(100);

  return 1 + (await insist(user, path));
};

test(
  "servers die and PostgreSQL crashes, and each request is still paid once",
  { timeout: 120_000 },
  async ({ annotate }) => {
    const COSTS = { pictures: 5, stories: 7, paintings: 12 };
    const users = Array.from({ length: 8 }, (_, id) => `storm-${id}`);

    for (const user of users) {
      await ask(user, "PUT", "/me/pro");
    }

    const requests = users.flatMap((user) =>
      Array.from({ length: 10 }, (_, id) =>
        Object.keys(COSTS).map((kind) => ({
          user,
          path: `/${kind}/${user}-${id}`,
        })),
      ).flat(),
    );

    const working = Promise.all(
      requests.map(async ({ user, path }, index) => {
        // Over three seconds, so that each accident hits somebody.
        await sleep(index * 12);

        return insist(user, path);
      }),
    );

    for (const accident of [kill, crash, kill, kill, crash, kill]) {
      await sleep(450);
      await accident();
    }

    const tries = await working;

    const charges = await sql<{ name: string; times: number }[]>`
      select owner_id || '/' || name as name, count(*)::int as times
      from purse_log join purse_accounts on purse_accounts.id = account
      where kind = 'charge' and owner_id like 'storm-%'
      group by 1`;

    // Whoever paid has got it: the model was done, and not only at work.
    const [free] = await sql<{ charges: number }[]>`
      select count(*)::int as charges
      from purse_log join purse_accounts on purse_accounts.id = account
      where kind = 'charge' and owner_id like 'storm-%' and not exists (
        select from runs
        where owner = owner_id and runs.name = purse_log.name and has_ended
      )`;

    const [runs] = await sql<{ all: number }[]>`
      select count(*)::int as all from runs where owner like 'storm-%'`;

    await annotate(
      `${requests.length} requests, asked ${tries.reduce((sum, one) => sum + one, 0)} times. The model ran ${runs?.all} times.`,
    );

    expect(charges).toHaveLength(requests.length);
    expect(charges.filter(({ times }) => times !== 1)).toEqual([]);
    expect(free).toEqual({ charges: 0 });

    const each = 10 * (COSTS.pictures + COSTS.stories + COSTS.paintings);

    for (const user of users) {
      expect(await look(user)).toMatchObject({ left: 500 - each, held: 0 });
    }

    expect(await type("check")).toMatchObject({ code: 0 });
  },
);
