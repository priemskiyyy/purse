import type { Cap, Short } from "@priemskiyyy/purse";
import { monthly } from "@priemskiyyy/purse";
import { attack, createTestPurse } from "@priemskiyyy/purse/testing";
import { Hono } from "hono";
import type { Context } from "hono";
import { hc } from "hono/client";
import { HTTPException } from "hono/http-exception";
import { hono } from "src/utils/hono";
import { describe, expect, it } from "vitest";

type Env = { Variables: { user: { id: string } } };

const units = { credits: { allow: monthly(5) }, exports: {} };

const cap: Cap = { name: "feature:film", units: 4, every: "month" };

const pause = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 5);
  });

const start = () => {
  const { purse, customer } = createTestPurse({
    options: { owners: ["user"], units },
  });

  let runs = 0;

  const { spend, refuse, routes } = hono({
    purse,
    owner: async (context: Context<Env>) => ({
      type: "user",
      id: context.get("user").id,
    }),
  });

  const app = new Hono<Env>()
    .onError((_, context) => context.text("broken", 500))
    .use(async (context, next) => {
      context.set("user", { id: context.req.header("x-user") ?? "ada" });
      await next();
    })
    .route("/purse", routes)
    .post(
      "/exports/:id",
      spend("credits", {
        cost: 2,
        for: (context) => `export:${context.req.param("id")}`,
      }),
      async (context) => {
        runs += 1;
        await pause();

        return context.json({ made: true }, 200);
      },
    )
    .post(
      "/films/:id",
      spend("credits", {
        cost: async (context) => (await context.req.text()).length,
        for: async (context) => `film:${context.req.param("id")}`,
        within: "30m",
        cap: () => cap,
      }),
      (context) => context.json({ made: true }),
    );

  const ask = async (path: string, init?: RequestInit) => {
    const response = await app.request(path, init);
    const answer: unknown = await response.json();

    return [response.status, answer];
  };

  return {
    app,
    spend,
    refuse,
    ask,
    ada: customer("ada").credits,
    countRuns: () => runs,
    post: (path: string, body = "") => ask(path, { method: "POST", body }),
  };
};

/** What Cloudflare gives a request, as far as Hono asks for it. */
const createExecution = () => {
  const waited: Promise<unknown>[] = [];

  return {
    waited,
    execution: {
      waitUntil: (work: Promise<unknown>) => {
        waited.push(work);
      },
      passThroughOnException: () => {},
      props: {},
    },
  };
};

