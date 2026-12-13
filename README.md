# Nappy’s Minimart — Odoo 19 Community Website

A red-and-gold community minimart storefront for La Romaine, Trinidad and Tobago, developed by Spxcorp Limited. Reuses the native Odoo commerce architecture from the La Rosa project, with original Nappy’s content, layout, assets and branding.

- **Addon:** `nappys_website`
- **Apps title:** Nappy’s Minimart — Website & Shop
- **Version:** `19.0.1.2.7`
- **Branch:** `main`
- **Required Odoo addon:** `website_sale` (Website/eCommerce and its standard dependencies)
- **Phone / WhatsApp:** +1 868 488-8332 / 18684888332

## Included

- Homepage, departments, community story and visit/contact pages.
- Approved Nappy’s red-and-gold logo, local Manrope font and bundled real stock photography.
- Native Odoo navigation, product search, account, cart and checkout. The mobile header places the menu button left, logo centre and cart right.
- Sticky header, responsive layouts, gentle scroll reveals with reduced-motion support, and a WhatsApp button on the right.
- Homepage product cards use published, active, saleable products for the current website. Pricing uses Odoo’s visitor/pricelist/tax logic; restricted catalogues are respected without `sudo()`.
- An optional **Feature on Nappy’s Minimart homepage** checkbox on products gives selected products priority.
- Eight editable website categories: Pantry Essentials; Drinks & Beverages; Snacks & Confectionery; Chilled & Dairy; Frozen Foods; Household & Cleaning; Personal Care; Baby Essentials.
- Website settings for contact number, WhatsApp, address, opening hours and storefront branding.
- Red Community backend navigation and primary buttons. Standard success/warning/error colours keep their normal meanings.
- Footer credit: Developed by Spxcorp Limited.

No sample inventory, prices, stock quantities, taxes, sales or payments are created. Empty product sections stay hidden; department links fall back to the native shop until their categories are visible. Website categories are separate from POS and internal inventory categories.

## CloudPepper installation

1. Connect `https://github.com/sheveioncallender-boop/nappysminimart-website` using branch `main` in the Odoo 19 Community environment.
2. Pull/deploy the source and restart the Odoo service as required by that environment. The repository root is the custom addons directory; it contains `nappys_website/` directly.
3. In Odoo, enable developer mode and run **Apps → Update Apps List**.
4. Search for **Nappy’s Minimart** and install **Nappy’s Minimart — Website & Shop**. Clear the Apps filter and search `nappys_website` if needed.
5. Open the Website application. The install hook brands the default website and sets `/nappys-home` as its homepage.
6. Check **Website → Configuration → Settings → Nappy’s Minimart**. Phone and WhatsApp are populated. Address is currently **La Romaine, Trinidad and Tobago**; confirm the full street address and opening hours before advertising precise directions.
7. Add and publish products through normal Odoo product management. Assign their eCommerce categories and images. Confirm company currency, pricelists, taxes, checkout, payment providers and delivery/pickup settings before taking orders.

Use the normal Odoo Website editor to edit page text and photos. The initial page/category records use `noupdate`; module upgrades preserve those records and contact settings. Future source changes to existing editable page records require an intentional migration or editor update.

For subsequent code changes, pull/redeploy, restart and **Upgrade** this addon. Odoo recompiles versioned assets; shoppers should not need to manually clear browser caches.

## Scope and behaviour

Installation changes the **default website** name, logo and homepage; it snapshots the previous values and reused menu entries. Uninstallation attempts to restore the original values where they still match the installed branding, preserving later user changes. Backend colours apply across this database while installed, including other companies/websites. The website branding toggle only controls storefront branding.

The map currently shows the La Romaine area. This is not a verified store pin. The contact page directs first-time visitors to call or message for exact directions.

This is the website module phase. POS, receipt branding/QR settings, inventory tracking, company/accounting settings and store setup are handled separately on the target Odoo instance. Installing this addon does not configure a payment gateway or turn on delivery services.

## Validation

See [VALIDATION.md](VALIDATION.md) for actual checks and their limits.

```sh
python scripts/validate_module.py
# Optional, with Odoo 19 Python dependencies installed:
python scripts/check_odoo19.py /path/to/odoo
```

Run the included HTTP tests on a disposable Odoo 19 database (not production):

```sh
./odoo-bin --addons-path=addons,/path/to/nappysminimart-website \
  -d nappys_test -i nappys_website --without-demo=all \
  --test-enable --test-tags nappys_website --stop-after-init
```

