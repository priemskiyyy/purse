# Changelog

## @priemskiyyy/purse - Unreleased

- `until` of `give`, and `until` and `since` of a plan, take milliseconds as well as a `Date`, such as `until: Date.now() + 3_600_000`. A number of ten digits is refused with `INVALID_INPUT`, because it is seconds, as Stripe gives them, and a purchase would be over at once. Multiply it by 1000. Every other old date is taken, and a `Date` always was.

## @priemskiyyy/purse-hono - Unreleased

- **Breaking:** a refusal says the same `status` as `spend` in your own code, where it had a `code` of its own. `NOT_ENOUGH` is `short`, `CAP_REACHED` is `over`, `ALREADY_RUNNING` is `running` and `ALREADY_DONE` is `already`. The rest of the body and the 402 and 409 stay. To change over, write `refusal.status === "short"` for `refusal.code === "NOT_ENOUGH"`. A screen that is open during the deploy still looks for `code`, so let it take a 402 or 409 that it does not know for a no.
- **Breaking:** moments are milliseconds and no longer ISO texts: `until` of a refusal, `until` in `GET /`, and `at` in `GET /credits/log`. `new Date(at)` works with both. `day` in `GET /credits/used` stays a day such as `"2027-01-10"`.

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
