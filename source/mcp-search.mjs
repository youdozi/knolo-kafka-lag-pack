import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

const [config, pinFile] = process.argv.slice(2);
const pin = JSON.parse(readFileSync(pinFile, 'utf8'));
const server = spawn(process.execPath, [
  'node_modules/@knolo/mcp/bin/knolo-mcp.mjs', '--config', resolve(config),
], { stdio: ['pipe', 'pipe', 'inherit'] });
const timer = setTimeout(() => {
  console.error('MCP replay timed out');
  process.exitCode = 1;
  server.kill();
}, 20_000);
const lines = createInterface({ input: server.stdout })[Symbol.asyncIterator]();
let id = 0;

function send(message) {
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
}

async function request(method, params) {
  send({ id: ++id, method, params });
  for (;;) {
    const { value, done } = await lines.next();
    assert.ok(!done, 'MCP server closed stdout before responding');
    const response = JSON.parse(value);
    if (response.id !== id) continue;
    assert.equal(response.error, undefined, JSON.stringify(response.error));
    return response.result;
  }
}

async function tool(name, args) {
  const result = await request('tools/call', { name, arguments: args });
  assert.ok(!result.isError, JSON.stringify(result));
  return result.structuredContent ?? JSON.parse(result.content[0].text);
}

try {
  const init = await request('initialize', {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'kafka-lag-replay', version: '1.0.0' },
  });
  send({ method: 'notifications/initialized' });
  const status = await tool('knolo_status', {});
  const verification = await tool('knolo_verify', { imageId: 'skills' });
  assert.equal(status.mounts.length, 1);
  assert.equal(status.mounts[0].stateRoot, pin.stateRoot);
  assert.equal(status.mounts[0].status, 'ready');
  assert.equal(verification.results.length, 1);
  assert.equal(verification.results[0].valid, true);
  assert.equal(verification.results[0].byteSha256, pin.sha256);
  assert.equal(verification.results[0].stateRoot, pin.stateRoot);
  const searches = {};
  for (const [query, expectedPath] of [
    ['"spare processing capacity"', 'producer-surge/SKILL.md'],
    ['"delayed asynchronous commits"', 'commit-slowdown/SKILL.md'],
    ['"explicit routing"', 'partition-skew/SKILL.md'],
  ]) {
    const search = await tool('knolo_search', { query, imageIds: ['skills'], limit: 4 });
    assert.equal(search.hits.length, 1, JSON.stringify(search));
    const [hit] = search.hits;
    assert.ok(hit.excerpt.startsWith('source: skills/' + expectedPath + '\n'), JSON.stringify(hit));
    assert.equal(hit.stateRoot, pin.stateRoot);
    assert.equal(search.receipts.length, 1);
    assert.match(hit.receiptId, /^qr_[a-f0-9]+$/);
    assert.equal(search.receipts[0].receiptId, hit.receiptId);
    searches[expectedPath.split('/')[0]] = { query, ...search };
  }
  console.log(JSON.stringify({ serverInfo: init.serverInfo, protocolVersion: init.protocolVersion,
    status, verification, searches }, null, 2));
} finally {
  clearTimeout(timer);
  server.stdin.end();
  server.kill();
}
