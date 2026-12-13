import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = (await readFile(new URL('../nappys_website/static/src/pos/clear_items.js', import.meta.url), 'utf8'))
    .replace(/^import .*;\n/gm, '');

function harness() {
    const notices = [], removed = [], prompts = [];
    const customer = { id: 12 };
    const lines = [1, 2, 3].map(id => ({ uuid: `line-${id}`, qty: id, price_unit: 5, discount: 0, uiState: {} }));
    const order = {
        uuid: 'order-1', state: 'draft', finalized: false, isRefund: false,
        partner_id: customer, lines, payment_ids: [], last_order_preparation_change: {},
        electronicPaymentInProgress: () => false,
        assertEditable() { assert.equal(this.state, 'draft'); },
        removeOrderline(line) {
            removed.push(line.uuid);
            this.lines = this.lines.filter(l => l.uuid !== line.uuid && l.combo_parent_id !== line.uuid);
            return true;
        },
    };
    const pos = { order, disallowLineQuantityChange: () => false, isOrderSyncing: () => false };
    class ProductScreen {
        setup() { this.state = { nappysEditing: false }; }
        get currentOrder() { return this.pos.order; }
    }
    const patch = (target, extension) => {
        Object.setPrototypeOf(extension, Object.create(Object.getPrototypeOf(target), Object.getOwnPropertyDescriptors(target)));
        Object.defineProperties(target, Object.getOwnPropertyDescriptors(extension));
    };
    let answer = async () => true;
    new Function('patch', 'ProductScreen', '_t', 'ask', source)(
        patch, ProductScreen, (s, ...args) => args.reduce((s, a) => s.replace('%s', a), s),
        async (_, props) => { prompts.push(props); return answer(); },
    );
    const screen = new ProductScreen();
    screen.pos = pos;
    screen.setup();
    screen.dialog = {};
    screen.notification = { add: (...args) => notices.push(args) };
    screen.numberBuffer = { value: '99', reset() { this.value = ''; } };
    return { screen, order, customer, pos, removed, notices, prompts, setAnswer: fn => { answer = fn; } };
}

test('one confirmation clears all lines in Price mode and preserves order/customer', async () => {
    const h = harness();
    h.pos.numpadMode = 'price';
    await h.screen.nappysClearItems();
    assert.deepEqual(h.removed, ['line-1', 'line-2', 'line-3']);
    assert.equal(h.order.lines.length, 0);
    assert.equal(h.pos.order, h.order);
    assert.equal(h.order.partner_id, h.customer);
    assert.equal(h.order.state, 'draft');
    assert.equal(h.screen.numberBuffer.value, '');
    assert.equal(h.prompts.length, 1);
    assert.equal(h.prompts[0].confirmLabel, 'Clear Items');
    assert.equal(h.screen.state.nappysClearingItems, false);
    assert.equal(h.screen.state.nappysEditing, false);
});

test('Keep Items or closing the dialog preserves every line', async () => {
    for (const answer of [false, undefined]) {
        const h = harness(); h.setAnswer(async () => answer);
        await h.screen.nappysClearItems();
        assert.equal(h.order.lines.length, 3);
        assert.equal(h.removed.length, 0);
    }
});

test('empty basket is a no-op', async () => {
    const h = harness(); h.order.lines = [];
    await h.screen.nappysClearItems();
    assert.equal(h.prompts.length, 0);
});

test('paid, payment-in-progress, refund, restricted, syncing and prepared orders are protected', async () => {
    const blocks = [
        h => { h.order.state = 'paid'; },
        h => { h.order.finalized = true; },
        h => { h.screen.isValidatingOrder = true; },
        h => { h.order.payment_ids.push({ amount: 10 }); },
        h => { h.order.electronicPaymentInProgress = () => true; },
        h => { h.order.isRefund = true; },
        h => { h.order.lines[1].refunded_orderline_id = { id: 1 }; },
        h => { h.pos.disallowLineQuantityChange = () => true; },
        h => { h.pos.isOrderSyncing = () => true; },
        h => { h.order.last_order_preparation_change = { lines: { existing: {} } }; },
        h => { h.order.lines[0].uiState.savedQuantity = 1; },
    ];
    for (const block of blocks) {
        const h = harness(); block(h);
        await h.screen.nappysClearItems();
        assert.equal(h.removed.length, 0);
        assert.equal(h.prompts.length, 0);
        assert.equal(h.notices.length, 1);
    }
});

test('switching orders or changing a line during confirmation clears neither basket', async () => {
    for (const change of [
        h => { h.pos.order = { ...h.order, uuid: 'order-2' }; },
        h => { h.order.lines[0].qty++; },
        h => { h.order.lines[0].price_unit++; },
        h => { h.order.lines.push({ uuid: 'new', qty: 1 }); },
    ]) {
        const h = harness(); h.setAnswer(async () => { change(h); return true; });
        await h.screen.nappysClearItems();
        assert.equal(h.removed.length, 0);
        assert.equal(h.notices.length, 1);
    }
});

test('payment, locks and permissions are rechecked after confirmation', async () => {
    for (const change of [
        h => { h.order.payment_ids.push({ amount: 5 }); },
        h => { h.order.state = 'paid'; },
        h => { h.pos.disallowLineQuantityChange = () => true; },
    ]) {
        const h = harness(); h.setAnswer(async () => { change(h); return true; });
        await h.screen.nappysClearItems();
        assert.equal(h.removed.length, 0);
        assert.equal(h.notices.length, 1);
    }
});

test('combo children removed by native cascade are not removed a second time', async () => {
    const h = harness(); h.order.lines[1].combo_parent_id = 'line-1';
    await h.screen.nappysClearItems();
    assert.deepEqual(h.removed, ['line-1', 'line-3']);
    assert.equal(h.order.lines.length, 0);
});

test('double taps open only one dialog', async () => {
    const h = harness(); let resolve;
    h.setAnswer(() => new Promise(r => { resolve = r; }));
    const first = h.screen.nappysClearItems();
    await h.screen.nappysClearItems();
    assert.equal(h.prompts.length, 1);
    resolve(true); await first;
    assert.equal(h.removed.length, 3);
});

test('native refusal preserves remaining lines and reports an incomplete clear', async () => {
    const h = harness(); h.order.removeOrderline = () => false;
    await h.screen.nappysClearItems();
    assert.equal(h.order.lines.length, 3);
    assert.equal(h.notices.length, 1);
    assert.equal(h.screen.state.nappysClearingItems, false);
});

test('native errors propagate and release the button', async () => {
    const h = harness(); h.order.assertEditable = () => { throw Error('Order locked'); };
    await assert.rejects(h.screen.nappysClearItems(), /Order locked/);
    assert.equal(h.removed.length, 0);
    assert.equal(h.screen.state.nappysClearingItems, false);
});
