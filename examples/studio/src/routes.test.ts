import { attack, createTestPurse } from "@priemskiyyy/purse/testing";
import { hono } from "@priemskiyyy/purse-hono";
import { Hono } from "hono";
import { units } from "src/units";
import { expect, test } from "vitest";

test("an export costs one, whatever customers, networks and servers do", async () => {
  const findings = await attack(
    async ({ credits, request, work }) => {
      const { spend } = hono({
        // The books of the attack, for the unit that the route takes.
        purse: { for: () => ({ exports: credits }) },
        owner: () => ({ type: "user", id: "ada" }),
      });

      const app = new Hono().post(
        "/exports/:id",
        spend("exports", {
          cost: 1,
          for: (context) => `export:${context.req.param("id")}`,
        }),
        async (context) => context.json({ used: await work() }),
      );

      await app.request(`/exports/${request}`, { method: "POST" });
    },
    { cost: 1 },
  );

  expect(findings).toEqual([]);
});

test("the plan gives three a day", async () => {
  const { customer, advance } = createTestPurse({
    options: { owners: ["user"], units },
  });

  const { exports } = customer("ada");

  const make = (id: string) =>
    exports.spend({ for: `export:${id}`, cost: 1 }, async () => "a file");

  await make("1");
  await make("2");

  // Every charge that gets to 0 says it, and `low` only where the unit has one.
  expect(await make("3")).toMatchObject({ status: "done", warning: "empty" });
  expect(await make("4")).toMatchObject({ status: "short", missing: 1 });

  advance("1d");
  expect(await exports.left()).toBe(3);
});
