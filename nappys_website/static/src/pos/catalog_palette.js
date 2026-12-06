/** @odoo-module **/

// Stable colours: explicit product/category choices win over automatic colours.
export function catalogTone(color, id) {
    const chosen = Number(color);
    if (Number.isInteger(chosen) && chosen >= 1 && chosen <= 11) return chosen;
    const key = Number(id);
    return Number.isFinite(key) ? (Math.abs(Math.trunc(key)) % 8) + 1 : 1;
}

export function productTone(product, color) {
    const category = product.pos_categ_ids?.at(-1);
    return catalogTone(color || product.color || category?.color, category?.id || product.id);
}
