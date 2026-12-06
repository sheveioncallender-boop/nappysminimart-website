import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../nappys_website/static/src/pos/', import.meta.url);
const paletteSource = await readFile(new URL('catalog_palette.js', root), 'utf8');
const { catalogTone, productTone } = await import('data:text/javascript,' + encodeURIComponent(paletteSource));
const source = (await readFile(new URL('catalog.js', root), 'utf8')).replace(/^import .*;\n/gm, '');

function harness() {
    const calls = [];
    class ProductCard {}
    class CategorySelector {}
    class ProductScreen {
        setup() { this.state = {}; }
        addProductToOrder(p) { calls.push(['sell', p]); }
        onMouseDown() { calls.push(['long-press']); }
        onTouchStart() { calls.push(['long-touch']); }
        _barcodeProductAction(c) { calls.push(['scan-sale', c]); }
        _barcodeGS1Action(c) { calls.push(['gs1-sale', c]); }
        _barcodePartnerAction(c) { calls.push(['customer', c]); }
        _barcodeDiscountAction(c) { calls.push(['discount', c]); }
    }
    // Give extension methods the original prototype for native super dispatch.
    const patch = (target, extension) => {
        Object.setPrototypeOf(extension, Object.create(Object.getPrototypeOf(target), Object.getOwnPropertyDescriptors(target)));
        Object.defineProperties(target, Object.getOwnPropertyDescriptors(extension));
    };
    new Function('patch', '_t', 'ProductCard', 'CategorySelector', 'ProductScreen', 'catalogTone', 'productTone', source)(
        patch, (s) => s, ProductCard, CategorySelector, ProductScreen, catalogTone, productTone);
    const screen = new ProductScreen();
    screen.pos = {
        hasProductCreationAccess: true, cashier: { _role: 'manager' },
        data: { network: { offline: false } },
        nappysOpenFullProduct: async (p) => calls.push(['edit', p]),
    };
    screen.numberBuffer = { reset: () => calls.push(['reset']) };
    screen.notification = { add: (...args) => calls.push(['notice', ...args]) };
    screen.barcodeReader = { showNotFoundNotification: (c) => calls.push(['unknown', c]) };
    screen.setup();
    return { screen, calls };
}

test('normal clicks and all scanner types retain Odoo behaviour', async () => {
    const { screen, calls } = harness();
    await screen.addProductToOrder({ id: 1 });
    await screen._barcodeProductAction({ code: '001' });
    await screen._barcodeGS1Action([]);
    await screen._barcodePartnerAction({ code: '042' });
    screen._barcodeDiscountAction({ code: '2205' });
    assert.deepEqual(calls.map(c => c[0]), ['sell', 'scan-sale', 'gs1-sale', 'customer', 'discount']);
});

test('edit mode opens the selected template and suppresses long-press sales side effects', async () => {
    const { screen, calls } = harness();
    const product = { id: 25 };
    screen.nappysToggleEditing();
    screen.onMouseDown({}, product);
    screen.onTouchStart(product);
    await screen.addProductToOrder(product);
    assert.deepEqual(calls, [['reset'], ['edit', product]]);
    screen.nappysToggleEditing();
    await screen.addProductToOrder(product);
    assert.deepEqual(calls.at(-1), ['sell', product]);
});

test('scan in edit mode edits the variant template without recording a sale', async () => {
    const { screen, calls } = harness();
    const template = { id: 42 };
    screen._getProductByBarcode = async () => ({ id: 91, product_tmpl_id: template });
    screen.nappysToggleEditing();
    await screen._barcodeProductAction({ code: '000964753868' });
    await screen._barcodeGS1Action([{ type: 'product', code: '000964753868' }, { type: 'quantity', value: 4 }]);
    assert.deepEqual(calls.filter(c => c[0] !== 'reset'), [['edit', template], ['edit', template]]);
});

