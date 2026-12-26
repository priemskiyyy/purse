import { assertSame } from "src/testing/assertSame";
import { assertThrows } from "src/testing/assertThrows";
import type { Cost } from "src/types/Cost";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { Opened } from "src/types/Opened";

/** Three words for two units each. `breaks` is where the model goes down. */
const write = (breaks: "never" | "first" | "later" = "never") =>
  async function* ({ add }: Cost) {
    if (breaks === "first") {
      throw new Error("the model is down");
    }

    for (const word of ["a", "b", "c"]) {
      add(2);
      yield word;

      if (breaks === "later") {
        throw new Error("the model is down");
      }
    }
  };

const open = async (
  asked: Promise<Opened<string> | { status: "short" | "running" | "already" }>,
) => {
  const answer = await asked;

  if (answer.status !== "open") {
    throw new Error(`Expected a stream, and got ${answer.status}`);
  }

  return answer;
};

const read = async ({ value }: Opened<string>, most = Infinity) => {
  let text = "";

  for await (const word of value) {
    text += word;

    if (text.length >= most) {
      break;
    }
  }

  return text;
};

export const registerStreamLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "a stream is paid at its end",
    async ({ credits }) => {
      const chat = await open(
        credits.stream({ for: "chat:1", most: 50 }, write()),
      );

      assertSame(await read(chat), "abc");
      assertSame(await chat.done, {
        status: "charged",
        used: 6,
        lost: 0,
        left: 94,
        warning: null,
      });
    },
    { units: 100 },
  );

  law(
    "whoever leaves in the middle pays for what was made",
    async ({ credits }) => {
      await read(
        await open(credits.stream({ for: "chat:1", most: 50 }, write())),
        1,
      );

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 98, held: 0 });
    },
    { units: 100 },
  );

  law(
    "a stream that breaks later costs what was made until then",
    async ({ credits }) => {
      const chat = await open(
        credits.stream({ for: "chat:1", most: 50 }, write("later")),
      );

      await assertThrows(() => read(chat), "the model is down");
      assertSame(await credits.left(), 98);
    },
    { units: 100 },
  );

  law(
    "a stream that breaks first costs nothing, and may run again",
    async ({ credits }) => {
      const chat = await open(
        credits.stream({ for: "chat:1", most: 50 }, write("first")),
      );

      await assertThrows(() => read(chat), "the model is down");

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 100, held: 0 });

      const again = await open(
        credits.stream({ for: "chat:1", most: 50 }, write()),
      );

      assertSame(await read(again), "abc");
    },
    { units: 100 },
  );

  law(
    "a stream that is closed before it is read costs nothing, and lets go",
    async ({ credits }) => {
      const chat = await open(
        credits.stream({ for: "chat:1", most: 50 }, write()),
      );

      await chat.value.return();

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 100, held: 0 });
      assertSame(await chat.done, {
        status: "charged",
        used: 0,
        lost: 0,
        left: 100,
        warning: null,
      });
    },
    { units: 100 },
  );

  law(
    "a stream that was closed cannot be read any more, also while it lets go",
    async ({ credits }) => {
      const chat = await open(
        credits.stream({ for: "chat:1", most: 50 }, write()),
      );

      const closing = chat.value.return();

      assertSame(await read(chat), "");
      await closing;

      const other = await open(
        credits.stream({ for: "chat:2", most: 50 }, write()),
      );

      const failing = other.value.throw(new Error("the page is gone"));

      assertSame(await read(other), "");
      await assertThrows(() => failing, "the page is gone");
      assertSame(await credits.left(), 100);
    },
    { units: 100 },
  );

  law(
    "a stream that nobody reads gives its units back by itself",
    async ({ credits, advance }) => {
      await credits.stream({ for: "chat:1", most: 50, within: "5m" }, write());
      assertSame(await credits.left(), 50);

      await advance("5m");
      assertSame(await credits.left(), 100);
    },
    { units: 100 },
  );
};
