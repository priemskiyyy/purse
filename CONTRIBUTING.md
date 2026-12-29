# Contributing

Use a Node version of `engines` in `package.json` and the pnpm version named there. Run `pnpm install --frozen-lockfile`, then `pnpm check` before you hand in a change, and read its output. The tests start a PostgreSQL of their own and throw it away, so one has to be installed, or named by `PURSE_POSTGRES_BIN` or `DATABASE_URL`.

## Layout

- `packages/core`: `Purse` and the memory store. It imports nothing. `src/rules/` decides, with pure functions from an account and a time to an account, lines of the log and an answer. `src/types/` has the public types, `src/types/internal/` the ones that no user sees, `src/utils/` the functions, `src/testing/` what `@priemskiyyy/purse/testing` ships.
- `packages/core/src/testing/suites/`: the laws that every store keeps. A new store passes them before anything else is said about it.
- `packages/postgres`: the store in PostgreSQL, and a driver for each client. It asks and writes, and decides nothing.
- `packages/hono`, `packages/effect`: `spend` of the core in front of a route, and as an effect.
- `packages/cli`: the command `purse`. It asks with the client of the app.
- `proofs/src/rules`: a second version of the rules that thinks of coins, and a proof that both always say the same.
- `proofs/src/crashes`: a server that stops at any point between `hold`, the work and `charge`, in every order. `proofs/src/postgres/crashes.test.ts` tells the same stories to PostgreSQL.
- `proofs/src/postgres`, `proofs/src/siblings`: processes that are killed, a year of history, and Relay and Dock beside it.
- `examples/studio`: an app that uses all of it. `examples/guide` has the samples that it does not need.
- `examples/cloudflare`: a chat on Cloudflare Workers. Its test runs in `workerd`, over what is built, so run `pnpm build` first.
- `examples/playground`: four servers behind a page, with `pnpm playground`. Its test runs what is built, so run `pnpm build` first.
- `docs/`, the READMEs and the skill for agents: every sample stands word for word in a file of `examples` that a test runs.
- `vendor/`: Relay and Dock, packed from their main branch, because they are not on npm. `node scripts/refresh-siblings.mjs <checkout>` packs them again.
- `*.contracts.ts`: mistakes that must not compile. They never run.

## Checks

| Command                              | What it proves                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------- |
| `pnpm lint:typescript`               | types on TypeScript 6 and 7, also without `exactOptionalPropertyTypes`                      |
| `pnpm lint:eslint`, `pnpm test:lint` | the style, and that each rule still notices what it is there for                            |
| `pnpm test:unit`                     | behaviour, the proof and the crash model                                                    |
| `pnpm test:contracts`                | each mistake is refused for the reason on record. `--update` writes the messages down again |
| `pnpm test:any`                      | nothing that TypeScript inferred is `any`                                                   |
| `pnpm test:docs`                     | every sample of the docs stands in a file that a test runs, and no link is dead             |
| `pnpm test:package`                  | the packed packages install, compile and run in an empty app                                |
| `pnpm lint:words`                    | no em dashes, no emojis, no generated-by lines                                              |

These take longer or need more, so they are not part of `pnpm check`:

| Command             | What it proves                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm test:bugs`    | each bug that somebody plants is noticed by a test that fails. A word chooses some of them       |
| `pnpm test:bun`     | the laws with the client of Bun                                                                  |
| `pnpm test:bouncer` | the laws behind a PgBouncer that gives each transaction another connection. It needs `pgbouncer` |
| `pnpm test:load`    | how many requests a second it is on this machine, and that the books are right after them        |

## Code

ESLint enforces what it can. The rest:

- **A new rule** goes into `src/rules`, and into the model in its own way. Do not copy it over. The proof is only worth something while the two are different.
- **Errors**: misuse throws a `PurseError` with a `code`. Too few credits are an answer.
- **Unions** are closed with `assertUnreachable`, or with a table that `satisfies` a type with every variant.
- **Times** are milliseconds inside, and texts like `"10m"` where somebody writes them. A moment comes in as a `Date` or as milliseconds, and `toTime` refuses numbers that are seconds or a duration. The clock is always the one of the store.
- **Comments** say why. Public exports have a JSDoc with an example.
- **Prose**: short sentences, no em dashes, no emojis, no generated-by footers or attribution trailers, also in commit messages.

A new test is watched failing once. When the code came first, break it on purpose and see the test go red. Then add that break to `scripts/bugs.mjs`.
