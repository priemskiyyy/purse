import type { StudioWork } from "src/relay";
import type { Services } from "src/services";

export const film =
  ({ balanceOf, camera, db }: Services): StudioWork["film"] =>
  async ({ id, user, script }, { finish, fail }) => {
    const { credits } = balanceOf(user);

    // A job that is tried again gets the same hold, with a new time.
    const held = await credits.hold({ for: `film:${id}`, most: 40 });

    if (held.status !== "held") {
      return fail(`the credits said ${held.status}`);
    }

    const { url, credits: used } = await camera.render(script, { key: id });

    // Saved, paid and done together, or none of it.
    await finish(async (tx) => {
      await db.saveFilm(tx, id, url);
      await credits.charge({ for: `film:${id}`, used, tx });
    });
  };
