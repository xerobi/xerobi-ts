# xerobi-ts

Monorepo for [`xerobi`](https://www.npmjs.com/package/xerobi), the TypeScript SDK and CLI for the Xerobi ecosystem.

[Documentation](https://xerobi.github.io/xerobi-ts/) · [Releasing](docs/guide/releasing.md) · [Adding a service](docs/guide/adding-a-service.md)

| Package           | Role                          |
| ----------------- | ----------------------------- |
| `packages/xerobi` | The published package         |
| `packages/core`   | Transport, options and errors |
| `packages/speed`  | Speed Test service            |
| `packages/cli`    | Command line                  |
| `packages/skill`  | Agent skill                   |

```sh
bun install
bun run build
bun run test
bun run docs:dev
bun run publish patch --dry-run
```

MIT License
