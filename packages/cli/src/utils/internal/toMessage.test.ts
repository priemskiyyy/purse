import { toMessage } from "src/utils/internal/toMessage";
import { expect, test } from "vitest";

test("a host that does not answer has no message, and its code says what happened", () => {
  const refused = Object.assign(new Error(""), { code: "ECONNREFUSED" });

  expect(toMessage(refused)).toBe("ECONNREFUSED");
  expect(toMessage(new Error("Failed query", { cause: refused }))).toBe(
    "Failed query: ECONNREFUSED",
  );
});

test("an error that says nothing at all has its name", () => {
  expect(toMessage(new TypeError(""))).toBe("TypeError");
  expect(toMessage("a text")).toBe("a text");
});

test("a long reason is cut, and one of 200 characters is not", () => {
  const cause = new Error("the end");
  const long = "x".repeat(200);

  expect(toMessage(new Error(long, { cause }))).toBe(`${long}: the end`);
  expect(toMessage(new Error(`${long}x`, { cause }))).toBe(
    `${long}...: the end`,
  );
});
