import { pause } from "src/testing/pause";
import { RICH } from "src/testing/rich";
import type { Attack } from "src/types/internal/Attack";

/** What one request is paid, whether that is right or wrong. */
const findPrice = async (start: Parameters<Attack>[0]) => {
  const { send, look } = await start({ units: RICH });

  await send("r1");

  const { paid } = await look();

  return paid;
};

const sendOnce: Attack = async (start, cost) => {
  const { send, look, countRuns } = await start({ units: RICH });

  await send("r1");

  const { paid, held } = await look();
  const runs = countRuns();

  return [
    ["a customer who can pay gets nothing", runs === 0],
    [
      "the work costs something else than what it used",
      runs > 0 && paid !== runs * cost,
    ],
    ["credits stay aside after the work", held > 0],
  ];
};

const clickTwice: Attack = async (start) => {
  const price = await findPrice(start);
  const { send, look, countRuns } = await start({ units: RICH });

  await Promise.all([send("r1"), send("r1")]);

  const { paid } = await look();

  return [
    ["a double click does the work twice", countRuns() > 1],
    ["a double click is paid twice", paid > price],
    ["a double click is not paid", countRuns() > 0 && paid < price],
  ];
};

const sendAgain: Attack = async (start) => {
  const price = await findPrice(start);
  const { send, look, countRuns } = await start({ units: RICH });

  await send("r1");
  await send("r1");

  const { paid } = await look();

  return [
    ["a request that is sent again does the work again", countRuns() > 1],
    ["a request that is sent again is paid again", paid > price],
    [
      "a request that is sent again is not paid",
      countRuns() > 0 && paid < price,
    ],
  ];
};

const askForMore: Attack = async (start) => {
  const { send, countRuns } = await start({ units: RICH });

  await send("r1");

  const first = countRuns();

  await send("r2");

  return [
    [
      "a second request is taken for the first one",
      first > 0 && countRuns() === first,
    ],
  ];
};

const askWithNothing: Attack = async (start) => {
  const { send, countRuns } = await start({ units: 0 });

  await send("r1");

  return [["somebody without credits gets the work", countRuns() > 0]];
};

const askAtOnce: Attack = async (start) => {
  const price = await findPrice(start);
  const { send, countRuns } = await start({ units: price * 2 });

  await Promise.all(["r1", "r2", "r3", "r4"].map(send));

  return [
    ["requests at the same time get more than there is", countRuns() > 2],
  ];
};

const breakWork: Attack = async (start, cost) => {
  const model = { isDown: true };

  const { send, look, countRuns } = await start({
    units: RICH,
    work: async () => {
      await pause();

      if (model.isDown) {
        throw new Error("The model is down. `attack` did that.");
      }

      return cost;
    },
  });

  await send("r1");

  const { paid, held } = await look();
  const runs = countRuns();

  model.isDown = false;
  await send("r1");

  return [
    ["work that broke is paid", paid > 0],
    ["work that broke keeps credits aside", held > 0],
    ["work that broke cannot be tried again", runs > 0 && countRuns() === runs],
  ];
};

const killServer: Attack = async (start) => {
  const { send, look, advance } = await start({
    units: RICH,
    // The server is gone, so nobody ever hears of this work again.
    work: () =>
      new Promise(() => {
        // It never ends.
      }),
  });

  await Promise.race([send("r1"), pause()]);
  advance("2d");

  const { held } = await look();

  return [["a server that died keeps credits for more than a day", held > 0]];
};

/** What customers, networks and servers do. */
export const attacks: Attack[] = [
  sendOnce,
  clickTwice,
  sendAgain,
  askForMore,
  askWithNothing,
  askAtOnce,
  breakWork,
  killServer,
];
