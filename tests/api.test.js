import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/database/sqlite.js';

test('REST CRUD, CORS, filtering, validation, duplicates and file persistence', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'vulnwatch8-'));
  const path = join(directory, 'test.db');
  const store = openDatabase(path);
  const server = createApp(store).listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
    const base = `http://127.0.0.1:${server.address().port}/api/items`;
    const call = (suffix = '', method = 'GET', data) => fetch(base + suffix, {
      method,
      headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:5180' },
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    const item = { product: 'React', vendor: 'Meta', version: '19.2.0', category: 'Framework', environment: 'Production', priority: 'High' };
    const cors = await fetch(base, { method: 'OPTIONS', headers: {
      Origin: 'http://127.0.0.1:5180', 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'content-type'
    } });
    assert.equal(cors.status, 204);
    assert.equal(cors.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5180');
    assert.match(cors.headers.get('access-control-allow-methods'), /PUT/);
    const otherOrigin = await fetch(base, { headers: { Origin: 'http://example.test' } });
    assert.notEqual(otherOrigin.headers.get('access-control-allow-origin'), 'http://example.test');
    await otherOrigin.text();

    assert.equal((await call('', 'POST', { ...item, product: '   ' })).status, 400);
    assert.equal((await call('', 'POST', { ...item, priority: 'Urgent' })).status, 400);
    const created = await call('', 'POST', item);
    assert.equal(created.status, 201);
    const { id } = await created.json();
    assert.ok(id);
    assert.equal((await call('', 'POST', { ...item, product: 'react' })).status, 409);
    assert.equal((await call('', 'POST', { ...item, product: 'Node.js', category: 'Runtime', environment: 'Development' })).status, 201);
    assert.equal((await (await call()).json()).length, 2);
    const matches = await (await call('?category=Framework&environment=Production&q=REACT')).json();
    assert.deepEqual(matches.map(row => row.id), [id]);
    assert.deepEqual(await (await call('?category=Framework&environment=Development')).json(), []);
    assert.equal((await call('?category=Unknown')).status, 400);
    assert.equal((await (await call('/' + id)).json()).product, 'React');
    const updated = await call('/' + id, 'PUT', { ...item, version: '19.2.1' });
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).id, id);
    const reopened = openDatabase(path);
    try { assert.equal(reopened.get(id).version, '19.2.1'); } finally { reopened.close(); }
    assert.equal((await call('/' + id, 'DELETE')).status, 204);
    assert.equal((await call('/' + id)).status, 404);
    assert.equal((await call('/' + id, 'PUT', item)).status, 404);
    assert.equal((await call('/' + id, 'DELETE')).status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});
