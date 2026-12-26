import { createTestPurse } from "@priemskiyyy/purse/testing";
import { simulate } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import type { TransactionSql } from "postgres";
import type { Services } from "src/services";
import { beforeEach, expect, test, vi } from "vitest";

// The studio reads it when its first file is read.
vi.stubEnv("STUDIO_STRIPE_SECRETS", "whsec_a-test");

const { units } = await import("src/units");
const { relay } = await import("src/relay");
const { work } = await import("src/work");

const none: { tx: "none" } = { tx: "none" };
const film = { id: "f1", user: "ada", script: "A cat learns to fly." };

const paid = { id: "pi_1", metadata: { user: "ada", credits: "1000" } };

const paidBack = {
  payment_intent: "pi_1",
  refunded: true,
  metadata: { user: "ada" },
};

/** Fakes that remember what they were asked, and books in memory. */
const world = () => {
  const books = createTestPurse({ options: { owners: ["user"], units } });
  const rendered = new Set<string>();
  const saved: string[] = [];
  const listed: object[] = [];

  const camera: Services["camera"] = {
    render: async (_, { key }) => {
      rendered.add(key);

      return { url: `https://films.test/${key}`, credits: 12 };
    },
  };

  const db: Services["db"] = {
    // In a simulation the transaction is one in memory, and says what to do when it fails.
    saveFilm: async (tx: TransactionSql | MemoryTransaction, id) => {
      saved.push(id);

      if ("undo" in tx) {
        tx.undo.push(() => saved.pop());
      }
    },
  };

  const stripe: Services["stripe"] = {
    async *listEvents() {
      yield* listed;
    },
  };

  return {
    books,
    rendered,
    saved,
    listed,
    camera,
    db,
    stripe,
    balanceOf: books.customer,
  };
};

const start = () => simulate(relay, { world, work });

let app: ReturnType<typeof start>;

beforeEach(() => {
  app = start();
});

test("a film costs what the camera says", async () => {
  await app.jobs.film(film, none);
  await app.run();

  const { credits } = app.world.books.customer("ada");

  expect(app.world.saved).toEqual(["f1"]);
  expect(await credits.state()).toMatchObject({ left: 38, held: 0 });
});

test("whatever goes wrong, a film is saved once and paid once", async () => {
  await app.attack({
    act: ({ jobs }) => jobs.film(film, none),
    check: async ({ world: { books, saved } }) => {
      const { credits } = books.customer("ada");

      expect(saved).toEqual(["f1"]);
      expect(await credits.state()).toMatchObject({ left: 38, held: 0 });
      expect(await books.purse.check()).toEqual([]);
    },
  });
});

test("a film that cannot be made costs nothing", async () => {
  app.world.camera.render = async () => {
    throw new Error("the camera is broken");
  };

  await app.jobs.film(film, none);
  await app.advance("1h");

  const { books } = app.world;
  const { credits } = books.customer("ada");

  expect(await app.jobs.film.failed()).toHaveLength(1);

  // The clock of the books is another one. What was held comes back by itself.
  expect(await credits.state()).toMatchObject({ left: 10, held: 40 });
  books.advance("10m");
  expect(await credits.state()).toMatchObject({ left: 50, held: 0 });
});

test("a purchase that is told three times is given once", async () => {
  const { stripe } = app.receive.webhooks;

  await stripe("payment_intent.succeeded", paid, { times: 3 });
  await app.run();

  const { credits } = app.world.books.customer("ada");

  expect(await credits.left()).toBe(1_050);
});

test("whatever goes wrong, a purchase is given once", async () => {
  await app.attack({
    act: async ({ receive: { webhooks } }) => {
      await webhooks.stripe("payment_intent.succeeded", paid, { times: 3 });
      // The same purchase as another event. Dock takes it for something new, and Purse does not.
      await webhooks.stripe("payment_intent.succeeded", paid);
    },
    check: async ({ world: { books } }) => {
      expect(await books.customer("ada").credits.left()).toBe(1_050);
      expect(await books.purse.check()).toEqual([]);
    },
  });
});

test("a purchase that Stripe never told is found, and one that it told is not given again", async () => {
  await app.receive.webhooks.stripe("payment_intent.succeeded", paid);
  await app.advance("25h");

  const list = (id: string, purchase: object) => ({
    id,
    type: "payment_intent.succeeded",
    created: Date.UTC(2026, 0, 2, 6) / 1_000,
    data: { object: purchase },
  });

  app.world.listed.push(
    list("evt_lost", { ...paid, id: "pi_2" }),
    // Dock does not know this event, and Purse knows its purchase.
    list("evt_other", paid),
  );

  await app.advance("2d");

  const { credits } = app.world.books.customer("ada");

  expect(await credits.left()).toBe(2_050);
  expect(await credits.log({ limit: 2 })).toMatchObject([
    { kind: "give", for: "purchase:pi_2" },
    { kind: "give", for: "purchase:pi_1" },
  ]);
});

test("a purchase that is paid back is taken, in whatever order they come", async () => {
  const { stripe } = app.receive.webhooks;

  await stripe("charge.refunded", paidBack);
  await app.run();
  await stripe("payment_intent.succeeded", paid);
  await app.advance("1h");

  const { credits } = app.world.books.customer("ada");

  expect(await credits.left()).toBe(50);
  expect(await credits.log({ limit: 2 })).toMatchObject([
    { kind: "take", for: "purchase:pi_1" },
    { kind: "give", for: "purchase:pi_1" },
  ]);
});

test("a part of the money takes nothing", async () => {
  const { stripe } = app.receive.webhooks;

  await stripe("payment_intent.succeeded", paid);
  await stripe("charge.refunded", { ...paidBack, refunded: false });
  await app.run();

  const { credits } = app.world.books.customer("ada");

  expect(await credits.left()).toBe(1_050);
});
