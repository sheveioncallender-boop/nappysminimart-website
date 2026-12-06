/** @odoo-module **/

import { markRaw } from "@odoo/owl";
import { patch } from "@web/core/utils/patch";
import { _t } from "@web/core/l10n/translation";
import { PosStore } from "@point_of_sale/app/services/pos_store";
import { CatalogSyncQueue } from "./catalog_sync_queue";

patch(PosStore.prototype, {
    async setup() {
        await super.setup(...arguments);
        this.nappysCatalogStatus = "current";
        this.nappysCatalogQueue = markRaw(new CatalogSyncQueue(this.nappysRefreshCatalog.bind(this)));
        this.data.connectWebSocket("NAPPYS_CATALOG_CHANGED", (message) => {
            this.nappysCatalogQueue.add(message.template_ids, message.categories);
            this.nappysFlushCatalog();
        });
        // Odoo re-establishes the same bus channel; catch changes missed offline
        // by checking timestamps against the native cached-catalogue watermark.
        this.data.bus.addEventListener("BUS:CONNECT", () => this.nappysCatchUpCatalog());
        window.addEventListener("pos-network-online", () => this.nappysCatchUpCatalog());
        this.nappysCatchUpCatalog();
    },
    async nappysRefreshCatalog(ids, categories) {
        if (this.data.network.offline) throw new Error("Catalogue update requires a connection");
        if (categories || ids.length) await this.data.searchRead("pos.category", []);
        if (!ids.length) return;
        const data = await this.data.call("product.template", "load_product_from_pos", [
            this.config.id, [["id", "in", ids]], 0, 0,
        ], { context: { load_archived: true } }, false);
        // This is Odoo's normal model merge/persistence path. Do not use
        // callRelated here: that would rebroadcast every received update.
        const complete = await this.data.missingRecursive(data);
        const result = this.models.connectNewData(complete);
        await this.data.synchronizeServerDataInIndexedDB(complete);
        this.productAttributesExclusion = this.computeProductAttributesExclusion(
            this.models["product.template.attribute.exclusion"].getAll()
        );
        return result;
    },
    async nappysFlushCatalog() {
        if (this.data.network.offline) {
            this.nappysCatalogStatus = "pending";
            return;
        }
        this.nappysCatalogStatus = "updating";
        try {
            await this.nappysCatalogQueue.flush();
            this.nappysCatalogStatus = "current";
            clearTimeout(this.unwatched.nappysCatalogRetry);
        } catch {
            this.nappysCatalogStatus = "pending";
            clearTimeout(this.unwatched.nappysCatalogRetry);
            this.unwatched.nappysCatalogRetry = setTimeout(() => this.nappysFlushCatalog(), 10000);
        }
    },
    async nappysCatchUpCatalog() {
        if (this.data.network.offline || this.unwatched.nappysCatalogCatchingUp) return;
        this.unwatched.nappysCatalogCatchingUp = true;
        try {
            // Keep the server-issued watermark for this loaded catalogue.
            // Inclusive comparisons cover writes in the same timestamp second.
            const since = this.config._data_server_date || "1970-01-01 00:00:00";
            const options = { context: { active_test: false } };
            const [templates, variants] = await Promise.all([
                this.data.orm.searchRead("product.template", [["write_date", ">=", since]], ["id"], options),
                this.data.orm.searchRead("product.product", [["write_date", ">=", since]], ["product_tmpl_id"], options),
            ]);
            this.nappysCatalogQueue.add([
                ...templates.map(p => p.id),
                ...variants.map(p => p.product_tmpl_id?.[0]).filter(Boolean),
            ], true);
            await this.nappysFlushCatalog();
        } catch {
            this.nappysCatalogStatus = "pending";
            clearTimeout(this.unwatched.nappysCatalogCatchUpRetry);
            this.unwatched.nappysCatalogCatchUpRetry = setTimeout(() => this.nappysCatchUpCatalog(), 15000);
        } finally {
            this.unwatched.nappysCatalogCatchingUp = false;
        }
    },
    async nappysOpenFullProduct(product) {
        return this.action.doAction("nappys_website.action_pos_edit_full_product", {
            props: {
                resId: product.id,
                onSave: async (record) => {
                    this.nappysCatalogQueue.add([record.evalContext.id], true);
                    await this.nappysFlushCatalog();
                    this.notification.add(
                        this.nappysCatalogStatus === "current"
                            ? _t("Product saved. Connected tills receive the update automatically.")
                            : _t("Product saved in Odoo. This till is waiting to refresh its catalogue."),
                        { type: this.nappysCatalogStatus === "current" ? "success" : "warning" }
                    );
                    this.action.doAction({ type: "ir.actions.act_window_close" });
                },
            },
            additionalContext: { taxes_readonly: this.orderContainsProduct(product) },
        });
    },
});
