# Packed siblings

[Relay](https://github.com/priemskiyyy/relay) and its Dock are not on npm yet, and the proofs run Purse beside both. Until they are released, this folder holds them as `pnpm pack` writes them. Only the workspace uses these files, for its tests and examples: no package ships them.

```sh
node scripts/refresh-siblings.mjs ../relay
```

packs them again from a clean checkout of Relay, and writes below where they came from. Once both are on npm, replace the `file:` entries in the `package.json` of `proofs` and of `examples/studio`, and delete this folder.

## Packed

From Relay as it was on 2026-12-25.

| Package                       | File                             |
| ----------------------------- | -------------------------------- |
| `@priemskiyyy/relay`          | `priemskiyyy-relay.tgz`          |
| `@priemskiyyy/dock`           | `priemskiyyy-dock.tgz`           |
| `@priemskiyyy/relay-postgres` | `priemskiyyy-relay-postgres.tgz` |
