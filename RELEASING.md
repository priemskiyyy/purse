# Releasing

A push publishes nothing. A release on GitHub does, one package at a time. Its tag is the name of the package without `@priemskiyyy/`, and the version: `purse-postgres-v0.1.0`.

## Each time

1. Write the new version into the `package.json` of the package, and what changed into `CHANGELOG.md`, under `## @priemskiyyy/purse-postgres 0.1.0 - 2027-01-31`.
2. Run `pnpm check`, `pnpm test:load`, `pnpm test:bun`, `pnpm test:oldest`, `pnpm test:next` and `pnpm test:bugs`.
3. Merge that into `main`.
4. Make the release on GitHub, with that tag. A version such as `0.2.0-beta.1` is a pre-release there, and gets the tag `next` on npm.
5. Say yes to the job `publish`, which waits in the environment `npm`.

The workflow looks at the tag, the version and the changelog, runs all checks, and publishes the file that was tested.

`@priemskiyyy/purse` goes first, then `purse-postgres`, then `purse-hono`, `purse-effect` and `purse-cli`. Each of them asks for the ones before it, so nobody could install it earlier.

A version that is on npm is never used again. A mistake gets a new one.

As long as the versions begin with `0.`, a new middle number of one package needs a release of all that ask for it. `purse-postgres` asks for `^0.1.0` of `purse`, and `0.2.0` does not fit that.

## The first time

**First make the repository public.** From a private one, npm refuses the proof of where a package was built, and GitHub asks nobody before it publishes. The workflow stops there.

Write `0.1.0` into the `package.json` of each package, and the day into its heading in `CHANGELOG.md`. Take out everywhere that nothing is released yet: the line in `README.md` and in the README of each package, and the one in `CHANGELOG.md`. In `docs/getting-started.md` the command stands instead of "It is not on npm yet":

```sh
npm install @priemskiyyy/purse @priemskiyyy/purse-postgres
```

Then create the environment `npm` on GitHub, with yourself as the one who has to say yes. Without that, a release is published as soon as its checks pass.

npm lets a workflow publish only a package that is there already. So somebody publishes the first version of each package by hand, with npm 11.15 or newer:

```sh
npm login
pnpm test:package
npm publish .artifacts/priemskiyyy-purse-0.1.0.tgz --access public
npm trust github @priemskiyyy/purse --file publish.yml --repository priemskiyyy/purse --environment npm --allow-publish
```

`pnpm test:package` refuses a version that the changelog does not know, and a README that still says "not released yet".

These versions get no release on GitHub, because the workflow would try to publish them again.
