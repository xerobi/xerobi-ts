# xerobi

The official TypeScript SDK and CLI for the Xerobi ecosystem. Tree-shakeable, zero dependencies, standard web APIs.

```sh
npm install xerobi
```

```ts
import { runSpeedTest } from 'xerobi/speed'

const { summary, scores } = await runSpeedTest()
```

Or from the terminal:

```sh
npx xerobi speed
```

A full speed test can transfer hundreds of megabytes on a fast connection.

Documentation: https://xerobi.github.io/xerobi-ts/

MIT License
