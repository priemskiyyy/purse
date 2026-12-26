# Changelog

Nothing is released yet.

## @priemskiyyy/purse 0.1.0 - unreleased

- `Purse`: `spend` holds units, runs the work and charges what it used. `stream` does the same for an answer piece by piece, and `hold` with `charge` and `release` for work that ends in another process. A name such as `draft:42` makes each of them happen once.
- `give`, `take` and `refund` for purchases, and `allow` with `daily`, `weekly` and `monthly` for what a plan gives. `cap` limits what one member of a team may use.
- `left`, `state`, `log` and `used` for a screen, and `check`, `tidy` and `forget` to look after the books.
- `memory()`, a store for one process.
- `@priemskiyyy/purse/testing`: `createTestPurse` with a clock that you move, `attack` for a route or a job that is sent again or breaks in the middle, `stress` for many customers at once on a real store, and `testPurseStore` with the laws that every store keeps.
- A skill for agents, in `agent/SKILL.md`.

## @priemskiyyy/purse-postgres 0.1.0 - unreleased

- The store in PostgreSQL 15 to 19, for postgres.js, Bun, pg, PGlite, Drizzle and Kysely, and `driver` for any other client.
- `tx`: units are charged in the transaction that saves your row, or not at all.
- `schema`: the four tables, as SQL.

## @priemskiyyy/purse-hono 0.1.0 - unreleased

- `spend` puts a price in front of a route, `refuse` says no in a route that spends by itself, and `routes` tells a screen what is left, what happened and what was used.
- On Cloudflare Workers, `spend` asks the runtime to wait until the units are paid.

## @priemskiyyy/purse-effect 0.1.0 - unreleased

- The same calls for Effect. Work that fails, dies or is interrupted costs nothing.

## @priemskiyyy/purse-cli 0.1.0 - unreleased

- The command `purse`: what somebody has, why it is gone, whether the books are right, and `stress` for a database that is there for tests.
