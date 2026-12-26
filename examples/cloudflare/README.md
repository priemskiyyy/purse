# Cloudflare Workers

A chat for credits on Cloudflare, for [the docs](../../docs/cloudflare.md). The test bundles it and runs it in `workerd`, the program that Cloudflare runs Workers in, on a real PostgreSQL. A visitor closes the page there after two words, and pays for what was written until then.

`pnpm build && pnpm test:unit examples/cloudflare` runs it.
