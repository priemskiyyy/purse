import { openWorker } from "src/testing/openWorker.fixture";
import { afterAll, beforeAll, expect, test, vi } from "vitest";

// `workerd` and the database start slowly on a busy machine.
vi.setConfig({ testTimeout: 60_000 });

const opened: Awaited<ReturnType<typeof openWorker>>[] = [];

const app = () => {
  const [worker] = opened;

  if (worker === undefined) {
    throw new Error("The worker does not run.");
  }

  return worker;
};

const readState = async (user: string) => {
  const answer = await app().ask(user, "GET", "/purse");
  const state: unknown = await answer.json();

  return state;
};

beforeAll(async () => {
  opened.push(await openWorker());
});

afterAll(async () => {
  await Promise.all(opened.map((worker) => worker.close()));
});

test("each request has a connection of its own", async () => {
  const { ask } = app();

  const export1 = await ask("ada", "POST", "/exports/1");
  const again = await ask("ada", "POST", "/exports/1");

  expect(await export1.json()).toEqual({ url: "/files/1.pdf" });
  expect(await again.json()).toMatchObject({ code: "ALREADY_DONE", used: 1 });
});

test("whoever reads to the end pays for every word", async () => {
  const chat = await app().ask("ben", "POST", "/chats/1");

  expect(await chat.text()).toBe("Once upon a time a cat paid for words ");
  expect(await readState("ben")).toMatchObject({
    credits: { left: 91, held: 0 },
  });
});

test("whoever leaves pays for what was written until then", async () => {
  const page = new AbortController();
  const chat = await app().ask("eve", "POST", "/chats/1", page.signal);
  const reader = chat.body?.getReader();

  await reader?.read();
  await reader?.read();
  page.abort();

  await vi.waitFor(
    async () => {
      expect(await readState("eve")).toMatchObject({ credits: { held: 0 } });
    },
    { timeout: 30_000, interval: 100 },
  );

  const written = await app().ask("eve", "GET", "/purse/credits/used");

  // Two were read, and more were on their way. Nine would be all.
  expect(await written.text()).toMatch(/"kind":"chat","units":[2-8]\}\]$/);
});
