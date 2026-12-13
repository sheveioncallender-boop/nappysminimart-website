# Validation — 26 November 2026

## Immediate Clear Items — 19.0.1.2.8 (13 December 2026)

- User confirmed upgrading and testing 19.0.1.2.7 live, then requested removal of the confirmation step.
- Removed the confirmation and its asynchronous wait/snapshot logic. One click synchronously clears the current unpaid order through native line removal. Existing payment/refund/preparation/quantity/sync guards remain.
- Eight Clear Items tests and 19 existing price-default/catalog/sync tests passed (27 total), including immediate no-dialog removal, empty/repeat clicks, re-entry, combos, protected orders and native errors/refusals. Structural validation passed; no template or CSS changes.
- Live verification of 19.0.1.2.8 awaits deployment; the user's live confirmation applies to 19.0.1.2.7.

## Clear Items — 19.0.1.2.7 (13 December 2026)

- Signed in to Nappy's live backend and opened its existing register. Inspected the left panel; order 4001 was empty. No items, payments, sales or cash counts were changed during inspection.
- Added a full-width Clear Items button above the native keypad, with Odoo's confirmation dialog. Calls native removeOrderline on the same draft; preserves customer and pricelist. Guards payments/refunds, quantity restrictions, preparation and syncing, and rechecks the order after the confirmation.
- Ten new behavioral tests passed, including cancel/close, empty cart, native cascades, double taps, order/line changes during confirmation, payment and permission changes, and native errors/refusals. All 19 existing price-default/catalog/sync tests passed (29 total).
- XML inheritance matched exactly one native Numpad in the shared desktop/mobile left panel. Python/XML/asset-path and whitespace checks passed. No CSS changed.
- CloudPepper pull, module upgrade and live Clear Items confirmation/cancel tests remain pending. This is not a claim of completed production deployment.

## Existing-line selection correction — 19.0.1.2.6 (7 December 2026)

- Upgraded 19.0.1.2.5 live. Product taps selected Price; entering 12 changed the sale-line price to TT$12 while quantity stayed one. Manual Qty entry worked. Native barcode debugger scans of Welch’s 041800354504 selected Price; repeat scans merged normally.
- Existing-line clicks still selected Qty. The selection guard compared object identity, which is not stable across Owl reactive wrappers. Compare nonempty order/line UUIDs instead, retaining all draft/refund/price-rights/combo guards.
- Added a regression using distinct Proxy wrappers for the same order and selected line. All 19 default-price/catalog/sync tests passed. Existing-line behavior on 19.0.1.2.6 still requires deployment and live verification.
- Removed all test lines and left order 1002 empty. No payment or sale was validated; product master prices were not changed.

## Price selected by default — 19.0.1.2.5 (7 December 2026)

- Reproduced in the live POS: tapping 10 oz cups activated Qty; choosing Price then adding 1lb baking powder activated Qty again. Removed both inspection lines without payment or validation.
- Checked Odoo 19 ProductScreen, OrderSummary and PosStore source. Product taps and barcode actions reach addLineToOrder; new lines and merged scan lines use selectOrderLine, as does clicking an existing line. Extended only this native selection method.
- Six focused default-mode tests passed: selection without value changes, repeat/merge selection, manual mode choices, native price-access/role/combo/refund guards, deselection/background orders and failed native selection. Twelve existing catalog/editor/sync checks also passed.
- Python/XML/asset-path validation and whitespace checks passed. No CSS changed. Live verification after CloudPepper pull/module upgrade remains pending.

## Signed drawer requests — 19.0.1.2.4 (6 December 2026)

- Ported the deployed Suzi signing implementation to Nappy's existing addon and XP-58 queue; kept the current drawer pulse, printer selection, receipt and payment flow.
- Eight Python tests passed: allowed requests, queue matching, rejection of arbitrary operations/content/options, timestamp checks, concurrent identity creation, private-key permissions, certificate/signature verification, register/company/role restrictions, site restriction and administrator-only ZIP generation.
- Eight JavaScript tests passed, including the existing five adapter checks and three tests against the actual vendored QZ client. Printer enumeration and both drawer pins produced signatures verified with the generated test certificate. Rejected signing requests sent no print payload; certificate errors sent no anonymous connection request.
- Structural Python/XML/asset validation and whitespace checks passed. SCSS compilation was skipped because libsass is absent; no stylesheet changed.
- Deployment, live Odoo controller checks, Windows enrollment and physical drawer operation remain pending. Test identities were temporary and never published.

## POS tax selector correction — 19.0.1.2.3

- Reproduced the display issue in the live Cheese product editor: both tax fields fell back to large relation tables. Discarded the inspection; no product tax values changed.
- Confirmed Odoo 19 account product views use many2many_tax_tags; its implementation lives in account/static/src/components/many2x_tax_tags/many2x_tax_tags.js. POS supplies its web dependencies but does not normally include this account component. Added that original upstream component to the POS bundle.
- Addon structural validation passed. Live tag display, selection, removal and discard remain to be verified after CloudPepper deployment.

