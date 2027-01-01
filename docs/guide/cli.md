# Command line

```sh
bunx xerobi                 # interactive menu
bun add -g xerobi           # or install it
```

| Command                         | Does                                |
| ------------------------------- | ----------------------------------- |
| `xerobi speed`                  | Run the full test                   |
| `xerobi speed test --save`      | Run it and print a shareable ID     |
| `xerobi speed meta`             | Show your connection and server     |
| `xerobi speed ping -n 10`       | Measure latency                     |
| `xerobi speed download <bytes>` | Time one download                   |
| `xerobi speed upload <bytes>`   | Time one upload                     |
| `xerobi speed health`           | Check the service                   |
| `xerobi speed config`           | Show the test plan                  |
| `xerobi speed turn`             | Get TURN credentials                |
| `xerobi speed analyze <file>`   | Score raw samples (`-` reads stdin) |
| `xerobi speed save <file>`      | Score and store raw samples         |
| `xerobi speed result <id>`      | Show a stored result                |

## Global options

| Option            | Purpose                                  |
| ----------------- | ---------------------------------------- |
| `--json`          | Machine-readable output                  |
| `--api-url <url>` | Another API origin (or `XEROBI_API_URL`) |
| `--timeout <ms>`  | Request timeout                          |

Errors go to stderr with exit code 1.
