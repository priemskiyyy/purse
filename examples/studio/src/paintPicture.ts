import type { Balance, Owner } from "@priemskiyyy/purse";
import { effect } from "@priemskiyyy/purse-effect";
import { Effect } from "effect";
import { CurrentUser } from "src/CurrentUser";
import { Painter } from "src/Painter";

/** All that this needs of a purse. So `attack` can bring its own. */
type Books = {
  for: (owner: Owner<"user">) => { credits: Balance };
  options: { units: { credits: object } };
};

export const createPaintPicture = (books: Books) => {
  const { credits } = effect({
    purse: books,
    owner: Effect.map(CurrentUser, ({ id }) => ({ type: "user", id })),
  });

  return Effect.fn("paintPicture")(function* (id: string, prompt: string) {
    const { paint } = yield* Painter;

    const { value } = yield* credits.spend(
      { for: `picture:${id}`, most: 20 },
      paint(prompt),
    );

    return value;
  });
};
