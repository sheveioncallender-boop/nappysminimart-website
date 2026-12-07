import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = (await readFile(new URL('../nappys_website/static/src/pos/default_price.js', import.meta.url), 'utf8'))
    .replace(/^import .*;\n/gm, '');

function harness() {
    const calls = [];
    const order = {
        uuid: 'order-1', state: 'draft', isRefund: false, selected: null,
        selectOrderline(line) { this.selected = line; calls.push(['select', line]); },
        getSelectedOrderline() { return this.selected; },
    };
    const line = { uuid: 'line-1', qty: 1, price_unit: 15, isPartOfCombo: () => false };
    class PosStore {
        // Odoo 19's native selection contract, with a sentinel return value.
        selectOrderLine(order, line) {
            order.selectOrderline(line);
            this.numpadMode = 'quantity';
            return 'native-result';
        }
        getOrder() { return order; }
        cashierHasPriceControlRights() { return this.priceRights; }
    }
    const patch = (target, extension) => {
        Object.setPrototypeOf(extension, Object.create(Object.getPrototypeOf(target), Object.getOwnPropertyDescriptors(target)));
        Object.defineProperties(target, Object.getOwnPropertyDescriptors(extension));
    };
    new Function('patch', 'PosStore', source)(patch, PosStore);
    const pos = new PosStore();
    pos.cashier = { _role: 'manager' };
    pos.priceRights = true;
    pos.numpadMode = 'quantity';
    pos.numberBuffer = { value: '99', reset() { this.value = ''; calls.push(['reset']); } };
    return { pos, order, line, calls };
}

test('selecting a sale line defaults to price without changing price or quantity', () => {
    const { pos, order, line, calls } = harness();
    assert.equal(pos.selectOrderLine(order, line), 'native-result');
    assert.equal(order.selected, line);
    assert.equal(pos.numpadMode, 'price');
    assert.equal(pos.numberBuffer.value, '');
    assert.equal(line.qty, 1);
    assert.equal(line.price_unit, 15);
    assert.deepEqual(calls.map(c => c[0]), ['select', 'reset']);
});

test('reselecting a merged scan line restores Price after a manual Qty choice', () => {
    const { pos, order, line } = harness();
    pos.selectOrderLine(order, line);
    pos.numpadMode = 'quantity';
    line.qty = 2; // quantity resulting from Odoo's repeated scan/merge
    pos.numberBuffer.value = '2';
    pos.selectOrderLine(order, line);
    assert.equal(pos.numpadMode, 'price');
    assert.equal(pos.numberBuffer.value, '');
    assert.equal(line.qty, 2);
    assert.equal(line.price_unit, 15);
});

test('manual Qty and discount choices remain until another line is selected', () => {
    const { pos, order, line } = harness();
    pos.selectOrderLine(order, line);
    for (const mode of ['quantity', 'discount']) {
        pos.numpadMode = mode;
        pos.numberBuffer.value = '3';
        assert.equal(pos.numpadMode, mode);
        assert.equal(pos.numberBuffer.value, '3');
    }
    const second = { uuid: 'line-2', qty: 1, price_unit: 24, isPartOfCombo: () => false };
    pos.selectOrderLine(order, second);
    assert.equal(order.selected, second);
    assert.equal(pos.numpadMode, 'price');
    assert.equal(second.price_unit, 24);
});

test('native price rights, minimal role, combos and refund restrictions are preserved', () => {
    const restrictions = [
        ({ pos }) => { pos.priceRights = false; },
        ({ pos }) => { pos.cashier._role = 'minimal'; },
        ({ pos }) => { pos.cashier = null; },
        ({ line }) => { line.isPartOfCombo = () => true; },
        ({ order }) => { order.isRefund = true; },
        ({ line }) => { line.refunded_orderline_id = { id: 7 }; },
        ({ order }) => { order.state = 'paid'; },
    ];
    for (const restrict of restrictions) {
        const h = harness(); restrict(h);
        h.pos.selectOrderLine(h.order, h.line);
        assert.equal(h.pos.numpadMode, 'quantity');
        assert.deepEqual(h.calls.map(c => c[0]), ['select']);
        assert.equal(h.line.price_unit, 15);
    }
});

test('deselection and background orders do not activate Price', () => {
    const { pos, order, line, calls } = harness();
    pos.selectOrderLine(order, null);
    assert.equal(pos.numpadMode, 'quantity');
    const other = { ...order, uuid: 'order-2' };
    pos.selectOrderLine(other, line);
    assert.equal(pos.numpadMode, 'quantity');
    assert.equal(calls.filter(c => c[0] === 'reset').length, 0);
});

test('failed native selection propagates without forcing a new mode', () => {
    const { pos, order, line } = harness();
    order.selectOrderline = () => { throw Error('Order locked'); };
    assert.throws(() => pos.selectOrderLine(order, line), /Order locked/);
    assert.equal(pos.numpadMode, 'quantity');
    assert.equal(pos.numberBuffer.value, '99');
});

test('component proxy wrappers still select Price for the same order and line', () => {
    const { pos, order, line } = harness();
    // Owl component callers can hold different reactive wrappers for a record.
    const componentOrder = new Proxy(order, {});
    const componentLine = new Proxy(line, {});
    order.getSelectedOrderline = () => new Proxy(order.selected, {});
    assert.notEqual(componentOrder, pos.getOrder());
    pos.selectOrderLine(componentOrder, componentLine);
    assert.notEqual(order.getSelectedOrderline(), componentLine);
    assert.equal(pos.numpadMode, 'price');
    assert.equal(pos.numberBuffer.value, '');
    assert.equal(line.qty, 1);
    assert.equal(line.price_unit, 15);
});
