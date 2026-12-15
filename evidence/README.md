# Verification record

Executed on 2026-12-15 on macOS arm64, with Node 22.17.0 and npm 11.8.0. The lockfile resolved Knolo CLI 6.2.12, Box 0.1.3, MCP 0.2.5, Core 6.2.6 and Tools 0.2.4. A separate run of CLI 6.2.11 with Core 6.2.6 produced identical verify and cite output for all three shipped receipts.

`node --test source/offsets.test.mjs` recalculated the three timelines from the raw offsets and passed all three tests. `npm ci --ignore-scripts --no-audit --no-fund` followed by `npm run replay` completed in a fresh copy. The replay script contains the exact Box build/export, image verification, digest-pinned mount and portable receipt commands. The three stdio searches each returned one diagnostic note with the pinned state root. `cmp` matched the image and policy bytes and SHA-256 was recalculated independently with Node's crypto module.

- `box-build.json`, `cli-export.json`, `cli-mount.json`, `image-verify.json` and `rebuild.json` record the build, local mount, and repeated image verification. The machine-local path prefix was removed from mount and export output.
- `mcp.json` contains the original search responses that produced the shipped bundles. Each `*.receipt.json` was exported with `--redact`. Each `*.verify.json` reports `ok: true` and `integrity: "record-and-replay"`. Each `*.cite.json` is a `knolo-verified-answer-v1` with the bundle hash and pack pin.
- `offline-test.tap` is the fixture test output.

Validation covered synthetic observations and a local stdio mount on one machine. Live Kafka behavior, other operating systems, public hosting, and maintainer judging were outside this run.
