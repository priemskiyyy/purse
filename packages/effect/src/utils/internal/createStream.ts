import type { Balance, Cost, Work } from "@priemskiyyy/purse";
import { Effect, Stream } from "effect";
import { createCounter } from "src/utils/internal/createCounter";
import { createReason } from "src/utils/internal/createReason";
import { loosenSpend } from "src/utils/internal/loosenSpend";
import { startSpend } from "src/utils/internal/startSpend";

/** The scope of the stream closes when it ends, when it fails, and when nobody wants the rest. That is when it is paid. */
export const createStream =
  <OwnerError, OwnerNeeds>({
    unit,
    balance,
  }: {
    unit: string;
    balance: Effect.Effect<Balance, OwnerError, OwnerNeeds>;
  }) =>
  <Value, Error, Needs>(
    options: Work & { most: number },
    work: (cost: Cost) => Stream.Stream<Value, Error, Needs>,
  ) =>
    Stream.unwrap(
      Effect.gen(function* () {
        const spend = loosenSpend(yield* balance);
        const { add, read } = createCounter();

        const open = Effect.promise(async () => {
          const { begun, succeed, fail } = startSpend(spend, options);
          const start = await begun;

          return { start, succeed, fail };
        });

        const { start } = yield* Effect.acquireRelease(
          open,
          ({ start: { status }, succeed, fail }) => {
            if (status !== "started") {
              return Effect.void;
            }

            const used = read();

            if (used === 0) {
              return Effect.promise(fail);
            }

            return Effect.promise(() => succeed({ used, value: null }));
          },
        );

        if (start.status === "done") {
          return yield* Effect.die("Work that nobody ran cannot be done.");
        }

        if (start.status !== "started") {
          return yield* createReason(unit, start);
        }

        return work({ add });
      }),
    );
