import { World } from "src/rules/World";
import type { Command } from "src/rules/World";
import { createPick } from "src/testing/createPick";

const live = (path: Command[]) => {
  const world = new World();

  for (const [index, command] of path.entries()) {
    try {
      world.run(command);
    } catch (error) {
      const told = path.slice(0, index + 1).map(({ name }) => name);

      throw new Error(`After ${told.join(", ")}`, { cause: error });
    }
  }
};

/** Runs every order of these commands up to a depth, and then long random lives. It throws at the first difference. */
export const prove = (
  commands: Command[],
  {
    depth,
    lives,
    seed = 20_261_224,
  }: { depth: number; lives: number; seed?: number },
) => {
  const pick = createPick(seed);
  let orders = 0;

  const walk = (path: Command[]) => {
    if (path.length === depth) {
      live(path);
      orders += 1;

      return;
    }

    for (const command of commands) {
      walk([...path, command]);
    }
  };

  walk([]);

  for (let one = 0; one < lives; one += 1) {
    const length = 8 + pick(30);

    live(
      Array.from({ length }, () => commands[pick(commands.length)]).filter(
        (command) => command !== undefined,
      ),
    );
  }

  return { orders, lives };
};