Tests cover page routes, native cart/checkout, product publication, restricted catalogues, archived/non-saleable products, cross-website isolation, and repeated setup preserving edits.

## Credits

Code: LGPL-3; see [LICENSE](LICENSE). Brand artwork belongs to the client and is not licensed as generic code. The code was adapted from Spxcorp Limited’s La Rosa website module. Photographs are subject to the Pexels licence and fonts to their included OFL licence; see [PHOTO_CREDITS.md](PHOTO_CREDITS.md).

## POS product names — 19.0.1.0.1

Product cards wrap to show the complete product name, including colour, size and pack details. This applies to image and image-free cards. The change uses the same Odoo 19 view inheritance as the La Rosa fix and is scoped to the product grid.

Pull this repository in CloudPepper, upgrade `nappys_website`, and reload the POS browser to receive the change. Point of Sale is now an explicit dependency.

## 58 mm receipts — 19.0.1.0.2

Nappy’s USB Xprinter XP-58IIL uses a 48 mm printable area on 58 mm paper (manufacturer: https://www.xprintertech.com/xprinter-58mm-xp-58iil). The POS receipt preview and browser print layout use this width, a centered company logo, wrapping product names, aligned amounts and compact contact details. Receipt QR blocks are hidden; also disable **Self-service invoicing** in POS settings. The company logo is the native receipt logo.

At the till, select the Xprinter driver, 58 mm roll paper, 100% scale, no browser margins, and headers/footers off. This does not install a driver or change Windows printer preferences remotely. Keep native browser printing for the USB model; no Epson network IP is required. A physical test print is required to confirm driver feed length and hardware margins.

### Receipt edge spacing — 19.0.1.0.3

The 48 mm receipt box includes 1.5 mm of inner padding on each side and 1 mm above/below, keeping quantities and totals away from the printable edge. Use Chrome custom scale 100%, margins None. A driver form such as 58(48) mm × 210 mm sets a fixed 210 mm sheet length; choose a suitable shorter/roll form in the driver if available to reduce blank feed.

### Receipt footer — 19.0.1.0.4

Hide the telephone line and Powered by Odoo on POS receipts only. Company contact data, the logo, location and approved 58 mm spacing remain unchanged.

## USB drawer button — 19.0.1.1.0

Adds **Open Drawer** to the native POS header and **Drawer setup** to the menu. Uses QZ Tray on the Windows till to send a raw ESC/POS drawer pulse to the selected USB printer without creating a sale or printing a receipt. Version 19.0.1.2.4 adds signed requests and one-time Windows trust setup. The approved receipt layout is unchanged.

Pull and upgrade `nappys_website`, then follow [USB drawer setup](docs/USB-DRAWER-SETUP.md). The physical drawer must be tested at the till; the cloud browser cannot reach its USB hardware. Run adapter checks with `node --test scripts/test_drawer.mjs`.

## Coloured product panel and editing — 19.0.1.2.0

The POS product panel uses pastel card backgrounds, dark labels, stronger borders and coloured category buttons. Existing product/category colour choices take priority. Uncoloured products inherit a stable category tint, or a stable per-product tint if uncategorised. This does not write colour values or categories into product records. Product names continue to wrap in full.

**Edit products** above the product grid turns on an explicit editing mode. Search by name, reference or barcode (use **Search more** for products not yet loaded), then select an item; a product barcode scan also opens the editor. The complete native product form opens in a large dialog, with its installed-module tabs and normal product/stock actions. **Discard** leaves the product unchanged. **Done editing** returns to sales. The original Create Product option remains available.

The button uses the existing Create Product access gate and excludes minimal-role cashiers; native field groups and server write permissions still apply. Editing requires a connection. If connectivity or access is lost while editing, clicks and scans are blocked from falling through into sales. Stock adjustments use Odoo's native stock actions, not direct quantity writes. Changing taxes on a product already present in this till's open orders retains the native quick-editor restriction.

Successful template/variant saves in POS or backend send ID-only invalidations through Odoo's existing private POS bus channels to active registers in the writer's allowed companies. Tills read fresh records under their own access rights, merge them through Odoo's model layer and persist them into the normal local cache. Notifications are coalesced into batches of up to 100 products. POS category saves also refresh category data. Failed updates remain queued and display a pending status; reconnect performs an automatic timestamp-based catch-up using Odoo's cached catalogue watermark. This does not reload the POS, clear its storage, validate an order, close a session, or automatically reprice an existing order line. Website/backend requests see the same saved Odoo record; an already-open website/backend page still follows its normal refresh behaviour. Separate changes to pricelist rules, tax definitions or physical stock are outside the product-save notification scope.

Deploy: pull `main` in CloudPepper, then upgrade `nappys_website`. Finish any in-progress payment and reload each POS window to load the new assets. Do not clear the POS database or close active sessions just to install this interface update. Run `node --test scripts/test_catalog.mjs scripts/test_catalog_sync.mjs scripts/test_drawer.mjs` before deployment. Verify one reversible product edit, a discarded edit and delivery to a second POS in the deployed instance before relying on the new workflow.

## POS card prices and save correction — 19.0.1.2.1

Product cards show a prominent currency-formatted unit price using Odoo’s current order pricelist, fiscal position and tax display setting. Configurable items show the base price until options are chosen. This is display-only; normal selling and existing order prices are unchanged. Notification routing now searches stored session relations because Odoo 19 current_session_id is not SQL-searchable.

### Photo and narrow-card polish — 19.0.1.2.2

Product photos use a plain white background and object-fit contain, without tinting or cropping. Price labels may wrap between currency and amount, never through individual digits.

### Native POS tax selectors — 19.0.1.2.3

Loads Odoo’s existing account many2many_tax_tags widget in the POS asset bundle. Sales Taxes and Purchase Taxes retain their native compact tag selector and Search More behaviour instead of falling back to full relation tables. No tax values, domains, company filters, permissions or tax calculations are changed.

### Signed QZ drawer requests — 19.0.1.2.4

Ports Suzi's signed drawer setup to Nappy's existing module and Xprinter XP-58IIL. The server generates a database-specific identity, keeps its private key outside the addon, and signs only printer enumeration and a single approved drawer pulse for an authorized open register. A signed request failure never falls back to an anonymous print request. No receipt, payment or product behaviour changes.

After pulling and upgrading, an Odoo administrator downloads the instance-generated Windows ZIP from `/nappys-qz/windows-setup`. Install it once on the till, restart QZ Tray, refresh POS and remember/allow **Nappy's Minimart Drawer**. The installer checks the certificate fingerprint and refuses to overwrite a different QZ trust certificate. See [USB drawer setup](docs/USB-DRAWER-SETUP.md) for deployment, backup and renewal instructions.

Checks: `python scripts/test_qz_signing.py`, `node --test scripts/test_qz_signing.mjs scripts/test_drawer.mjs`, and `python scripts/validate_module.py`. The QZ integration test uses the actual vendored client and verifies server signatures with temporary test keys; no hardware is contacted.

### Default to Price on line selection — 19.0.1.2.6

Selecting a normal sale line now highlights **Price** and clears the number buffer. This includes product-card taps, barcode scans (including repeated scans that merge) and selecting an existing line on the left. Qty and % still work when chosen; they are not forced back while typing. The next selected line defaults to Price again.

The extension calls Odoo's native selection first and changes only the input mode. Price values, quantity increments, barcode processing, tax calculations and product master data are untouched. Cashiers without native price-control rights, minimal-role cashiers, combo lines and refunds retain the native default. Existing price-change restrictions still run when a price is entered.

Deploy by pulling `main`, upgrading `nappys_website` to 19.0.1.2.6 and refreshing POS after completing the current payment. Test a product tap, repeated barcode scan, direct price entry and switching to Qty before trading. Offline checks: `node --test scripts/test_default_price.mjs`.


### Clear Items in the left POS panel — 19.0.1.2.7

A full-width **Clear Items** button appears above the keypad (also in the mobile cart). It is disabled when the basket is empty. **Clear Items** in the confirmation removes all current draft lines; **Keep Items** or closing the dialog leaves them intact. The existing draft, selected customer and pricelist remain. Odoo's native line removal handles combos, selection, totals and the empty-order note. Nothing is validated or paid, and product records are not deleted.

Orders with payments, refunds, preparation history or active quantity restrictions must use their normal Odoo controls. The action checks again after confirmation and stops if the current basket changed. It works independently of Qty/Price mode, retains the prior default-Price fix, and does not change receipt, drawer or product-editor behavior.

Pull `main` in CloudPepper, upgrade `nappys_website` to **19.0.1.2.7**, then refresh POS after finishing the current payment. Verify Cancel and Confirm with an unpaid test basket, confirm the next product still defaults to Price, and leave the test basket empty without validating a sale.