describe("spend", () => {
  it("lets a route run once, and says why not", async () => {
    const { post, countRuns, ada } = start();

    const [first, second] = await Promise.all([
      post("/exports/1"),
      post("/exports/1"),
    ]);

    expect(first).toEqual([200, { made: true }]);
    expect(second).toEqual([
      409,
      {
        status: "running",
        unit: "credits",
        until: Date.UTC(2027, 0, 10, 12, 10),
      },
    ]);
    expect(await post("/exports/1")).toEqual([
      409,
      { status: "already", unit: "credits", used: 2 },
    ]);
    expect(await post("/exports/2")).toEqual([200, { made: true }]);
    expect(await post("/exports/3")).toEqual([
      402,
      { status: "short", unit: "credits", left: 1, missing: 1 },
    ]);
    expect(countRuns()).toBe(2);
    expect(await ada.state()).toMatchObject({ left: 1, held: 0 });
  });

  it("asks what it costs, and who may not spend so much", async () => {
    const { post, ada } = start();

    expect(await post("/films/1", "abc")).toEqual([200, { made: true }]);
    expect(await ada.left()).toBe(2);
    expect(await post("/films/2", "ab")).toEqual([
      402,
      { status: "over", unit: "credits", left: 1 },
    ]);
  });

  it("asks a runtime that would stop to wait until the units are paid", async () => {
    const { app, spend, ada } = start();
    const { execution, waited } = createExecution();
    const isAtWork = Promise.withResolvers<null>();
    const isOver = Promise.withResolvers<null>();

    app.post(
      "/songs",
      spend("credits", { cost: 2, for: () => "song:1" }),
      async (context) => {
        isAtWork.resolve(null);
        await isOver.promise;

        return context.json({ made: true });
      },
    );

    const answer = app.request("/songs", { method: "POST" }, {}, execution);

    await isAtWork.promise;
    expect(await ada.state()).toMatchObject({ left: 3, held: 2 });
    expect(waited).toHaveLength(1);

    isOver.resolve(null);
    await Promise.all(waited);
    expect(await ada.state()).toMatchObject({ left: 3, held: 0 });
    expect((await answer).status).toBe(200);
  });

  it("does not tell it that a route failed", async () => {
    const { app, spend, ada } = start();
    const { execution, waited } = createExecution();

    app.post("/broken", spend("credits", { cost: 1, for: () => "x:1" }), () => {
      throw new Error("no");
    });

    const init = { method: "POST" };
    const { status } = await app.request("/broken", init, {}, execution);

    expect(status).toBe(500);
    expect(waited).toHaveLength(1);
    await Promise.all(waited);
    expect(await ada.state()).toMatchObject({ left: 5, held: 0 });
  });

  it("holds the units for as long as the route may take", async () => {
    const { app, spend, post } = start();
    const isOver = Promise.withResolvers<null>();

    app.post(
      "/songs",
      spend("credits", { cost: 1, for: () => "song:1", within: "30m" }),
      async (context) => {
        await isOver.promise;

        return context.json({ made: true });
      },
    );

    const first = post("/songs");

    expect(await post("/songs")).toEqual([
      409,
      {
        status: "running",
        unit: "credits",
        until: Date.UTC(2027, 0, 10, 12, 30),
      },
    ]);
    isOver.resolve(null);
    expect(await first).toEqual([200, { made: true }]);
  });

  it("says the same in a route that spends by itself", async () => {
    const { app, refuse, ada, post } = start();

    app.post("/images/:id", async (context) => {
      const image = await ada.spend(
        { for: `image:${context.req.param("id")}`, most: 4 },
        async () => ({ used: 3, value: "a cat" }),
      );

      if (image.status !== "done") {
        return refuse(context, "credits", image);
      }

      return context.json({ url: image.value });
    });

    expect(await post("/images/1")).toEqual([200, { url: "a cat" }]);
    expect(await post("/images/1")).toEqual([
      409,
      { status: "already", unit: "credits", used: 3 },
    ]);
    expect(await post("/images/2")).toEqual([
      402,
      { status: "short", unit: "credits", left: 2, missing: 2 },
    ]);
  });

  it.each(["held", "done", "constructor", undefined])(
    "breaks when it is told to refuse with the status %s, and never says 200",
    async (status) => {
      const { app, refuse } = start();

      app.onError((error, context) => context.text(error.message, 500));
      app.post("/images", (context) => {
        const answer: Short = { status: "short", left: 1, missing: 1 };

        // As JavaScript calls it, where no compiler looks.
        Reflect.set(answer, "status", status);

        return refuse(context, "credits", answer);
      });

      const response = await app.request("/images", { method: "POST" });

      expect([response.status, await response.text()]).toEqual([
        500,
        `Purse: "${status}" is no refusal.`,
      ]);
    },
  );

  const broken: [400 | 404 | 500, string][] = [
    [400, "a wrong request"],
    [404, "nothing found"],
    [500, "a mistake of ours"],
  ];

  it.each(broken)(
    "costs nothing when the answer is %i",
    async (status, text) => {
      const { app, spend, ada } = start();

      app.post(
        "/answers",
        spend("credits", { cost: 2, for: () => "answer:1" }),
        (context) => context.text(text, status),
      );

      const response = await app.request("/answers", { method: "POST" });

      expect(response.status).toBe(status);
      expect(await response.text()).toBe(text);
      expect(await ada.state()).toMatchObject({ left: 5, held: 0 });
    },
  );

  it("costs something when the answer sends the browser elsewhere", async () => {
    const { app, spend, ada } = start();

    app.post(
      "/moves",
      spend("credits", { cost: 2, for: () => "move:1" }),
      (context) => context.redirect("/films", 303),
    );

    await app.request("/moves", { method: "POST" });

    expect(await ada.left()).toBe(3);
  });

  it("costs nothing when the route throws, whatever the app says about it", async () => {
    const { app, spend, ada } = start();

    app.onError((_, context) => context.json({ sorry: true }, 200));
    app.post(
      "/throws",
      spend("credits", { cost: 2, for: () => "throw:1" }),
      () => {
        throw new Error("boom");
      },
    );

    const response = await app.request("/throws", { method: "POST" });

    expect(await response.json()).toEqual({ sorry: true });
    expect(await ada.state()).toMatchObject({ left: 5, held: 0 });
  });

  it("refuses a request without its key, and takes it for nobody else's", async () => {
    const { app, spend, ada, countRuns } = start();
    const errors: string[] = [];

    app.onError(({ message }, context) => {
      errors.push(message);

      return context.text("broken", 500);
    });
    app.post(
      "/keys",
      spend("credits", {
        cost: 2,
        for: (context) => `export:${context.req.header("idempotency-key")}`,
      }),
      (context) => context.text("ok"),
    );

    const response = await app.request("/keys", { method: "POST" });

    expect(response.status).toBe(500);
    expect(errors.join()).toContain("export:undefined");
    expect(countRuns()).toBe(0);
    expect(await ada.left()).toBe(5);
  });

  it("takes nothing for HEAD, which wants to know and not to have", async () => {
    let runs = 0;

    const { purse, customer } = createTestPurse({
      options: { owners: ["user"], units },
    });

    const { spend } = hono({
      purse,
      owner: () => ({ type: "user", id: "ada" }),
    });

    const app = new Hono().get(
      "/exports/:id",
      spend("credits", { cost: 1, for: () => "export:1" }),
      (context) => {
        runs += 1;

        return context.text("a file");
      },
    );

    const { status } = await app.request("/exports/1", { method: "HEAD" });

    expect(status).toBe(200);
    expect(runs).toBe(0);
    expect(await customer("ada").credits.left()).toBe(5);
    expect(await (await app.request("/exports/1")).text()).toBe("a file");
  });

  it.each(["undefined", "%00", "x".repeat(600)])(
    "says 400 when the request brings a name that is none: %.20s",
    async (id) => {
      const { purse, customer } = createTestPurse({
        options: { owners: ["user"], units },
      });

      const { spend } = hono({
        purse,
        owner: () => ({ type: "user", id: "ada" }),
      });

      const app = new Hono().post(
        "/exports/:id",
        spend("credits", {
          cost: 1,
          for: (context) => `export:${context.req.param("id")}`,
        }),
        (context) => context.text("a file"),
      );

      const { status } = await app.request(`/exports/${id}`, {
        method: "POST",
      });

      expect(status).toBe(400);
      expect(await customer("ada").credits.left()).toBe(5);
    },
  );

  it("lets an app with an `onError` of its own say 400, too", async () => {
    const { purse } = createTestPurse({ options: { owners: ["user"], units } });

    const { spend } = hono({
      purse,
      owner: () => ({ type: "user", id: "ada" }),
    });

    const app = new Hono()
      .onError((error, context) => {
        if (error instanceof HTTPException) {
          return error.getResponse();
        }

        return context.text("broken", 500);
      })
      .post(
        "/exports/:id",
        spend("credits", {
          cost: 1,
          for: (context) => `export:${context.req.param("id")}`,
        }),
        (context) => context.text("a file"),
      );

    const { status } = await app.request("/exports/%20", { method: "POST" });

    expect(status).toBe(400);
  });

  it("does not blame the request for a price that is none", async () => {
    const { purse } = createTestPurse({ options: { owners: ["user"], units } });

    const { spend } = hono({
      purse,
      owner: () => ({ type: "user", id: "ada" }),
    });

    const errors: Error[] = [];

    const app = new Hono()
      .onError((error, context) => {
        errors.push(error);

        return context.text("broken", 500);
      })
      .post(
        "/exports",
        spend("credits", { cost: 0.5, for: () => "export:1" }),
        (context) => context.text("a file"),
      );

    await app.request("/exports", { method: "POST" });

    // An error of Hono would say 400.
    expect(errors).toEqual([
      expect.objectContaining({ code: "INVALID_INPUT" }),
    ]);
  });

  it("holds against everything that attack does", async () => {
    const findings = await attack(async ({ credits, request, work }) => {
      const { spend } = hono({
        purse: { for: () => ({ credits }) },
        owner: () => ({ type: "user", id: "ada" }),
      });

      const app = new Hono().post(
        "/drafts/:id",
        spend("credits", {
          cost: 5,
          for: (context) => `draft:${context.req.param("id")}`,
        }),
        async (context) => {
          await work();

          return context.text("done");
        },
      );

      app.onError((_, context) => context.text("broken", 500));
      await app.request(`/drafts/${request}`, { method: "POST" });
    });

    expect(findings).toEqual([]);
  });
});

