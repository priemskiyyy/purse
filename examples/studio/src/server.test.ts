import { stress } from "@priemskiyyy/purse/testing";
import type { TransactionSql } from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { signEvent } from "src/testing/signEvent.fixture";
import { afterAll, beforeEach, expect, test, vi } from "vitest";

// The studio connects to what is written there when its first file is read.
vi.stubEnv("STUDIO_DATABASE_URL", await createDatabase());
vi.stubEnv("STUDIO_STRIPE_SECRETS", "whsec_a-test");

const { sql } = await import("src/sql");
const { purse } = await import("src/purse");
const { server } = await import("src/server");
const { startWork } = await import("src/startWork");
const { writeDraft } = await import("src/writeDraft");

const services = {
  balanceOf: (id: string) => purse.for({ type: "user", id }),
  camera: {
    render: async (_: string, { key }: { key: string }) => ({
      url: `https://films.test/${key}`,
      credits: 12,
    }),
  },
  stripe: { async *listEvents() {} },
  db: {
    saveFilm: async (tx: TransactionSql, id: string, url: string) => {
      await tx`insert into films (id, owner, url) values (${id}, 'ada', ${url})`;
    },
  },
};

const ask = async (
  path: string,
  { method = "POST", body = {} }: { method?: string; body?: object } = {},
) => {
  const response = await server.request(path, {
    method,
    headers: { "x-user": "ada" },
    ...(method === "POST" && { body: JSON.stringify(body) }),
  });

  const answer: unknown = await response.json();

  return [response.status, answer];
};

const { credits } = purse.for({ type: "user", id: "ada" });

beforeEach(async () => {
  await sql`truncate jobs, films`;
  await purse.forget({ type: "user", id: "ada" });
});

afterAll(() => sql.end());

test("three exports a day, and a double click is one of them", async () => {
  const [first, second] = await Promise.all([
    ask("/exports/1"),
    ask("/exports/1"),
  ]);

  expect([first, second].map(([status]) => status).toSorted()).toEqual([
    200, 409,
  ]);
  await ask("/exports/2");
  await ask("/exports/3");
  expect(await ask("/exports/4")).toEqual([
    402,
    { code: "NOT_ENOUGH", unit: "exports", left: 0, missing: 1 },
  ]);
  expect(await ask("/purse", { method: "GET" })).toMatchObject([
    200,
    { credits: { left: 50 }, exports: { left: 0, held: 0 } },
  ]);
});

test("a film is held at once, and paid when it is there", async () => {
  const film = { body: { script: "A cat learns to fly." } };

  expect(await ask("/films/f1", film)).toEqual([202, { id: "f1" }]);
  // The page did not hear the answer, and asks again.
  expect(await ask("/films/f1", film)).toEqual([202, { id: "f1" }]);
  expect(await credits.state()).toMatchObject({ left: 10, held: 40 });
  expect(await ask("/films/f2", film)).toEqual([
    402,
    { code: "NOT_ENOUGH", unit: "credits", left: 10, missing: 30 },
  ]);
  // One job for the first, and none for the one that nobody could pay.
  expect(await sql`select id from jobs`).toHaveLength(1);

  const worker = startWork(services);

  await expect.poll(() => sql`select id from films`).toEqual([{ id: "f1" }]);
  await worker.stop();
  expect(await credits.state()).toMatchObject({ left: 38, held: 0 });
  expect(await ask("/films/f1", film)).toEqual([
    409,
    { code: "ALREADY_DONE", unit: "credits", used: 12 },
  ]);
});

test("a purchase that Stripe tells twice is given once, and taken when it is paid back", async () => {
  const tell = async (id: string, type: string, object: object) => {
    const response = await server.request("/webhooks/stripe", {
      method: "POST",
      ...signEvent("whsec_a-test", { id, type, object }),
    });

    const answer: unknown = await response.json();

    return answer;
  };

  const metadata = { user: "ada", credits: "1000" };
  const paid = { id: "pi_1", metadata };
  const back = { payment_intent: "pi_1", refunded: true, metadata };
  const worker = startWork(services);

  expect(await tell("evt_1", "payment_intent.succeeded", paid)).toEqual({
    answer: "queued",
  });
  expect(await tell("evt_1", "payment_intent.succeeded", paid)).toEqual({
    answer: "duplicate",
  });
  await expect.poll(() => credits.left()).toBe(1_050);
  await tell("evt_2", "charge.refunded", back);
  await expect.poll(() => credits.left()).toBe(50);
  await worker.stop();
  expect(await purse.check()).toEqual([]);
});

test("many customers at once pay for each draft once", async () => {
  const report = await stress(
    ({ credits: balance, request, work }) =>
      writeDraft(
        {
          credits: balance,
          write: async () => ({ text: "", credits: await work() }),
        },
        { request, prompt: "A story" },
      ),
    { purse, owner: "user", unit: "credits", times: 200, atOnce: 20 },
  );

  expect(report).toMatchObject({ findings: [], problems: [] });
});

test("nobody sees anything without a session", async () => {
  expect((await server.request("/purse")).status).toBe(401);
});
