from odoo import api, models


class PosConfig(models.Model):
    _inherit = 'pos.config'

    @api.model
    def _nappys_notify_catalog(self, template_ids=(), categories=False):
        """Post-commit invalidation on Odoo's existing private POS bus channels.

        Only IDs are sent. Each receiving till reads through its own ORM access
        rights. Sudo is confined to routing metadata; no product data is elevated.
        """
        if self.env.context.get('install_mode'):
            return
        configs = self.sudo().search([
            ('company_id', 'in', self.env.companies.ids),
            # current_session_id is computed/non-stored in Odoo 19 and cannot
            # be traversed in a SQL domain. Search the stored inverse relation.
            ('session_ids.state', 'in', ['opening_control', 'opened', 'closing_control']),
        ])
        ids = sorted(set(template_ids))
        for config in configs:
            for offset in range(0, max(len(ids), 1), 200):
                config._notify('NAPPYS_CATALOG_CHANGED', {
                    'template_ids': ids[offset:offset + 200],
                    'categories': bool(categories),
                })


class ProductTemplate(models.Model):
    _inherit = 'product.template'

    @api.model_create_multi
    def create(self, vals_list):
        records = super(ProductTemplate, self.with_context(nappys_defer_catalog=True)).create(vals_list)
        if not self.env.context.get('nappys_defer_catalog'):
            self.env['pos.config']._nappys_notify_catalog(records.ids)
        return records.with_env(self.env)

    def write(self, vals):
        result = super(ProductTemplate, self.with_context(nappys_defer_catalog=True)).write(vals)
        if vals and not self.env.context.get('nappys_defer_catalog'):
            self.env['pos.config']._nappys_notify_catalog(self.ids)
        return result


class ProductProduct(models.Model):
    _inherit = 'product.product'

    @api.model_create_multi
    def create(self, vals_list):
        records = super(ProductProduct, self.with_context(nappys_defer_catalog=True)).create(vals_list)
        if not self.env.context.get('nappys_defer_catalog'):
            self.env['pos.config']._nappys_notify_catalog(records.product_tmpl_id.ids)
        return records.with_env(self.env)

    def write(self, vals):
        result = super(ProductProduct, self.with_context(nappys_defer_catalog=True)).write(vals)
        if vals and not self.env.context.get('nappys_defer_catalog'):
            self.env['pos.config']._nappys_notify_catalog(self.product_tmpl_id.ids)
        return result


class PosCategory(models.Model):
    _inherit = 'pos.category'

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        self.env['pos.config']._nappys_notify_catalog(categories=True)
        return records

    def write(self, vals):
        result = super().write(vals)
        if vals:
            self.env['pos.config']._nappys_notify_catalog(categories=True)
        return result
