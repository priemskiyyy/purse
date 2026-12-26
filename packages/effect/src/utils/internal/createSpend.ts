import type { Balance } from "@priemskiyyy/purse";
import { Effect, Exit } from "effect";
import type { LooseSpend } from "src/types/internal/LooseSpend";
import { createReason } from "src/utils/internal/createReason";
import { loosenSpend } from "src/utils/internal/loosenSpend";
import { startSpend } from "src/utils/internal/startSpend";

/** The work can be interrupted, and so can `owner`. What holds, charges and gives back runs to its end, or nobody would know what was paid. */
export const createSpend =
  <OwnerError, OwnerNeeds>({
    unit,
    balance,
  }: {
    unit: string;
    balance: Effect.Effect<Balance, OwnerError, OwnerNeeds>;
  }) =>
  <Value, Error, Needs>(
    options: Parameters<LooseSpend>[0],
    work: Effect.Effect<Value, Error, Needs>,
  ) =>
    Effect.uninterruptibleMask((restore) =>
      Effect.gen(function* () {
        const spend = loosenSpend(yield* restore(balance));

        const { begun, succeed, fail } = startSpend(spend, options);
        const start = yield* Effect.promise(() => begun);

        if (start.status === "done") {
          return yield* Effect.die("Work that nobody ran cannot be done.");
        }

        if (start.status !== "started") {
          return yield* createReason(unit, start);
        }

        const exit = yield* Effect.exit(restore(work));

        if (Exit.isFailure(exit)) {
          yield* Effect.promise(fail);

          return yield* exit;
        }

        const answer = yield* Effect.promise(() => succeed(exit.value));

        if (answer.status !== "done") {
          return yield* createReason(unit, answer);
        }

        return answer;
      }),
    );
