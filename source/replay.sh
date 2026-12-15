#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")/.."

# A fresh run has a clean build, mount configuration and receipt audit.
mkdir .replay
mkdir .replay/audit .replay/proof
knolo=./node_modules/.bin/knolo
box=./node_modules/.bin/knolo-box
image=.replay/image/skills.v5
policy=.replay/build/policy.json

node --test source/offsets.test.mjs > .replay/proof/offline-test.tap
"$box" build --config source/box.config.json > .replay/proof/box-build.json
"$box" export --config source/box.config.json --out .replay/image --scope skills \
  --license Apache-2.0 > .replay/export.json
cmp "$image" image/skills.v5
cmp "$policy" image/policy.json
node --input-type=module -e '
  import assert from "node:assert/strict";
  import { createHash } from "node:crypto";
  import { readFileSync } from "node:fs";
  const read = path => JSON.parse(readFileSync(path));
  const pin = read("image/pin.json");
  const actual = read(".replay/build/pins.json").scopes.skills;
  assert.equal(actual.stateRoot, pin.stateRoot);
  assert.equal(actual.sha256, pin.sha256);
  assert.equal(createHash("sha256").update(readFileSync(process.argv[1])).digest("hex"), pin.sha256);
  console.log(JSON.stringify({ byteIdentical: true, ...pin }, null, 2));
' "$image" > .replay/proof/rebuild.json
"$knolo" verify "$image" > .replay/proof/image-verify.json
sha=$(node -p 'require("./image/pin.json").sha256')
"$knolo" mount add "sha256:$sha" --path "$image" --policy "$policy" \
  --config .replay/mcp.json --id skills --agent kafka-lag-replay --audit-dir .replay/audit \
  > .replay/mount.json
node source/mcp-search.mjs .replay/mcp.json image/pin.json > .replay/proof/mcp.json

for case in producer-surge commit-slowdown partition-skew; do
  id=$(node -p 'require("./.replay/proof/mcp.json").searches[process.argv[1]].receipts[0].receiptId' "$case")
  receipt=".replay/proof/$case.receipt.json"
  "$knolo" receipt export "$id" --config .replay/mcp.json --redact --out "$receipt"
  "$knolo" receipt verify "$receipt" --pack "$image" > ".replay/proof/$case.verify.json"
  "$knolo" receipt cite "$receipt" --pack "$image" > ".replay/proof/$case.cite.json"
  "$knolo" receipt verify "evidence/$case.receipt.json" --pack "$image" > /dev/null
  "$knolo" receipt cite "evidence/$case.receipt.json" --pack "$image" > /dev/null
done
cat .replay/proof/rebuild.json
printf '%s\n' 'Rebuilt, mounted and searched 3 notes. Fresh and shipped receipts verified and cited.'
