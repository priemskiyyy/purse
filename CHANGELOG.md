# Changelog

## @priemskiyyy/purse 0.1.1 - 2026-12-30

- `until` of `give`, and `until` and `since` of a plan, take milliseconds as well as a `Date`, such as `until: Date.now() + 3_600_000`. A number below 1,000,000,000,000, which is September 9, 2001, is refused, because it is seconds, as Stripe gives them, or a duration, and what somebody bought would be over at once. `give` and a plan that is a function say `INVALID_INPUT`, and a plan that is written into the options says `INVALID_CONFIGURATION` when the app starts. A `Date` may be as old as before.

## @priemskiyyy/purse-hono 0.2.0 - 2026-12-30

- **Breaking:** a refusal says the same `status` as `spend` in your own code, where it had a `code` of its own. `NOT_ENOUGH` is `short`, `CAP_REACHED` is `over`, `ALREADY_RUNNING` is `running` and `ALREADY_DONE` is `already`. The rest of the body and the 402 and 409 stay. To change over, write `refusal.status === "short"` for `refusal.code === "NOT_ENOUGH"`. A screen that is open during the deploy still looks for `code`, so let it take a 402 or 409 that it does not know for a no.
- **Breaking:** moments are milliseconds and no longer ISO texts: `until` of a refusal, `until` in `GET /`, and `at` in `GET /credits/log`. `new Date(at)` works with both. `day` in `GET /credits/used` stays a day such as `"2027-01-10"`.

## @priemskiyyy/purse-cli 0.1.1 - 2026-12-30

- `--until` takes every duration that Purse does, such as `1.5h` or `90s`, and not only whole minutes, hours and days.

## @priemskiyyy/purse 0.1.0 - 2026-12-28

- `Purse`: `spend` holds units, runs the work and charges what it used. `stream` does the same for an answer piece by piece, and `hold` with `charge` and `release` for work that ends in another process. A name such as `draft:42` makes each of them happen once.
- `give`, `take` and `refund` for purchases, and `allow` with `daily`, `weekly` and `monthly` for what a plan gives. `cap` limits what one member of a team may use.
- `left`, `state`, `log` and `used` for a screen, and `check`, `tidy` and `forget` to look after the books.
- `memory()`, a store for one process.
- `@priemskiyyy/purse/testing`: `createTestPurse` with a clock that you move, `attack` for a route or a job that is sent again or breaks in the middle, `stress` for many customers at once on a real store, and `testPurseStore` with the laws that every store keeps.
- A skill for agents, in `agent/SKILL.md`.

## @priemskiyyy/purse-postgres 0.1.0 - 2026-12-28

- The store in PostgreSQL 15 to 19, for postgres.js, Bun, pg, PGlite, Drizzle and Kysely, and `driver` for any other client.
- `tx`: units are charged in the transaction that saves your row, or not at all.
- `schema`: the four tables, as SQL.

## @priemskiyyy/purse-hono 0.1.0 - 2026-12-28

- `spend` puts a price in front of a route, `refuse` says no in a route that spends by itself, and `routes` tells a screen what is left, what happened and what was used.
- On Cloudflare Workers, `spend` asks the runtime to wait until the units are paid.

## @priemskiyyy/purse-effect 0.1.0 - 2026-12-28

- The same calls for Effect. Work that fails, dies or is interrupted costs nothing.

## @priemskiyyy/purse-cli 0.1.0 - 2026-12-28

- The command `purse`: what somebody has, why it is gone, whether the books are right, and `stress` for a database that is there for tests.
