/** @odoo-module **/

import { patch } from "@web/core/utils/patch";
import { _t } from "@web/core/l10n/translation";
import { ProductScreen } from "@point_of_sale/app/screens/product_screen/product_screen";
import { ask } from "@point_of_sale/app/utils/make_awaitable_dialog";

function lineSnapshot(order) {
    return JSON.stringify(order.lines.map((line) => [
        line.uuid, line.qty, line.price_unit, line.discount,
    ]));
}

patch(ProductScreen.prototype, {
    setup() {
        super.setup(...arguments);
        this.state.nappysClearingItems = false;
    },

    nappysClearItemsBlocked(order) {
        if (!order || order.state !== "draft" || order.finalized || this.isValidatingOrder) {
            return _t("Only an unpaid, editable order can be cleared.");
        }
        if (order.payment_ids.length || order.electronicPaymentInProgress()) {
            return _t("This order has a payment. Return to Payment and cancel or remove the payment using Odoo's normal controls first.");
        }
        if (order.isRefund || order.lines.some((line) => line.refunded_orderline_id)) {
            return _t("Use Odoo's normal controls to change a refund order.");
        }
        if (this.pos.disallowLineQuantityChange()) {
            return _t("Use Odoo's normal quantity controls for this order so its quantity restrictions are respected.");
        }
        if (this.pos.isOrderSyncing(order, false)) {
            return _t("This order is syncing. Please wait a moment and try again.");
        }
        if (
            Object.keys(order.last_order_preparation_change?.lines || {}).length ||
            order.lines.some((line) => line.uiState?.savedQuantity)
        ) {
            return _t("This order has items already sent for preparation. Use Odoo's normal cancellation controls.");
        }
        return false;
    },

    async nappysClearItems() {
        if (this.state.nappysClearingItems) return;
        const order = this.currentOrder;
        if (!order?.lines.length) return;
        const blocked = this.nappysClearItemsBlocked(order);
        if (blocked) {
            this.notification.add(blocked, { type: "warning" });
            return;
        }
        this.state.nappysClearingItems = true;
        try {
            const originalLines = lineSnapshot(order);
            this.numberBuffer.reset();
            const confirmed = await ask(this.dialog, {
                title: _t("Clear all items?"),
                body: _t("Remove all %s item lines from the current order? The customer stays selected. Choose Keep Items to leave the order unchanged.", order.lines.length),
                confirmLabel: _t("Clear Items"),
                cancelLabel: _t("Keep Items"),
            });
            if (!confirmed) return;

            // Recheck after the dialog: never clear a different order, changed
            // basket, or an order which received payment while it was open.
            if (
                this.currentOrder?.uuid !== order.uuid ||
                lineSnapshot(order) !== originalLines
            ) {
                this.notification.add(_t("The order changed. Review its items and press Clear Items again."), { type: "warning" });
                return;
            }
            const changedBlock = this.nappysClearItemsBlocked(order);
            if (changedBlock) {
                this.notification.add(changedBlock, { type: "warning" });
                return;
            }

            order.assertEditable();
            // Keep the same draft and customer. Native removal handles combos,
            // linked lines, totals, selection and clearing an empty order note.
            for (const line of [...order.lines]) {
                if (!order.lines.some((remaining) => remaining.uuid === line.uuid)) continue;
                if (order.removeOrderline(line) === false) break;
            }
            this.numberBuffer.reset();
            if (order.lines.length) {
                this.notification.add(_t("Some items could not be cleared. Review the remaining items."), { type: "warning" });
            }
        } finally {
            this.state.nappysClearingItems = false;
        }
    },
});
