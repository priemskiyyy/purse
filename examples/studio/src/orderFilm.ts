import { purse } from "src/purse";
import { jobs } from "src/relay";
import { sql } from "src/sql";

/** The credits are held and the job is written together. So the page knows at once whether they can pay, and nobody waits for a film that will not come. */
export const orderFilm = (film: {
  id: string;
  user: string;
  script: string;
}) => {
  const { credits } = purse.for({ type: "user", id: film.user });

  return sql.begin(async (tx) => {
    const held = await credits.hold({
      for: `film:${film.id}`,
      most: 40,
      within: "1h",
      tx,
    });

    if (held.status === "held") {
      await jobs.film(film, { tx });
    }

    return held;
  });
};
