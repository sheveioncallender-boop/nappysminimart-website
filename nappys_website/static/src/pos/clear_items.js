/** @odoo-module **/

import { patch } from "@web/core/utils/patch";
import { _t } from "@web/core/l10n/translation";
import { ProductScreen } from "@point_of_sale/app/screens/product_screen/product_screen";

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

    nappysClearItems() {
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
            this.numberBuffer.reset();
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
