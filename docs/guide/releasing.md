# Releasing

## First release only

npm cannot set up trusted publishing for a package that does not exist yet.

1. Push `main` to `github.com/xerobi/xerobi-ts` (public, so provenance works).
2. In the repository settings, set **Pages → Source** to **GitHub Actions**.
3. Sign in with `npm login`, then run `bun run publish current --local`. This publishes `0.1.0` from your machine and pushes the `v0.1.0` tag. The workflow sees the version on npm, skips publishing and creates the GitHub release.
4. On npmjs.com open **xerobi → Settings → Trusted publishing** and add GitHub Actions: organization `xerobi`, repository `xerobi-ts`, workflow `publish.yml`. Allow **npm publish**, because new configurations only allow staged publishing by default.
5. Publish a second release **within 2 days**, or the configuration expires.
6. Then set **Publishing access** to require 2FA and disallow tokens.

## Every release

```sh
bun run publish patch --dry-run   # run all checks, change nothing
bun run publish patch             # or minor, major, 1.2.3
bun run publish minor --tag beta  # prerelease under the "beta" npm tag
```

The script requires a clean `main`. It runs lint, type check, build, tests and the docs build, then bumps, commits, tags and pushes. GitHub Actions publishes to npm and creates the GitHub release with the tarball attached. If `main` is protected, your account must be allowed to push to it.