describe("routes", () => {
  it("says what is left of everything, and nobody keeps the answer", async () => {
    const { app, post } = start();

    await post("/exports/1");

    const response = await app.request("/purse");

    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      credits: { left: 3, held: 0, grants: [{ units: 5, left: 3 }], holds: [] },
      exports: { left: 0, held: 0, grants: [], holds: [] },
    });
  });

  it("writes every moment in milliseconds", async () => {
    const { ada, ask } = start();

    await ada.give(7, {
      for: "gift:1",
      until: new Date("2027-01-20T00:00:00Z"),
    });
    await ada.hold({ for: "film:1", most: 2, within: "1h" });

    expect(await ask("/purse")).toMatchObject([
      200,
      {
        credits: {
          grants: [
            { for: "gift:1", until: Date.UTC(2027, 0, 20) },
            { until: Date.UTC(2027, 1, 1) },
          ],
          holds: [{ for: "film:1", until: Date.UTC(2027, 0, 10, 13) }],
        },
      },
    ]);
  });

  it("tells what happened page by page, and only one's own", async () => {
    const { ask, post } = start();

    await post("/exports/1");

    const [status, log] = await ask("/purse/credits/log");

    expect(status).toBe(200);
    expect(log).toMatchObject([
      { id: "3", kind: "charge", for: "export:1", units: 2 },
      { id: "2", kind: "hold", for: "export:1", units: 2 },
      { id: "1", kind: "give", units: 5 },
    ]);
    expect(await ask("/purse/credits/log?before=2")).toMatchObject([
      200,
      [{ id: "1" }],
    ]);
    expect(
      await ask("/purse/credits/log", { headers: { "x-user": "bob" } }),
    ).toEqual([200, []]);
  });

  it("has what was used, for a chart", async () => {
    const { ask, post } = start();

    await post("/exports/1");

    const used = [{ day: "2027-01-10", kind: "export", units: 2 }];

    expect(await ask("/purse/credits/used")).toEqual([200, used]);
    expect(await ask("/purse/credits/used?last=1d")).toEqual([200, used]);
  });

  it.each([
    "used?last=soon",
    "used?last=0d",
    "used?last=1000d",
    "log?before=x",
  ])("says that %s means nothing", async (path) => {
    expect(await start().ask(`/purse/credits/${path}`)).toMatchObject([
      400,
      { code: "INVALID_INPUT" },
    ]);
  });

  it.each(["credit", "constructor", "__proto__", "toString"])(
    "has no unit %s",
    async (unit) => {
      expect(await start().ask(`/purse/${unit}/log`)).toEqual([
        404,
        { code: "UNKNOWN_UNIT", unit },
      ]);
    },
  );
});

describe("the client of Hono", () => {
  it("knows which body comes with which status", async () => {
    const { app } = start();

    const client = hc<typeof app>("http://localhost", {
      fetch: async (input: RequestInfo | URL, init?: RequestInit) =>
        app.request(new Request(input, init)),
    });

    const make = (id: string) => client.exports[":id"].$post({ param: { id } });

    await make("1");
    await make("2");

    const refused = await make("3");

    if (refused.status !== 402) {
      throw new Error("Three of them cost more than there is.");
    }

    const { status, missing } = await refused.json();

    expect([status, missing]).toEqual(["short", 1]);

    const { credits } = await (await client.purse.$get()).json();

    expect(credits.left).toBe(1);

    const log = await client.purse[":unit"].log.$get({
      param: { unit: "credits" },
      query: { before: "3" },
    });

    if (!log.ok) {
      throw new Error("There is such a unit.");
    }

    expect((await log.json()).map(({ kind, at }) => [kind, at])).toEqual([
      ["hold", Date.UTC(2027, 0, 10, 12)],
      ["give", Date.UTC(2027, 0, 10, 12)],
    ]);
  });
});