test('unknown barcode, customer and discount scans never modify an order in edit mode', async () => {
    const { screen, calls } = harness();
    screen._getProductByBarcode = async () => undefined;
    screen.nappysToggleEditing();
    await screen._barcodeProductAction({ code: 'missing' });
    await screen._barcodeGS1Action([{ type: 'lot', code: 'lot' }]);
    await screen._barcodePartnerAction({ code: '042' });
    screen._barcodeDiscountAction({ code: '2205' });
    assert.deepEqual(calls.map(c => c[0]), ['reset', 'unknown', 'notice', 'notice', 'notice']);
});

test('offline or revoked access cannot fall through into selling while edit mode is active', async () => {
    for (const restrict of [s => s.pos.data.network.offline = true, s => s.pos.cashier._role = 'minimal', s => s.pos.hasProductCreationAccess = false]) {
        const { screen, calls } = harness();
        screen.nappysToggleEditing();
        restrict(screen);
        await screen.addProductToOrder({ id: 1 });
        await screen._barcodeProductAction({ code: '001' });
        assert.deepEqual(calls.map(c => c[0]), ['reset', 'notice', 'notice']);
        screen.nappysToggleEditing();
        assert.equal(screen.state.nappysEditing, false);
        screen.nappysToggleEditing();
        assert.equal(screen.state.nappysEditing, false);
    }
});

test('double selection is locked during editor opening and unlocks after rejection', async () => {
    const { screen, calls } = harness();
    let finish;
    screen.pos.nappysOpenFullProduct = () => new Promise((resolve, reject) => { finish = reject; });
    screen.nappysToggleEditing();
    const opening = screen.addProductToOrder({ id: 1 });
    await screen.addProductToOrder({ id: 2 });
    assert.equal(screen.state.nappysOpeningEditor, true);
    finish(new Error('Connection failed'));
    await assert.rejects(opening, /Connection failed/);
    assert.equal(screen.state.nappysOpeningEditor, false);
    assert.deepEqual(calls.map(c => c[0]), ['reset']);
});

test('colours are stable and explicit choices and category grouping take priority', () => {
    assert.equal(productTone({ id: 9, color: 3 }, 3), 3);
    assert.equal(productTone({ id: 9, pos_categ_ids: [{ id: 22, color: 5 }] }), 5);
    assert.equal(productTone({ id: 9, pos_categ_ids: [{ id: 22 }] }), productTone({ id: 90, pos_categ_ids: [{ id: 22 }] }));
    assert.notEqual(productTone({ id: 9 }), productTone({ id: 10 }));
    assert.equal(catalogTone(undefined, undefined), 1);
});

test('card prices follow native tax/pricelist context, single variants and combos', () => {
    const { screen } = harness();
    const order = { pricelist_id: { id: 7 }, fiscal_position_id: { id: 3 } };
    screen.pos.getOrder = () => order;
    screen.pos.config = { iface_tax_included: 'total' };
    screen.env = { utils: { formatCurrency: value => `TTD$ ${value.toFixed(2)}` } };
    let passed;
    const variant = { getTaxDetails: options => {
        passed = options;
        return { total_included: 112.5, total_excluded: 100 };
    } };
    const product = { product_variant_ids: [variant] };
    assert.equal(screen.nappysCardPrice(product), 'TTD$ 112.50');
    assert.deepEqual(passed.overridedValues, { pricelist: order.pricelist_id, fiscalPosition: order.fiscal_position_id });
    screen.pos.config.iface_tax_included = 'subtotal';
    assert.equal(screen.nappysCardPrice(product), 'TTD$ 100.00');
    const multiVariant = { product_variant_ids: [{}, {}], getTaxDetails: () => ({ total_excluded: 0 }) };
    assert.equal(screen.nappysCardPrice(multiVariant), 'TTD$ 0.00');
    const combo = { type: 'combo', getComboTaxDetails: () => ({ total_excluded: 12345.67 }) };
    assert.equal(screen.nappysCardPrice(combo), 'TTD$ 12345.67');
    screen.env.utils.formatCurrency = value => `TTD$\u00a0${value.toFixed(2)}`;
    assert.equal(screen.nappysCardPrice(combo), 'TTD$ 12345.67');
});
