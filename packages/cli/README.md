# @priemskiyyy/purse-cli

The purse command: what somebody has, why it is gone, and whether the books are right. It belongs to [Purse](https://github.com/priemskiyyy/purse).

It asks with the client of your app. Write a `purse.config.ts` beside your package.json:

<!-- examples/studio/purse.config.ts -->

```ts
import { config } from "@priemskiyyy/purse-cli";
import { purse } from "src/purse";
import { sql } from "src/sql";

export default config({ purse, close: () => sql.end() });
```

| Command                                                        | What                                                                                                                                                       |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `purse show user:ada`                                          | what somebody has, holds and used                                                                                                                          |
| `purse log user:ada credits`                                   | everything that happened, the newest first. `--limit`, and `--before <id>` to read on                                                                      |
| `purse log user:ada credits --for draft:42`                    | the story of one name                                                                                                                                      |
| `purse check`                                                  | counts every account again                                                                                                                                 |
| `purse give user:ada credits 100 --for support:42 --until 30d` | a present, once. `--until 2027-06-01` is when that day begins in UTC, and without `--until` it never ends                                                  |
| `purse take user:ada credits --for purchase:1`                 | a purchase was paid back                                                                                                                                   |
| `purse refund user:ada credits --for draft:42`                 | work was paid, and was no good                                                                                                                             |
| `purse tidy 90d`                                               | forgets closed work that is older. The log stays                                                                                                           |
| `purse stress user credits --yes`                              | asks your database as many customers would, and says how fast it is and whether the books are right. `--times`, `--at-once` and `--customers` say how hard |

`--json` says the same for a program, and `--config <file>` takes another file. `--env .env` reads what your app wants from its environment.

It ends with **0** when all is fine, with **1** when there is something to look at (an account is wrong, or nothing has that name), and with **2** when it could not run. So `purse check` in a cron job can tell wrong books from a database that is down.

`purse stress` makes up its customers and forgets them at the end. It still is as much work for the database as real ones, so it wants to hear `--yes`, and a database that is there for tests.

Typing the same command twice does no harm. What gives, takes and pays back needs a name, and a name counts once.

**Not released yet.**

## License

MIT
