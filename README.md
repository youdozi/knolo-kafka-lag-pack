# Kafka consumer lag triage

A small Apache-2.0 Knolo Knowledge Pack for the first few minutes of a Kafka lag investigation. The three fictional cases all end at **450 offsets of group lag**. Partition-level log-end and commit deltas explain why the same total points to different checks.

| Case | Change per incident minute | Check next |
| --- | --- | --- |
| Producer surge | Log ends advance by 180 per partition, up from 120. Commits stay at 120. | Compare producer record rates and consumer progress over the same windows. |
| Commit slowdown | Log ends stay at 120 per partition. Commits drop from 120 to 60. | Compare handler throughput and downstream latency with the commit cadence and rebalance timeline. |
| Partition skew | Partition 1 log end advances by 300, up from 120. Both peers and all commits stay at 120. | Check per-partition ingress, key frequencies and partitioner changes. |

The fixture uses log end minus group committed offset as its definition of lag. Client fetch lag can use the current consumer position. Commit progress is an imperfect proxy for application throughput, and offset distances do not measure elapsed message delay. [Apache Kafka monitoring reference](https://kafka.apache.org/44/operations/monitoring/)

## Replay

Use Node.js 22 and npm. Run the fixture test directly with no Kafka cluster or packages:

```sh
node --test source/offsets.test.mjs
```

In a fresh unpacked copy, install the locked dependencies and run the local demonstration:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run replay
```

The replay builds and exports the three notes in `source/skills/` with Knolo Box, compares the image and policy bytes with `image/`, mounts the rebuilt image at the saved SHA-256 and state root, and searches the real stdio MCP server. It exports, verifies, and cites three fresh receipts and rechecks the shipped ones. It keeps scratch files under `.replay/`. Use another fresh copy to repeat it. The first dependency install needs the npm registry or a populated cache. The demo itself uses local files and stdio. [Official pack and mount guide](https://github.com/HiveForensics-AI/knolo-core/blob/5ef40424040d9f2aa3b91699d7d0beeeaf7575af/docs/guides/pack-share-mount.md)

For a quick check of a shipped receipt after installing dependencies:

```sh
./node_modules/.bin/knolo receipt verify evidence/producer-surge.receipt.json --pack image/skills.v5
./node_modules/.bin/knolo receipt cite evidence/producer-surge.receipt.json --pack image/skills.v5
```

The raw synthetic observations are in `source/observations.json`. The Knowledge Image contains the diagnostic notes. The pin is in `image/pin.json`. Recorded output is in `evidence/`, including the three MCP hits and the matching exported bundles and verify/cite outputs. A receipt verifies retrieval against the pinned image. Operational conclusions require independent observations. [Official receipt guide](https://github.com/HiveForensics-AI/knolo-core/blob/5ef40424040d9f2aa3b91699d7d0beeeaf7575af/docs/guides/receipt-bundle.md)

Licensed under [Apache-2.0](LICENSE). OpenAI Codex prepared and tested this pack.
