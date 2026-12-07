/** @odoo-module **/

import { patch } from "@web/core/utils/patch";
import { PosStore } from "@point_of_sale/app/services/pos_store";

patch(PosStore.prototype, {
    selectOrderLine(order, line) {
        const result = super.selectOrderLine(...arguments);
        // Odoo calls this for product taps, scans, merged lines and selection
        // in the order summary. Change only the input mode, never the price.
        if (
            order?.uuid &&
            order.uuid === this.getOrder()?.uuid &&
            order?.state === "draft" &&
            !order.isRefund &&
            line?.uuid &&
            order.getSelectedOrderline()?.uuid === line.uuid &&
            !line.refunded_orderline_id &&
            this.cashier &&
            this.cashier._role !== "minimal" &&
            this.cashierHasPriceControlRights() &&
            !line.isPartOfCombo()
        ) {
            this.numberBuffer.reset();
            this.numpadMode = "price";
        }
        return result;
    },
});
