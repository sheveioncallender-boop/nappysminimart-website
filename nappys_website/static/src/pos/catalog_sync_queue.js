/** @odoo-module **/

// Coalesce notifications without reloading POS or touching orders.
export class CatalogSyncQueue {
    constructor(refresh) {
        this.refresh = refresh;
        this.pending = new Set();
        this.categories = false;
        this.running = null;
    }
    add(ids = [], categories = false) {
        for (const id of ids) {
            if (Number.isInteger(id) && id > 0) this.pending.add(id);
        }
        this.categories ||= categories;
    }
    flush() {
        if (this.running) return this.running;
        this.running = this.drain().finally(() => { this.running = null; });
        return this.running;
    }
    async drain() {
        while (this.pending.size || this.categories) {
            const ids = [...this.pending].slice(0, 100);
            const categories = this.categories;
            ids.forEach(id => this.pending.delete(id));
            this.categories = false;
            try {
                await this.refresh(ids, categories);
            } catch (error) {
                this.add(ids, categories);
                throw error;
            }
        }
    }
}