## Live verification — 19.0.1.2.1, with visual polish in 19.0.1.2.2

- Live full product form save succeeded for Carnation Evaporated Milk. Changed its colour from automatic to red, observed the second register change from tone 4 to 1 without reload, then restored automatic and observed tone 4 again.
- Normal selling mode added the same item at TT$13.00, matching its visible card price. Removed the test line completely without validating a sale.
- The six duplicate registers were archived through native Odoo. The empty session closed at zero; the other duplicate closed at the user-confirmed TT$1,008.50 with zero difference. Configuration 1 remains active; previous sales are retained.
- A live photo/card check showed the deployment still using the earlier multiply/crop style and a TT$250.00 label wrapping its final digit. 19.0.1.2.2 contains the white/contain photo style and currency-boundary price wrapping. Version 19.0.1.2.2 was subsequently verified live: the Lays photo loads on white with object-fit contain and normal blending; TT$250.00 wraps only between currency and amount, with all digits together. The dashboard shows exactly one active register. POS left in normal selling mode with an empty test draft.

## Live follow-up — 6 December 2026 (19.0.1.2.1)

- Version 19.0.1.2.0 upgraded successfully on Nappy’s. Coloured cards, explicit edit mode, full native form tabs and discard verified in the live POS. No sale was validated.
- A reversible colour-save check exposed an invalid SQL traversal of the computed current_session_id. The transaction failed and the edit was discarded. 19.0.1.2.1 uses the searchable session_ids relation; a regression transaction test exercises the real query.
- Added visible unit prices using native tax/pricelist computations and currency formatting. All 17 JavaScript tests pass, including tax-included/excluded, single-variant, zero and combo prices.
- 19.0.1.2.1 requires CloudPepper deployment, addon upgrade and live save/synchronization/price verification. The Odoo database regression tests remain unrun locally.

## POS catalogue update — 6 December 2026 (19.0.1.2.0)

- Inspected the signed-in live POS, Create Product form, long-press product information and native Edit Product dialog. Inspection draft line removed; no sale validated or product edit saved.
- 16 local JavaScript tests passed: normal click/scanner dispatch, edit-mode guards, variant-to-template selection, customer/discount scan isolation, offline/access restrictions, editor locking, stable colours, batched/coalesced refreshes, retry retention and the existing QZ drawer adapter.
- All three catalogue template extensions matched their Odoo 19 source targets and compiled using Odoo's bundled Owl runtime. Catalogue SCSS compiled using Dart Sass. Addon Python/XML/manifest/asset checks passed.
- New Odoo transaction tests cover full product view resolution and product/variant notifications after successful writes. These require an Odoo test database and have not run in this workspace.
- Deployment, full native form widget compatibility, cross-till bus delivery, reconnect catch-up and save/discard behaviour still require verification on the installed version. This update does not claim that an already-open website/backend page redraws automatically; those retain native refresh behaviour.

Commands: `node --test scripts/test_catalog.mjs scripts/test_catalog_sync.mjs scripts/test_drawer.mjs`; `python scripts/validate_module.py`.

## Passed locally

- Python syntax for all addon and test files.
- XML parsing, manifest dependencies/data/assets and bundled asset references.
- SCSS compilation with libsass; JavaScript syntax with Node.
- The Odoo 19 inheritance engine applied all five inherited views successfully: main layout, desktop header, mobile header, website settings and product form.
- Template call targets and referenced commerce/cache methods checked against Odoo 19 source commit `c58c4773d7d8172a2fb8d103bd4ae54d832aaa3d`.
- Source review of public catalogue queries: no privilege escalation; native website/company rules and eCommerce access guard retained from the La Rosa implementation.
- Confirmed no La Rosa contact details, arts/crafts content or asset references remain in the addon.
- Inspected the approved red-and-gold logo and bundled real grocery photos.

## Not run here

A full installation and the included Odoo HTTP tests have **not** run. The workspace denied the local socket required to start PostgreSQL. Browser rendering, installation/upgrade/uninstallation, payment, checkout and target-instance behaviour still require validation on the intended Odoo 19 instance or a test copy. Static validation is not a substitute for those checks.

## Target-instance acceptance

- Install on a test copy; confirm homepage, Shop, Departments, Our Community, Visit Us and `/contactus`.
- Check desktop and mobile layouts, especially 360px/390px widths: menu left, logo centre, cart right, no horizontal overflow, menus and cart remain usable.
- Check phone `tel:+18684888332` and WhatsApp `https://wa.me/18684888332`.
- Confirm exact address and hours, company currency, taxes and order fulfilment settings.
- Publish a test product with an image, category, price and intended stock settings; verify homepage and shop visibility/pricing. Unpublish it and check removal. Verify a restricted catalogue does not expose products to anonymous visitors.
- Add/remove an item from the cart, change quantity and walk through checkout without making a real payment.
- Edit page content and contact settings, upgrade the addon, and verify edits persist.
- Test uninstall/restore on a disposable copy only.
- Run `nappys_website` HTTP tests on a disposable database using the README command.
