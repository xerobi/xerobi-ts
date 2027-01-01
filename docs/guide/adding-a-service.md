# Adding a service

Each service is a private workspace package that is bundled into `xerobi`. For a service called `sms`:

1. Create `packages/sms` with a `package.json` like `packages/speed`, depending on `@xerobi/core`.
2. Write standalone functions that call `request` or `requestJson`. Avoid classes and top-level side effects.
3. Add `@xerobi/sms` to the `devDependencies` of `packages/xerobi`, then create `packages/xerobi/src/sms.ts` re-exporting it.
4. Register `src/sms.ts` in `tsdown.config.ts` and `./sms` in the `exports` of `packages/xerobi/package.json`.
5. Add `export * as sms from 'xerobi/sms'` to the master index, and a `paths` entry in `tsconfig.json`.
6. Add the commands in `packages/cli`, the tests, and a docs page.
