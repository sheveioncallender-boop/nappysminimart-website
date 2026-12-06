import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../nappys_website/static/src/pos/catalog_sync_queue.js', import.meta.url), 'utf8');
const { CatalogSyncQueue } = await import('data:text/javascript,' + encodeURIComponent(source));

test('batching deduplicates IDs, bounds requests and preserves category invalidation', async () => {
    const calls = [];
    const queue = new CatalogSyncQueue(async (ids, categories) => calls.push({ ids, categories }));
    queue.add(Array.from({ length: 205 }, (_, i) => i + 1), true);
    queue.add([1, 2, -3, 0, '4', null]);
    await queue.flush();
    assert.deepEqual(calls.map(c => c.ids.length), [100, 100, 5]);
    assert.deepEqual(calls.map(c => c.categories), [true, false, false]);
    assert.equal(new Set(calls.flatMap(c => c.ids)).size, 205);
});

test('updates arriving during a request are drained by the same worker', async () => {
    const calls = [];
    let release;
    const queue = new CatalogSyncQueue(async (ids) => {
        calls.push(ids);
        if (calls.length === 1) await new Promise(resolve => { release = resolve; });
    });
    queue.add([1]);
    const first = queue.flush();
    queue.add([1, 2]); // Product 1 changed again after its first request started.
    assert.equal(queue.flush(), first);
    release();
    await first;
    assert.deepEqual(calls, [[1], [1, 2]]);
});

test('failed refresh retains all IDs and categories for a successful retry', async () => {
    let fail = true;
    const calls = [];
    const queue = new CatalogSyncQueue(async (ids, categories) => {
        if (fail) throw new Error('offline');
        calls.push({ ids, categories });
    });
    queue.add([42, 43], true);
    await assert.rejects(queue.flush(), /offline/);
    queue.add([44]);
    fail = false;
    await queue.flush();
    assert.deepEqual(new Set(calls[0].ids), new Set([42, 43, 44]));
    assert.equal(calls[0].categories, true);
    assert.equal(queue.pending.size, 0);
});

test('category-only messages refresh once without needing product IDs', async () => {
    const calls = [];
    const queue = new CatalogSyncQueue(async (...args) => calls.push(args));
    queue.add([], true);
    await queue.flush();
    await queue.flush();
    assert.deepEqual(calls, [[[], true]]);
});
