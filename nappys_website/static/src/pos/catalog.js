/** @odoo-module **/

import { patch } from "@web/core/utils/patch";
import { _t } from "@web/core/l10n/translation";
import { ProductCard } from "@point_of_sale/app/components/product_card/product_card";
import { CategorySelector } from "@point_of_sale/app/components/category_selector/category_selector";
import { ProductScreen } from "@point_of_sale/app/screens/product_screen/product_screen";
import { catalogTone, productTone } from "./catalog_palette";

patch(ProductCard.prototype, {
    get nappysTone() {
        return productTone(this.props.product, this.props.color);
    },
});

patch(CategorySelector.prototype, {
    nappysCategoryTone(category) {
        return catalogTone(category.color, category.id);
    },
});

patch(ProductScreen.prototype, {
    setup() {
        super.setup(...arguments);
        this.state.nappysEditing = false;
        this.state.nappysOpeningEditor = false;
    },
    get nappysCanEdit() {
        // Use the same access gate as Create Product; the native editor enforces
        // server-side write permissions. Never grant access or use sudo.
        return this.pos.hasProductCreationAccess && this.pos.cashier?._role !== "minimal";
    },
    nappysCardPrice(product) {
        const order = this.pos.getOrder();
        const options = { overridedValues: {
            pricelist: order?.pricelist_id || this.pos.config.pricelist_id,
            fiscalPosition: order?.fiscal_position_id || false,
        } };
        // The same native tax/pricelist calculation as Odoo's product info.
        // Display only: never write a price or alter an existing order line.
        const details = product.type === "combo"
            ? product.getComboTaxDetails(options)
            : (product.product_variant_ids.length === 1
                ? product.product_variant_ids[0] : product).getTaxDetails(options);
        const price = details
            ? details[this.pos.config.iface_tax_included === "total" ? "total_included" : "total_excluded"]
            : product.getPrice(options.overridedValues.pricelist, 1);
        // Allow wrapping between the currency label and amount, never through
        // the last digit on a narrow card (Odoo uses a non-breaking space).
        return this.env.utils.formatCurrency(price).replace(/\u00a0/g, " ");
    },
    getProductImage(product) {
        // Odoo already loads image_128 as a size/false flag. Do not show the
        // identical grey placeholder for every product without a photograph.
        return product.image_128 ? super.getProductImage(...arguments) : false;
    },
    nappysToggleEditing() {
        if (this.state.nappysEditing) {
            this.state.nappysEditing = false;
            return;
        }
        if (!this.nappysCanEdit || this.pos.data.network.offline) return;
        this.numberBuffer.reset();
        this.state.nappysEditing = true;
    },
    async nappysEditProduct(product) {
        if (this.state.nappysOpeningEditor) return;
        if (!this.nappysCanEdit || this.pos.data.network.offline) {
            this.notification.add(_t("Connect to the internet and sign in with product editing access to update this item."), { type: "warning" });
            return;
        }
        this.state.nappysOpeningEditor = true;
        try {
            // Complete native product form in a dialog; native ORM validation
            // and stock actions remain in charge of all actual changes.
            await this.pos.nappysOpenFullProduct(product);
        } finally {
            this.state.nappysOpeningEditor = false;
        }
    },
    async addProductToOrder(product) {
        if (this.state.nappysEditing) return this.nappysEditProduct(product);
        return super.addProductToOrder(...arguments);
    },
    onMouseDown(event, product) {
        if (!this.state.nappysEditing) return super.onMouseDown(...arguments);
    },
    onTouchStart(product) {
        if (!this.state.nappysEditing) return super.onTouchStart(...arguments);
    },
    async _barcodeProductAction(code) {
        if (!this.state.nappysEditing) return super._barcodeProductAction(...arguments);
        if (!this.nappysCanEdit || this.pos.data.network.offline) {
            return this.nappysEditProduct(null);
        }
        const variant = await this._getProductByBarcode(code);
        if (!variant) {
            this.barcodeReader.showNotFoundNotification(code);
            return;
        }
        return this.nappysEditProduct(variant.product_tmpl_id);
    },
    async _barcodeGS1Action(results) {
        if (!this.state.nappysEditing) return super._barcodeGS1Action(...arguments);
        const productCode = results.find((result) => result.type === "product");
        if (productCode) return this._barcodeProductAction(productCode);
        this.notification.add(_t("Scan a product barcode to edit an item."), { type: "info" });
    },
    async _barcodePartnerAction(code) {
        if (!this.state.nappysEditing) return super._barcodePartnerAction(...arguments);
        this.notification.add(_t("Choose Done editing before scanning a customer card."), { type: "info" });
    },
    _barcodeDiscountAction(code) {
        if (!this.state.nappysEditing) return super._barcodeDiscountAction(...arguments);
        this.notification.add(_t("Choose Done editing before scanning a discount."), { type: "info" });
    },
});
