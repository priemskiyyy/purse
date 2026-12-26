# The studio

A small app that writes drafts and renders films for credits, and sells more of them. Most samples of [the docs](../../docs) are from here.

| File                                                                   | What                                                                          |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [`purse.ts`](src/purse.ts), [`units.ts`](src/units.ts)                 | what is counted, and what everybody gets for nothing                          |
| [`writeDraft.ts`](src/writeDraft.ts), [`openChat.ts`](src/openChat.ts) | work with a price that is known afterwards, and an answer word by word        |
| [`orderFilm.ts`](src/orderFilm.ts), [`film.work.ts`](src/film.work.ts) | the credits are held with the order, and paid by the job                      |
| [`webhooks.work.ts`](src/webhooks.work.ts)                             | a purchase, and one that was paid back                                        |
| [`server.ts`](src/server.ts)                                           | the routes, with a price in front of one, and the balance for a screen        |
| [`paintPicture.ts`](src/paintPicture.ts)                               | the same for Effect                                                           |
| [`purse.config.ts`](purse.config.ts)                                   | for the command `purse`                                                       |
| [`work.test.ts`](src/work.test.ts)                                     | up to two things go wrong at any step of a job, and a film is still paid once |
| [`server.test.ts`](src/server.test.ts)                                 | the server, a worker and signed webhooks on a real PostgreSQL                 |

`pnpm test:unit examples/studio` runs it.
